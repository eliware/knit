#!/usr/bin/env node
import dotenv from "dotenv";
import { createLogger } from "@eliware/common";
import packageJson from "../package.json" with { type: "json" };
import runCli from "../src/cli/cli.mjs";
import setupRuntime from "../src/cli/runtime.mjs";

dotenv.config({ path: process.env.KNIT_ENV_PATH || "/eliware/knit/.env" });
const logger = createLogger({ format: "json", timestamp: true, keys: ["requestId"] });
process.exitCode = await runCli(process.argv.slice(2), {
  version: packageJson.version,
  write: (text) => process.stdout.write(`${text}\n`),
  writeError: (text) => process.stderr.write(`${text}\n`),
  setupRuntime: () => setupRuntime({ processObj: process, log: logger }),
});
