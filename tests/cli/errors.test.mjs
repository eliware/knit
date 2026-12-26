import reportCliError from "../../src/cli/errors.mjs";

test("prints the CLI error and returns failure", () => {
  const errors = [];
  expect(reportCliError(new Error("API failed"), (message) => errors.push(message))).toBe(1);
  expect(errors).toEqual(["API failed"]);
});

test("uses a default message for an empty error", () => {
  const errors = [];
  reportCliError({}, (message) => errors.push(message));
  expect(errors).toEqual(["@eliware/knit could not contact or authenticate with the API."]);
});
