import createRunIdGenerator from "../../../src/backend/database/snowflake.mjs";
test("requires a unique valid worker and process pair", () => {
  expect(() => createRunIdGenerator({ workerId: "invalid", processId: 1 })).toThrow(
    "KNIT_SNOWFLAKE_WORKER_ID must be an integer from 0 to 31",
  );
  expect(() => createRunIdGenerator({ workerId: 32, processId: 1 })).toThrow(
    "KNIT_SNOWFLAKE_WORKER_ID must be an integer from 0 to 31",
  );
  expect(() => createRunIdGenerator({ workerId: 1, processId: 32 })).toThrow(
    "KNIT_SNOWFLAKE_PROCESS_ID must be an integer from 0 to 31",
  );
  expect(() => createRunIdGenerator({ workerId: -1, processId: 1 })).toThrow(
    "KNIT_SNOWFLAKE_WORKER_ID must be an integer from 0 to 31",
  );
  expect(() => createRunIdGenerator({ workerId: 1, processId: -1 })).toThrow(
    "KNIT_SNOWFLAKE_PROCESS_ID must be an integer from 0 to 31",
  );
  const nextId = createRunIdGenerator({ workerId: 1, processId: 2 });
  expect(nextId()).toMatch(/^\d+$/u);
  const oldWorker = process.env.KNIT_SNOWFLAKE_WORKER_ID;
  const oldProcess = process.env.KNIT_SNOWFLAKE_PROCESS_ID;
  process.env.KNIT_SNOWFLAKE_WORKER_ID = "3";
  process.env.KNIT_SNOWFLAKE_PROCESS_ID = "4";
  expect(createRunIdGenerator()()).toMatch(/^\d+$/u);
  if (oldWorker === undefined) delete process.env.KNIT_SNOWFLAKE_WORKER_ID;
  else process.env.KNIT_SNOWFLAKE_WORKER_ID = oldWorker;
  if (oldProcess === undefined) delete process.env.KNIT_SNOWFLAKE_PROCESS_ID;
  else process.env.KNIT_SNOWFLAKE_PROCESS_ID = oldProcess;
});
