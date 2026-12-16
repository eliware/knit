import { createSnowflakeGenerator } from "@eliware/common/snowflake";
function createRunIdGenerator({
  workerId = process.env.KNIT_SNOWFLAKE_WORKER_ID,
  processId = process.env.KNIT_SNOWFLAKE_PROCESS_ID,
} = {}) {
  const worker = Number(workerId);
  const process = Number(processId);
  if (!Number.isInteger(worker) || worker < 0 || worker > 31)
    throw new Error("KNIT_SNOWFLAKE_WORKER_ID must be an integer from 0 to 31");
  if (!Number.isInteger(process) || process < 0 || process > 31)
    throw new Error("KNIT_SNOWFLAKE_PROCESS_ID must be an integer from 0 to 31");
  return createSnowflakeGenerator({ workerId: worker, processId: process });
}
export default createRunIdGenerator;
Object.assign(createRunIdGenerator, { createRunIdGenerator });
