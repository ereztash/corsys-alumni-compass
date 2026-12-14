"""End-to-end proof for the measured pilot, in a real Chromium.

  python -X utf8 scripts/measure_e2e.py local   --out <folder>
  python -X utf8 scripts/measure_e2e.py preview --base <https://...> --share-file <file holding the share URL> --out <folder>
  node scripts/funnel.mjs --blob --source synthetic --save <folder>/store_preview --json <folder>/funnel_preview.json
  python -X utf8 scripts/measure_e2e.py compare --out <folder>
  python -X utf8 scripts/measure_e2e.py access  --share-file <file holding the share URL> --out <folder>

local:   serves the pilot commit and this branch side by side and checks screen identity, zero sends before
         consent, body shape, failure isolation, and a synthetic funnel stored in a local folder.
preview: runs the consent, isolation and synthetic checks against the deployed Preview, plus one journey on
         the model route; the funnel is then read from the private Blob store with scripts/funnel.mjs --blob.
access:  in a browser with no cookies, opens the link meant for real users (share token plus measure=1, model=1,
         ux=1) and checks it loads with the flags kept; then checks the same deployment without the token is refused.
The share URL is read from a file and never printed. Synthetic journeys use invented text only.
Not deployed (.vercelignore excludes scripts/).
"""
import hashlib
import io
import json
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
from pathlib import Path

from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
PILOT = "e74987a580954fec16a42a8d5951e519121eab75"
ALLOWED_KEYS = {"j", "s", "f", "q", "e"}
FAKE_TEXT = "דנה כהן dana.test@example.com 050-0000000. אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI."
FAKE_MARKERS = ["דנה", "dana", "@", "050"]
# Sent to the model in one preview journey: invented, with no name, contact or identifier.
MODEL_TEXT = "אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI."
REAL_FLAGS = [("measure", "1"), ("model", "1"), ("ux", "1")]

CLICK_JS = """(l)=>{const b=[...document.querySelectorAll('#panel button')].find(x=>x.textContent.trim()===l);if(!b||b.disabled)return false;b.click();return true}"""
SCREEN_JS = """()=>{const p=document.getElementById('panel');if(!p||p.hidden)return 'landing';const g=p.querySelector('[data-gap]');if(g)return g.dataset.gap;if(p.querySelector('.value-discovery'))return 'results';if(p.querySelector('#input'))return 'input';return 'other'}"""
SNAP_JS = """()=>{const c=document.body.cloneNode(true);c.querySelectorAll('.measure-consent,.measure-optout,script[src="/measure.js"]').forEach(x=>x.remove());return c.innerHTML}"""

STEP_LABELS = {
    "example": "לנסות עם דוגמה",
    "offer": "זה מתאים לי, לבדוק הצעה",
    "gate": "זה כיוון שאני רוצה לבדוק",
    "grounded": "כן, יש לי ניסיון רלוונטי שאוכל לספר עליו",
    "explore": "אני רוצה קודם להבין מה הלקוח צריך",
    "access_direct": "אני מכיר/ה אדם מהקהל שיכול לדבר איתי",
    "access_none": "עדיין אין לי אדם מתאים",
    "demand_unknown": "עדיין אין לי עדות שהבעיה קיימת אצל קונה",
    "copy_draft": "העתקת טיוטה",
    "field_sent": "שלחתי פנייה בפועל",
}
# What each step reports about the world, so the funnel's "reported" list can be checked against the plan.
STEP_REPORTS = {"grounded": "gate:support_grounded", "access_direct": "access:direct", "access_none": "access:none",
                "demand_unknown": "demand:unknown", "field_sent": "field:sent"}
STAGE_ORDER = ["arrive", "start", "input", "results", "offer", "support", "buyer", "access", "demand", "ability", "ready", "copy"]

