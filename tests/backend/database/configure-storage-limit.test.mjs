import configureStorageLimit from "../../../src/backend/database/configure-storage-limit.mjs";

test("uses the default per-run output limit", () => {
  expect(configureStorageLimit()).toBe(64 * 1024 * 1024);
});

test("accepts a positive safe integer output limit", () => {
  expect(configureStorageLimit(1_048_576)).toBe(1_048_576);
});

test.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])("rejects invalid output limit %s", (value) => {
  expect(() => configureStorageLimit(value)).toThrow(
    "KNIT_MAX_RUN_OUTPUT_BYTES must be a positive safe integer",
  );
});
