/**
 * The Active App opens straight to the calculator and shows Active-i Pro.
 * Geolocation, ntfy, ipwho.is and BigDataCloud are blocked.
 *
 *   BASE=http://127.0.0.1:8801 node tests/active-ui.mjs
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
await page.goto(BASE + "/active/", { waitUntil: "domcontentloaded" });
await page.waitForSelector("[data-month]", { timeout: 15000 });
const info = await page.evaluate(() => ({
  title: document.title,
  h1: document.querySelector("h1")?.textContent || "",
  gate: !!document.getElementById("gate"),
  hidden: !!document.getElementById("root")?.hidden,
  months: document.querySelectorAll("[data-month]").length,
  text: document.body.innerText,
  selects: [...document.querySelectorAll("select")].map((el) => el.options[el.selectedIndex]?.text || ""),
  geo: !!window.__geoCalled
}));
const problems = [];
if (info.title !== "SA Pool Building Pool Heat Pump Calculator") problems.push("title " + info.title);
if (info.h1 !== "SA Pool Building Pool Heat Pump Calculator") problems.push("h1 " + info.h1);
if (info.gate || info.hidden) problems.push("gate");
if (info.months < 12) problems.push("months " + info.months);
const shown = ["Active-i Pro 13", "Active-i Pro 17", "Active-i Pro 20"].filter((name) => info.text.includes(name));
if (shown.length !== 1) problems.push("shown " + shown.join(","));
if (info.text.includes("Fusion")) problems.push("Fusion still shown");
if (info.text.includes("Sapphire")) problems.push("Sapphire selector");
if (!info.text.includes("Supply -")) problems.push("price label");
if (!info.selects.includes("SA") || !info.selects.includes("Adelaide")) problems.push("location " + info.selects.join("|"));
if (info.geo) problems.push("geolocation");
if (blocked.length) problems.push("off-server " + [...new Set(blocked)].join(","));
if (errors.length) problems.push(errors.join(" | "));
const result = info.text.split("\n").filter((line) => /kW|Supply|Active-i Pro|Force-Ai|Cheaper|winter/.test(line)).slice(0, 16);
console.log(problems.length ? "FAIL" : "ok");
console.log(result.join("\n"));
if (problems.length) { console.log(problems.join("; ")); await browser.close(); process.exit(1); }
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
await browser.close();
console.log("active app opened with a result");