# The example journey ends at the copy step: the app offers a field report only on the person's own description.
FULL = ["route", "example", "atlas_first", "offer", "gate", "grounded", "access_direct", "demand_unknown", "copy_draft"]
PERSONAL = ["route", "personal_text", "atlas_first", "offer", "gate", "grounded", "access_direct", "demand_unknown", "copy_draft", "field_sent"]
PLANS = [
    ("S01", "", [], True),
    ("S02", "", FULL[:1], True),
    ("S03", "", FULL[:2], True),
    ("S04", "", FULL[:4], True),
    ("S05", "", FULL[:5], True),
    ("S06", "", FULL[:6], True),
    ("S07", "", FULL[:7], True),
    ("S08", "", FULL[:8], True),
    ("S09", "", FULL[:9], True),
    ("S10", "", PERSONAL, True),
    ("S11", "", FULL[:6] + ["access_none"], True),
    ("S12", "&ux=1", FULL[:2], True),
    ("S13", "", FULL[:4], False),
    ("S14", "", FULL[:4] + ["optout"] + FULL[4:7], True),
    # Under ux=1 the next screens carry other labels; this journey checks flags, route and ending up to the directions.
    ("S15", "&model=1&ux=1", FULL[:3], True),
]
# Preview only: the local server has no model.
MODEL_PLANS = [("M01", "&model=1&ux=1", ["route", "model_text", "model_send"], True)]


def start_server(root, store=None, version="local00"):
    cmd = ["node", str(REPO / "scripts" / "measure-local-server.mjs"), "--root", str(root), "--version", version]
    if store:
        cmd += ["--store", str(store)]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8")
    line = proc.stdout.readline().strip()
    if not line.startswith("READY "):
        proc.kill()
        raise RuntimeError("server did not start: " + line + proc.stderr.read()[:500])
    return proc, "http://127.0.0.1:" + line.split()[1]


def extract_pilot(dest):
    data = subprocess.run(["git", "-C", str(REPO), "archive", PILOT], capture_output=True, check=True).stdout
    with tarfile.open(fileobj=io.BytesIO(data)) as t:
        t.extractall(dest, filter="data")


class Run:
    """One page, its requests to /api/event, its page errors, and the screen after every step."""

    def __init__(self, ctx, url, block=None):
        self.page = ctx.new_page()
        self.events, self.errors, self.trace, self.statuses = [], [], [], []
        self.before_optout, self.optout_ui = None, None
        self.page.on("pageerror", lambda e: self.errors.append(str(e)[:200]))
        self.page.on("request", self._on_request)
        self.page.on("response", lambda res: self.statuses.append(res.status) if res.url.split("?")[0].endswith("/api/event") else None)
        if block:
            self.page.route(block, lambda route: route.abort())
        self.page.goto(url)
        self.page.wait_for_selector("#route-discover")
        self.page.wait_for_timeout(300)

    def _on_request(self, req):
        if req.url.split("?")[0].endswith("/api/event") and req.method == "POST":
            try:
                self.events.append(json.loads(req.post_data or "null"))
            except Exception:
                self.events.append("unparsable")

    def screen(self):
        return self.page.evaluate(SCREEN_JS)

    def snap(self):
        return hashlib.sha256(self.page.evaluate(SNAP_JS).encode("utf-8")).hexdigest()[:16]

    def step(self, name):
        p = self.page
        if name == "route":
            p.click("#route-discover")
        elif name == "atlas_first":
            p.evaluate("()=>{const r=document.querySelector('.atlas-select-label input[value=first]');if(r)r.click()}")
        elif name == "optout":
            p.wait_for_timeout(2000)  # let the pending batch go first, so the cut point is known
            self.before_optout = len(self.events)
            p.click(".measure-optout button")
            p.wait_for_timeout(300)
            self.optout_ui = p.evaluate("()=>({bar:(document.querySelector('.measure-optout')||{}).textContent||'',box:document.getElementById('measure-consent').checked})")
            return
        elif name == "model_text":
            p.fill("#input", MODEL_TEXT)
        elif name == "model_send":
            if not p.evaluate(CLICK_JS, "לנתח עם Claude"):
                raise AssertionError("model button missing or disabled")
            p.wait_for_timeout(450)
            if not p.evaluate(CLICK_JS, "אישור ושליחה ל-Claude"):
                raise AssertionError("send-to-model button missing")
            p.wait_for_selector("#panel .value-discovery", timeout=120000)
        elif name == "personal_text":
            p.fill("#input", FAKE_TEXT)
            if not p.evaluate(CLICK_JS, "לגלות כיוונים מהניסיון שלי"):
                raise AssertionError("personal discovery button missing")
        else:
            if not p.evaluate(CLICK_JS, STEP_LABELS[name]):
                raise AssertionError("button missing or disabled: " + name)
        p.mouse.move(0, 0)  # the consent line shifts the hero by one row; a parked pointer keeps hover state out of the comparison
        p.wait_for_timeout(450)
        self.trace.append(self.screen())

    def consent(self):
        self.page.check("#measure-consent")
        self.page.wait_for_timeout(200)

    def finish(self, wait_ms=2600):
        self.page.wait_for_timeout(wait_ms)
        self.page.close(run_before_unload=True)
        time.sleep(0.4)


