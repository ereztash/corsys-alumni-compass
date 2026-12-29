/* A real Chrome for the tests, over its own debugging port. No package is needed. */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

export const chrome = [process.env.CHROME_BIN, "google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].filter(Boolean).find((x) => spawnSync(x, ["--version"], { stdio: "ignore" }).status === 0);

export async function openChrome() {
  const profile = mkdtempSync(join(tmpdir(), "compass-road-"));
  const proc = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--disable-background-networking", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--remote-debugging-address=127.0.0.1", "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 200 && !existsSync(portFile) && proc.exitCode === null; i++) await delay(100);
  await delay(100);
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const target = (await (await fetch("http://127.0.0.1:" + port + "/json/list")).json()).find((x) => x.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((yes, no) => { ws.addEventListener("open", yes, { once: true }); ws.addEventListener("error", no, { once: true }); });
  let id = 0; const pending = new Map(), problems = [], dialogs = [];
  const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });
  ws.addEventListener("message", (ev) => {
    const d = JSON.parse(ev.data), p = pending.get(d.id);
    if (p) { pending.delete(d.id); if (d.error) p.reject(Error(d.error.message)); else p.resolve(d.result); return; }
    if (d.method === "Runtime.exceptionThrown") problems.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === "Log.entryAdded" && d.params.entry.level === "error" && d.params.entry.source !== "network") problems.push(d.params.entry.text);
    if (d.method === "Page.javascriptDialogOpening") { dialogs.push(d.params.type); void send("Page.handleJavaScriptDialog", { accept: true }); }
  });
  await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable");
  const run = async (expression) => {
    const q = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (q.exceptionDetails) throw Error(q.exceptionDetails.exception?.description || q.exceptionDetails.text);
    return q.result?.value;
  };
  const until = async (expression, what = expression) => { for (let i = 0; i < 100; i++) { const v = await run(expression).catch(() => null); if (v) return v; await delay(60); } throw Error("waited for: " + what + " | on screen: " + (await run("document.querySelector('main').innerText")).slice(0, 400)); };
  const J = JSON.stringify;
  const page = {
    send, run, until, problems, dialogs,
    size: (width, height = 844) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 }),
    open: async (url) => { await run("window.__old=1"); await send("Page.navigate", { url }); await until("!window.__old&&document.readyState==='complete'&&document.querySelector('#story-go')?.textContent", "page"); },
    title: () => run("(document.querySelector('#view:not([hidden]) h1')||document.querySelector('#story-h')).textContent"),
    press: async (label) => { const ok = await run(`(()=>{const b=[...document.querySelectorAll("button,summary")].find(x=>x.checkVisibility()&&!x.disabled&&(x.querySelector("span")?.textContent===${J(label)}||x.textContent.trim()===${J(label)}));if(!b)return false;b.click();return true})()`); if (!ok) throw Error("no button: " + label + " | on screen: " + (await run("document.querySelector('main').innerText"))); },
    pick: (name, value) => run(`(()=>{const r=document.querySelector('input[name=${name}][value=${value}]');r.click();return r.checked})()`),
    type: (id, text) => run(`(()=>{const e=document.getElementById(${J(id)});e.focus();e.value=${J(text)};e.dispatchEvent(new Event("input",{bubbles:true}));return true})()`),
    value: (id) => run(`document.getElementById(${J(id)}).value`),
    text: () => run("document.querySelector('main').innerText"),
    key: async (key, code = key, vk = 0) => { const p = { key, code, windowsVirtualKeyCode: vk, ...(key === "Enter" ? { text: "\r" } : key === " " ? { text: " " } : {}) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); },
    close: async () => { ws.close(); proc.kill(); await delay(300); try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* a temporary folder */ } },
  };
  return page;
}
