"""End-to-end proof for the measured pilot, in a real Chromium.

  python -X utf8 scripts/measure_e2e.py local   --out <folder>
  python -X utf8 scripts/measure_e2e.py preview --base <https://...> --share-file <file holding the share URL> --out <folder>
  node scripts/funnel.mjs --blob --source synthetic --save <folder>/store_preview --json <folder>/funnel_preview.json
  python -X utf8 scripts/measure_e2e.py compare --out <folder>

local:   serves the pilot commit and this branch side by side and checks screen identity, zero sends before
         consent, body shape, failure isolation, and a synthetic funnel stored in a local folder.
preview: runs the consent, isolation and synthetic checks against the deployed Preview; the funnel is then
         read from the private Blob store with scripts/funnel.mjs --blob.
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

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
PILOT = "e74987a580954fec16a42a8d5951e519121eab75"
ALLOWED_KEYS = {"j", "s", "f", "q", "e"}
FAKE_TEXT = "דנה כהן dana.test@example.com 050-0000000. אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI."
FAKE_MARKERS = ["דנה", "dana", "@", "050"]

CLICK_JS = """(l)=>{const b=[...document.querySelectorAll('#panel button')].find(x=>x.textContent.trim()===l);if(!b||b.disabled)return false;b.click();return true}"""
SCREEN_JS = """()=>{const p=document.getElementById('panel');if(!p||p.hidden)return 'landing';const g=p.querySelector('[data-gap]');if(g)return g.dataset.gap;if(p.querySelector('.value-discovery'))return 'results';if(p.querySelector('#input'))return 'input';return 'other'}"""
SNAP_JS = """()=>{const c=document.body.cloneNode(true);c.querySelectorAll('.measure-consent,script[src="/measure.js"]').forEach(x=>x.remove());return c.innerHTML}"""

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
]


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
        self.events, self.errors, self.trace = [], [], []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)[:200]))
        self.page.on("request", self._on_request)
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


def body_ok(b):
    return isinstance(b, dict) and set(b) == ALLOWED_KEYS and all(
        isinstance(e, list) and len(e) == 3 and isinstance(e[0], str) and isinstance(e[1], str) and isinstance(e[2], int) for e in b["e"])


def run_synthetic(ctx, base):
    out = []
    for code, extra, steps, consent in PLANS:
        r = Run(ctx, base + "/?measure=test" + extra)
        if consent:
            r.consent()
        for s in steps:
            r.step(s)
        r.finish()
        furthest, last_screen, reports = expected_from(steps, r.trace)
        ids = sorted({b["j"] for b in r.events if isinstance(b, dict) and "j" in b})
        out.append({"code": code, "flags": extra.strip("&"), "steps": steps, "consent": consent, "trace": r.trace,
                    "expected_furthest": furthest, "expected_last_screen": last_screen, "expected_reported": reports,
                    "journey_ids": ids, "requests": len(r.events), "bodies_ok": all(body_ok(b) for b in r.events),
                    "text_leak": any(m in json.dumps(r.events, ensure_ascii=False) for m in FAKE_MARKERS), "page_errors": r.errors})
    return out


def compare(synthetic, funnel_json):
    by_id = {j["j"]: j for j in funnel_json["journeys"]}
    rows = []
    for s in synthetic:
        if not s["consent"]:
            rows.append({**s, "measured": None, "match": not s["journey_ids"] and s["requests"] == 0})
            continue
        m = by_id.get(s["journey_ids"][0]) if len(s["journey_ids"]) == 1 else None
        got = None if not m else {"furthest": m["furthest"], "last_screen": m["lastScreen"],
                                  "reported": sorted(f"{a}:{b}" for a, b, _ in m["reported"]), "missing": m["missing"]}
        ok = bool(m) and got["furthest"] == s["expected_furthest"] and got["last_screen"] == s["expected_last_screen"] \
            and got["reported"] == s["expected_reported"] and not got["missing"]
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


def preview(out_dir, base, share_file):
    share = Path(share_file).read_text(encoding="utf-8").strip()
    result = {"mode": "preview"}
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1280, "height": 900})
        ctx.grant_permissions(["clipboard-read", "clipboard-write"])
        page = ctx.new_page()
        page.goto(share)  # sets the access cookie for this browser context only
        page.wait_for_selector("#route-discover")
        page.close()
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
        result["synthetic"] = run_synthetic(ctx, base)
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
        res = local(out_dir) if mode == "local" else preview(out_dir, arg("--base").rstrip("/"), arg("--share-file"))
    (out_dir / f"e2e_{mode}.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({k: v for k, v in res.items() if k not in ("synthetic", "comparison", "identity")}, ensure_ascii=False)[:1500])
    if "comparison" in res:
        for row in res["comparison"]:
            print(row["code"], row["flags"] or "-", "consent" if row["consent"] else "NO-consent", "expected", row["expected_furthest"], row["expected_last_screen"],
                  "measured", row["measured"] and (row["measured"]["furthest"], row["measured"]["last_screen"]), "OK" if row["match"] else "MISMATCH")
    if "identity" in res:
        for row in res["identity"]:
            print(row["run"], "same" if row.get("same_screens_as_pilot", True) else "DIFF", "event_requests", row["event_requests"], "errors", len(row["page_errors"]), "consent_lines", row["consent_lines"])


if __name__ == "__main__":
    main()