def expected_from(steps, trace):
    seen = ["arrive"] + (["start"] if "route" in steps else []) + [s for s in trace if s in STAGE_ORDER]
    if "gate" in steps:
        seen.append("support")
    if "copy_draft" in steps:
        seen.append("copy")
    furthest = max(seen, key=STAGE_ORDER.index)
    last_screen = next((s for s in reversed(trace) if s != "landing"), None)
    reports = sorted(STEP_REPORTS[s] for s in steps if s in STEP_REPORTS)
    return furthest, last_screen, reports


def expected_end(all_steps, furthest):
    """Route and ending the funnel should report. After a stop nothing is sent, so the ending is unknown."""
    got_value = STAGE_ORDER.index(furthest) >= STAGE_ORDER.index("results")
    route = ("model" if "model_send" in all_steps else "local") if got_value and "route" in all_steps else "none"
    if "optout" in all_steps:
        return route, "unknown"
    if "copy_draft" in all_steps:
        return route, "task"
    return route, "left_after_value" if got_value else "left_before_value"


def body_ok(b):
    return isinstance(b, dict) and set(b) == ALLOWED_KEYS and all(
        isinstance(e, list) and len(e) == 3 and isinstance(e[0], str) and isinstance(e[1], str) and isinstance(e[2], int) for e in b["e"])


def run_synthetic(ctx, base, plans=None, pace=None):
    """pace: most event requests in any 10 minutes, so the test stays under the deployment's rate limit."""
    out, sent = [], []
    for code, extra, steps, consent in plans or PLANS:
        while pace and sum(n for t, n in sent if time.time() - t < 610) + 8 > pace:
            time.sleep(5)
        r = Run(ctx, base + "/?measure=test" + extra)
        if consent:
            r.consent()
        for s in steps:
            r.step(s)
        r.finish()
        cut = steps.index("optout") if "optout" in steps else len(steps)
        furthest, last_screen, reports = expected_from(steps[:cut], r.trace[:cut])
        route, outcome = expected_end(steps, furthest)
        ids = sorted({b["j"] for b in r.events if isinstance(b, dict) and "j" in b})
        row = {"code": code, "flags": extra.strip("&"), "steps": steps, "consent": consent, "trace": r.trace,
               "expected_furthest": furthest, "expected_last_screen": last_screen, "expected_reported": reports,
               "expected_route": route, "expected_outcome": outcome,
               "journey_ids": ids, "requests": len(r.events), "blocked_429": r.statuses.count(429), "bodies_ok": all(body_ok(b) for b in r.events),
               "text_leak": any(m in json.dumps(r.events, ensure_ascii=False) for m in FAKE_MARKERS + [MODEL_TEXT[:12]]), "page_errors": r.errors}
        if r.before_optout is not None:
            row["requests_after_optout"] = len(r.events) - r.before_optout
            row["optout_ui"] = r.optout_ui
        out.append(row)
        sent.append((time.time(), row["requests"] + 1))
    return out


def compare(synthetic, funnel_json):
    by_id = {j["j"]: j for j in funnel_json["journeys"]}
    rows = []
    for s in synthetic:
        if not s["consent"]:
            rows.append({**s, "measured": None, "match": not s["journey_ids"] and s["requests"] == 0})
            continue
        m = by_id.get(s["journey_ids"][0]) if len(s["journey_ids"]) == 1 else None
        got = None if not m else {"furthest": m["furthest"], "last_screen": m["lastScreen"], "route": m["route"], "outcome": m["outcome"],
                                  "reported": sorted(f"{a}:{b}" for a, b, _ in m["reported"]), "missing": m["missing"],
                                  "deployments": m.get("d", [])}
        ok = bool(m) and got["furthest"] == s["expected_furthest"] and got["last_screen"] == s["expected_last_screen"] \
            and got["reported"] == s["expected_reported"] and not got["missing"] \
            and got["route"] == s["expected_route"] and got["outcome"] == s["expected_outcome"] \
            and s.get("requests_after_optout", 0) == 0
        rows.append({**s, "measured": got, "match": ok})
    return rows


def funnel_json(args):
    out = subprocess.run(["node", str(REPO / "scripts" / "funnel.mjs"), *args], capture_output=True, text=True, encoding="utf-8")
    if out.returncode != 0:
        raise RuntimeError("funnel failed: " + out.stderr[:400])
    return out.stdout


