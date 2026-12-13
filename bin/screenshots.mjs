#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer";
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.goto(process.env.KNIT_URL || "http://127.0.0.1:1100", { waitUntil: "networkidle0" });
  await fs.mkdir("artifacts", { recursive: true });
  await page.screenshot({ path: path.resolve("artifacts/knit-dashboard.png"), fullPage: true });
} finally {
  await browser.close();
}
