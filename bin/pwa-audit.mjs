#!/usr/bin/env node
import fs from "node:fs";
const report = JSON.parse(fs.readFileSync("artifacts/lighthouse.json", "utf8"));
const categories = report.categories || {};
const failed = Object.entries(categories).filter(([, value]) => value.score < 0.9);
for (const [name, result] of Object.entries(categories))
  process.stdout.write(`${result.score >= 0.9 ? "PASS" : "FAIL"} ${name}: ${result.score}\n`);
if (failed.length > 0) process.exitCode = 1;
