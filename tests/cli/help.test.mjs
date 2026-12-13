import writeHelp from "../../src/cli/help.mjs";

test("documents all supported CLI commands", () => {
  const lines = [];
  writeHelp((line) => lines.push(line));
  expect(lines.join("\n")).toContain("knit-cli <runs|run ID|logs ID [--follow]|--help|--version>");
  expect(lines.join("\n")).toContain("logs ID [--follow]");
});
