import { jest } from "@jest/globals";
import createRunQueries from "../../../../src/backend/database/run/queries.mjs";
test("reads runs and steps with bounded pagination", async () => {
  const execute = jest
    .fn()
    .mockResolvedValueOnce([[{ id: "1" }]])
    .mockResolvedValueOnce([[]])
    .mockResolvedValueOnce([[]]);
  const queries = createRunQueries({ execute });
  expect(await queries.listRuns(200, -1)).toEqual([{ id: "1" }]);
  expect(execute.mock.calls[0][1]).toEqual([100, 0]);
  expect(await queries.getRun("1")).toBeNull();
  expect(await queries.getSteps("1", -1)).toEqual([]);
});
