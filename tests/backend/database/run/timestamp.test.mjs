import mysqlTimestamp from "../../../../src/backend/database/run/timestamp.mjs";

test("converts timestamps to UTC and preserves milliseconds", () => {
  expect(mysqlTimestamp("2026-12-13T01:00:00.123+01:00")).toBe("2026-12-13 00:00:00.123");
});
