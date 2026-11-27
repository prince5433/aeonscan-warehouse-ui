import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, ".local", "demo-credentials.json");
const local = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const env = { ...local, ...process.env };
const username = env.EVAL_ADMIN_USERNAME;
const password = env.EVAL_ADMIN_PASSWORD;
if (!username || !password)
  throw new Error("Supply local EVAL_ADMIN_USERNAME and EVAL_ADMIN_PASSWORD.");
const url = env.UI_BASE_URL || env.BASE_URL || "http://127.0.0.1:5173";
const destination = path.join(root, "docs", "screenshots");
mkdirSync(destination, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto(`${url}/login`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: path.join(destination, "login.png"),
    fullPage: true,
  });
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("heading", { name: "Warehouse overview" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: path.join(destination, "warehouse-desktop.png"),
    fullPage: true,
  });
  await page.getByRole("link", { name: "Audit dashboard" }).click();
  await page.getByRole("heading", { name: "Capacity over time" }).waitFor();
  await page.screenshot({
    path: path.join(destination, "dashboard.png"),
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("link", { name: "Shuttle status" }).click();
  await page.getByRole("heading", { name: "SH-01", exact: true }).waitFor();
  await page.screenshot({
    path: path.join(destination, "shuttle.png"),
    fullPage: true,
  });
  await page.getByRole("link", { name: "Warehouse map" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("heading", { name: "Warehouse overview" }).waitFor();
  await page.screenshot({
    path: path.join(destination, "warehouse-mobile.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Sign out" }).click();
  console.log(
    "Captured login, desktop/mobile warehouse, dashboard and shuttle screens.",
  );
} finally {
  await browser.close();
}