def local(out_dir):
    tmp = Path(tempfile.mkdtemp(prefix="compass-measure-"))
    store = tmp / "store"  # outside OneDrive while the run writes; copied next to the report at the end
    store.mkdir()
    pilot_root = tmp / "pilot"
    extract_pilot(pilot_root)
    pilot, pilot_url = start_server(pilot_root)
    measured, measured_url = start_server(REPO, store)
    result = {"mode": "local", "pilot_commit": PILOT}
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            ctx = browser.new_context(viewport={"width": 1280, "height": 900})
            ctx.grant_permissions(["clipboard-read", "clipboard-write"])
            identity = []
            for label, url in [("pilot", pilot_url + "/"), ("pilot_again", pilot_url + "/"), ("measured_no_flag", measured_url + "/"),
                               ("measured_flag_no_consent", measured_url + "/?measure=1")]:
                r = Run(ctx, url)
                snaps = [r.snap()]
                for s in FULL:
                    r.step(s)
                    snaps.append(r.snap())
                consent_line = r.page.evaluate("()=>document.querySelectorAll('.measure-consent').length")
                r.finish(wait_ms=2000)
                identity.append({"run": label, "snaps": snaps, "trace": r.trace, "event_requests": len(r.events), "page_errors": r.errors, "consent_lines": consent_line})
            base = identity[0]
            for row in identity[1:]:
                row["same_screens_as_pilot"] = row["snaps"] == base["snaps"]
                row["first_diff_step"] = next((i for i, (a, b) in enumerate(zip(row["snaps"], base["snaps"])) if a != b), None)
            result["identity"] = identity

            # Failure isolation: the endpoint refuses, and separately the observer file itself fails to load.
            isolation = []
            for label, block in [("endpoint_aborted", "**/api/event"), ("observer_file_aborted", "**/measure.js")]:
                r = Run(ctx, measured_url + "/?measure=test", block=block)
                if block.endswith("api/event"):
                    r.consent()
                for s in FULL:
                    r.step(s)
                r.finish(wait_ms=2000)
                isolation.append({"run": label, "trace": r.trace, "same_path_as_pilot": r.trace == base["trace"], "page_errors": r.errors})
            result["isolation"] = isolation

            stored_before = sorted(p.relative_to(store).as_posix() for p in store.rglob("*.json"))
            result["stored_after_isolation"] = len(stored_before)
            shutil.rmtree(store)
            store.mkdir()
            result["synthetic"] = run_synthetic(ctx, measured_url)
            browser.close()
    finally:
        pilot.kill()
        measured.kill()
    funnel_json(["--dir", str(store), "--source", "synthetic", "--out", str(out_dir / "funnel_local.md"), "--json", str(out_dir / "funnel_local.json")])
    fj = json.loads((out_dir / "funnel_local.json").read_text(encoding="utf-8"))
    result["comparison"] = compare(result["synthetic"], fj)
    result["stored_files"] = len(list(store.rglob("*.json")))
    stored_text = "".join(p.read_text(encoding="utf-8") for p in store.rglob("*.json"))
    result["stored_text_leak"] = any(m in stored_text for m in FAKE_MARKERS)
    keep = out_dir / "store_local"
    for old in keep.rglob("*.json"):  # files from an earlier run of this script; folders stay (OneDrive holds them)
        old.unlink()
    shutil.copytree(store, keep, dirs_exist_ok=True)
    shutil.rmtree(tmp, ignore_errors=True)
    return result


def preview(out_dir, base, share_file, only=None):
    share = Path(share_file).read_text(encoding="utf-8").strip()
    result = {"mode": "preview", "only": only}
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1280, "height": 900})
        ctx.grant_permissions(["clipboard-read", "clipboard-write"])
        page = ctx.new_page()
        page.goto(share)  # sets the access cookie for this browser context only
        page.wait_for_selector("#route-discover")
        page.close()
        if only:  # rerun of named journeys only
            result["synthetic"] = run_synthetic(ctx, base, [p for p in PLANS + MODEL_PLANS if p[0] in only], pace=28)
            browser.close()
            return result
        r = Run(ctx, base + "/?measure=test")
        for s in FULL:
            r.step(s)
        r.finish(wait_ms=2000)
        result["no_consent_requests"] = len(r.events)
        result["no_consent_trace"] = r.trace
        r = Run(ctx, base + "/?measure=test", block="**/api/event")
        r.consent()
        for s in FULL:
            r.step(s)
        r.finish(wait_ms=2000)
        result["endpoint_aborted"] = {"trace": r.trace, "page_errors": r.errors}
        r = Run(ctx, base + "/")
        result["no_flag_consent_lines"] = r.page.evaluate("()=>document.querySelectorAll('.measure-consent').length")
        r.finish(wait_ms=500)
        result["synthetic"] = run_synthetic(ctx, base, PLANS + MODEL_PLANS, pace=28)
        browser.close()
    return result


