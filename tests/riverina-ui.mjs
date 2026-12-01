/**
 * Riverina calculator opens with the logo, Adelaide, and a published pool.
 * Geolocation, ntfy, ipwho.is and BigDataCloud are blocked.
 *
 *   BASE=http://127.0.0.1:8801 node tests/riverina-ui.mjs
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
await page.setViewport({ width: 390, height: 1280, isMobile: true, deviceScaleFactor: 1 });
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
await page.goto(BASE + "/riverina/", { waitUntil: "domcontentloaded" });
await page.waitForSelector("[data-month]", { timeout: 15000 });
await page.waitForSelector("select", { timeout: 5000 });
const before = await page.evaluate(() => {
  const pool = [...document.querySelectorAll("select")].find((el) => [...el.options].some((o) => o.textContent.startsWith("Enter dimensions")));
  return {
    title: document.title,
    h1: document.querySelector("h1")?.textContent || "",
    logo: document.querySelector("img[alt='Riverina Pools']")?.complete && document.querySelector("img[alt='Riverina Pools']")?.naturalWidth > 0,
    options: pool ? [...pool.options].map((o) => o.textContent) : [],
    selects: [...document.querySelectorAll("select")].map((el) => el.options[el.selectedIndex]?.text || ""),
    geo: !!window.__geoCalled
  };
});
await page.evaluate(() => {
  const pool = [...document.querySelectorAll("select")].find((el) => [...el.options].some((o) => o.value === "bedarra"));
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
  setter.call(pool, "bedarra");
  pool.dispatchEvent(new Event("input", { bubbles: true }));
  pool.dispatchEvent(new Event("change", { bubbles: true }));
});
await page.waitForFunction(() => document.body.innerText.includes("Published 7.45 m long"), { timeout: 5000 });
const after = await page.evaluate(() => ({
  text: document.body.innerText,
  photo: !!document.querySelector("img[alt='Bedarra published photo']")
}));
const problems = [];
if (before.title !== "Riverina Pools SA - Pool Heat Pump Calculator") problems.push("title " + before.title);
if (before.h1 !== "Riverina Pools SA - Pool Heat Pump Calculator") problems.push("h1 " + before.h1);
if (!before.logo) problems.push("logo");
if (before.options.length !== 33) problems.push("options " + before.options.length);
if (!before.selects.includes("SA") || !before.selects.includes("Adelaide")) problems.push("location " + before.selects.join("|"));
if (!before.options[0].startsWith("Enter dimensions")) problems.push("manual");
if (!after.text.includes("Published 7.45 m long")) problems.push("bedarra size");
if (!after.text.includes("deep end 1.72")) problems.push("depth");
if (!after.text.includes("does not publish a water volume")) problems.push("volume note");
if (!after.photo) problems.push("photo");
if (!after.text.includes("Active-i Pro")) problems.push("no result");
if (before.geo) problems.push("geolocation");
if (blocked.length) problems.push("off-server " + [...new Set(blocked)].join(","));
if (errors.length) problems.push(errors.join(" | "));
console.log(problems.length ? "FAIL" : "ok", "options", before.options.length);
if (problems.length) console.log(problems.join("; "));
if (process.env.SHOT && !problems.length) await page.screenshot({ path: process.env.SHOT });
await browser.close();
if (problems.length) process.exit(1);
