/**
 * Narellan calculator opens with a centred title, Adelaide, and a published pool.
 * Geolocation, ntfy, ipwho.is and BigDataCloud are blocked.
 *
 *   BASE=http://127.0.0.1:8801 node tests/narellan-ui.mjs
 */
import { createRequire } from "module";
import { existsSync } from "fs";
const require = createRequire(import.meta.url);
const puppeteer = require("/tmp/evo-test/node_modules/puppeteer-core");

const BASE = process.env.BASE || "http://127.0.0.1:8801";
const CHROME = process.env.CHROME || ["/usr/local/bin/google-chrome", "/usr/bin/google-chrome"].find((p) => existsSync(p));

function hostOf(url) {
  try { return new URL(url).host; } catch { return ""; }
}

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"]
});
const allowed = hostOf(BASE);
const blocked = [];
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900, isMobile: true, deviceScaleFactor: 1 });
await page.setRequestInterception(true);
page.on("request", (req) => {
  const host = hostOf(req.url());
  if (host && host !== allowed) blocked.push(host);
  if (req.url().includes("/sw.js") || (host && host !== allowed)) { req.abort().catch(() => {}); return; }
  req.continue().catch(() => {});
});
await page.evaluateOnNewDocument(() => {
  const fail = () => { window.__geoCalled = true; };
  try {
    Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => ({ getCurrentPosition: fail, watchPosition: fail, clearWatch() {} }) });
  } catch (e) {}
  if (navigator.serviceWorker) navigator.serviceWorker.register = () => Promise.reject(new Error("sw off"));
});
const errors = [];
page.on("pageerror", (err) => errors.push(String(err)));
await page.goto(BASE + "/narellan/", { waitUntil: "domcontentloaded" });
await page.waitForSelector("h1", { timeout: 15000 });
const before = await page.evaluate(() => {
  const logo = document.querySelector("img[alt='Narellan Pools']");
  const h1 = document.querySelector("h1");
  const header = document.querySelector("header");
  const r = (el) => el.getBoundingClientRect();
  const L = r(logo), H = r(header), T = r(h1);
  const pool = [...document.querySelectorAll("select")].find((el) => [...el.options].some((o) => o.value === "manual"));
  return {
    title: document.title,
    h1: h1.textContent,
    h1Align: getComputedStyle(h1).textAlign,
    logoMid: (L.left + L.right) / 2,
    titleMid: (T.left + T.right) / 2,
    headerMid: (H.left + H.right) / 2,
    options: pool ? pool.options.length : 0,
    selects: [...document.querySelectorAll("select")].map((el) => el.options[el.selectedIndex]?.text || ""),
    geo: !!window.__geoCalled
  };
});
await page.evaluate(() => {
  const pool = [...document.querySelectorAll("select")].find((el) => [...el.options].some((o) => o.value === "astoria-10-7"));
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
  setter.call(pool, "astoria-10-7");
  pool.dispatchEvent(new Event("input", { bubbles: true }));
  pool.dispatchEvent(new Event("change", { bubbles: true }));
});
await page.waitForFunction(() => document.body.innerText.includes("Waterline 10.3 m long"), { timeout: 5000 });
const text = await page.evaluate(() => document.body.innerText);
const problems = [];
if (before.title !== "Narellan Pools SA - Pool Heat Pump Calculator") problems.push("title");
if (before.h1 !== before.title) problems.push("h1");
if (before.h1Align !== "center") problems.push("align " + before.h1Align);
if (Math.abs(before.logoMid - before.headerMid) > 8) problems.push("logo");
if (Math.abs(before.titleMid - before.headerMid) > 8) problems.push("title centre");
if (before.options !== 49) problems.push("options " + before.options);
if (!before.selects.includes("SA") || !before.selects.includes("Adelaide")) problems.push("location");
if (!text.includes("43,000 L")) problems.push("volume");
if (!text.includes("Active-i Pro")) problems.push("result");
if (before.geo) problems.push("geolocation");
if (blocked.length) problems.push("off-server " + [...new Set(blocked)].join(","));
if (errors.length) problems.push(errors.join(" | "));
console.log(problems.length ? "FAIL " + problems.join("; ") : "ok");
await browser.close();
if (problems.length) process.exit(1);
