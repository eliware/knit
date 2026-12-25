#!/usr/bin/env node
import packageJson from "../package.json" with { type: "json" };
const args = process.argv.slice(2);
if (args[0] === "--help") {
  process.stdout.write("Usage: knit [--help|--version]\n");
} else if (args[0] === "--version") {
  process.stdout.write(`${packageJson.version}\n`);
} else if (args.length > 0) {
  process.stderr.write("Unsupported argument. Run knit --help for usage.\n");
  process.exitCode = 2;
} else {
  const { default: mainModule } = await import("../src/backend/main.mjs");
  mainModule.start();
}
