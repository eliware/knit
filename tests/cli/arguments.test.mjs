import parseArguments from "../../src/cli/arguments.mjs";

test.each([
  [[], { type: "help" }],
  [["--help"], { type: "help" }],
  [["--version"], { type: "version" }],
  [["runs"], { type: "runs" }],
  [["run", "123"], { type: "run", id: "123" }],
  [["logs", "123"], { type: "logs", id: "123", follow: false }],
  [["logs", "123", "--follow"], { type: "logs", id: "123", follow: true }],
])("parses %j", (args, expected) => {
  expect(parseArguments(args)).toEqual(expected);
});

test("returns the unsupported input", () => {
  expect(parseArguments(["run"])).toEqual({ type: "unknown", argument: "run" });
});