def with_flags(share_url, flags):
    parts = urlsplit(share_url)
    q = [(k, v) for k, v in parse_qsl(parts.query) if k not in dict(flags)] + flags
    return urlunsplit(parts._replace(query=urlencode(q)))


def access(share_file):
    """A visitor with no Vercel account: a fresh browser, no cookies, only the link. The link is never printed."""
    share = Path(share_file).read_text(encoding="utf-8").strip()
    link = with_flags(share, REAL_FLAGS)
    host = urlsplit(share).netloc
    result = {"mode": "access", "deployment_host": host}
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
        page = ctx.new_page()
        events = []
        page.on("request", lambda req: events.append(1) if req.url.split("?")[0].endswith("/api/event") and req.method == "POST" else None)
        resp = page.goto(link)
        page.wait_for_selector("#route-discover", timeout=30000)
        final = urlsplit(page.url)
        q = dict(parse_qsl(final.query))
        result["with_link"] = {"status": resp.status if resp else None, "same_host": final.netloc == host,
                               "flags_kept": all(q.get(k) == v for k, v in REAL_FLAGS), "token_left_in_address": "_vercel_share" in q,
                               "consent_lines": page.evaluate("()=>document.querySelectorAll('.measure-consent').length"),
                               "stop_bar_before_consent": page.evaluate("()=>document.querySelectorAll('.measure-optout').length")}
        page.wait_for_timeout(2500)
        page.close(run_before_unload=True)
        time.sleep(0.4)
        result["with_link"]["event_requests_without_consent"] = len(events)
        browser.close()
        browser = pw.chromium.launch()
        ctx = browser.new_context()
        page = ctx.new_page()
        resp = page.goto(f"https://{host}/?measure=1")
        final = urlsplit(page.url)
        result["without_token"] = {"status": resp.status if resp else None, "final_host": final.netloc,
                                   "app_loaded": page.query_selector("#route-discover") is not None}
        browser.close()
    return result


def main():
    mode = sys.argv[1]
    a = sys.argv[2:]
    arg = lambda n: a[a.index(n) + 1] if n in a else None
    out_dir = Path(arg("--out"))
    out_dir.mkdir(parents=True, exist_ok=True)
    if mode == "compare":  # after preview: compare its plan with the funnel read from the private store
        res = json.loads((out_dir / "e2e_preview.json").read_text(encoding="utf-8"))
        res["comparison"] = compare(res["synthetic"], json.loads((out_dir / "funnel_preview.json").read_text(encoding="utf-8")))
        mode = "preview"
    else:
        res = local(out_dir) if mode == "local" else access(arg("--share-file")) if mode == "access" \
            else preview(out_dir, arg("--base").rstrip("/"), arg("--share-file"), (arg("--only") or "").split(",") if arg("--only") else None)
    (out_dir / f"e2e_{mode}.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({k: v for k, v in res.items() if k not in ("synthetic", "comparison", "identity")}, ensure_ascii=False)[:1500])
    for row in res.get("synthetic", []):
        if "requests_after_optout" in row:
            print(row["code"], "requests after stop:", row["requests_after_optout"], "ui:", row["optout_ui"])
    if "comparison" in res:
        for row in res["comparison"]:
            m = row["measured"]
            print(row["code"], row["flags"] or "-", "consent" if row["consent"] else "NO-consent",
                  "expected", row["expected_furthest"], row["expected_last_screen"], row.get("expected_route"), row.get("expected_outcome"),
                  "measured", m and (m["furthest"], m["last_screen"], m["route"], m["outcome"]), "OK" if row["match"] else "MISMATCH")
    if "identity" in res:
        for row in res["identity"]:
            print(row["run"], "same" if row.get("same_screens_as_pilot", True) else "DIFF", "event_requests", row["event_requests"], "errors", len(row["page_errors"]), "consent_lines", row["consent_lines"])


if __name__ == "__main__":
    main()
