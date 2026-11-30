/**
 * Every formerly gated app opens straight into the calculator.
 * Geolocation, ntfy, ipwho.is and BigDataCloud are blocked and fail the run.
 *
 *   BASE=http://127.0.0.1:8801 node tests/no-location-gate.mjs
 */
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const puppeteer = require("/tmp/evo-test/node_modules/puppeteer-core");

const BASE = process.env.BASE || "http://127.0.0.1:8801";
import { existsSync } from "fs";
const CHROME = process.env.CHROME || ["/usr/local/bin/google-chrome", "/usr/bin/google-chrome"].find((p) => existsSync(p));
const APPS = [
  ["James", "/james/"],
  ["Ranger", "/ranger/"],
  ["Todd", "/todd/"],
  ["Lehmo", "/lehmo/"],
  ["Craig", "/craig/"],
  ["Rusty", "/rusty/"],
  ["Bruzzies", "/bruzzies/"],
  ["Active-i Pro", "/active-i-pro/"],
  ["Aqua Technics", "/aqua-technics/"],
  ["Buccaneer Pools", "/buccaneer-pools/"]
];

function hostOf(url) {
  try { return new URL(url).host; } catch { return ""; }
}

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"]
});
const allowed = hostOf(BASE);
let failed = 0;
try {
  for (const [name, path] of APPS) {
    const blocked = [];
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 });
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      const host = hostOf(req.url());
      if (host && host !== allowed) blocked.push(host);
      if (req.url().includes("/sw.js") || (host && host !== allowed)) { req.abort().catch(() => {}); return; }
      req.continue().catch(() => {});
    });
    await page.evaluateOnNewDocument(() => {
      const fail = () => { window.__geoCalled = true; };
      try { Object.defineProperty(navigator, "geolocation", { configurable: true, get: () => ({ getCurrentPosition: fail, watchPosition: fail, clearWatch() {} }) }); } catch (e) {}
      if (navigator.serviceWorker) navigator.serviceWorker.register = () => Promise.reject(new Error("sw off"));
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-month]", { timeout: 15000 });
    const info = await page.evaluate(() => ({
      gate: !!document.getElementById("gate"),
      hidden: document.getElementById("root")?.hidden || false,
      months: document.querySelectorAll("[data-month]").length,
      h1: document.querySelector("h1")?.textContent || "",
      explainer: document.body.innerText.includes("Check this device's location") || document.body.innerText.includes("ipwho.is"),
      geo: !!window.__geoCalled
    }));
    const problems = [];
    if (info.gate) problems.push("gate still present");
    if (info.hidden) problems.push("root hidden");
    if (info.months < 12) problems.push("months " + info.months);
    if (!info.h1) problems.push("no heading");
    if (info.explainer) problems.push("location explainer still visible");
    if (info.geo) problems.push("geolocation called");
    if (blocked.length) problems.push("off-server " + [...new Set(blocked)].join(","));
    if (errors.length) problems.push(errors.join(" | "));
    console.log(problems.length ? "FAIL" : "ok", name, info.h1);
    if (problems.length) { console.log("  ", problems.join("; ")); failed++; }
    if (process.env.SHOT && name === "James" && !problems.length) {
      await page.screenshot({ path: process.env.SHOT, fullPage: false });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
if (failed) process.exit(1);
console.log("all", APPS.length, "apps open straight to the calculator");
