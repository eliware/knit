const DEFAULT_MAX_RUN_OUTPUT_BYTES = 64 * 1024 * 1024;

function configureStorageLimit(
  maxOutputBytes = Number(process.env.KNIT_MAX_RUN_OUTPUT_BYTES || DEFAULT_MAX_RUN_OUTPUT_BYTES),
) {
  if (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1)
    throw new Error("KNIT_MAX_RUN_OUTPUT_BYTES must be a positive safe integer");
  return maxOutputBytes;
}

export default configureStorageLimit;
Object.assign(configureStorageLimit, { configureStorageLimit });
