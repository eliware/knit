import { redactText } from "@eliware/common";

async function appendStep(pool, id, step, { timestamp, maxOutputBytes }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [runs] = await connection.execute("SELECT id FROM runs WHERE id = ? FOR UPDATE", [id]);
    if (!runs[0]) throw new Error("Run was not found while storing a step");
    const [usage] = await connection.execute(
      "SELECT COALESCE(SUM(OCTET_LENGTH(command) + OCTET_LENGTH(stdout) + OCTET_LENGTH(stderr)), 0) AS output_bytes, COALESCE(MAX(position), 0) AS position FROM steps WHERE run_id = ?",
      [id],
    );
    const command = redactText(step.command || "");
    const stdout = redactText(step.stdout || "");
    const stderr = redactText(step.stderr || "");
    const outputBytes =
      Buffer.byteLength(command) + Buffer.byteLength(stdout) + Buffer.byteLength(stderr);
    const remainingBytes = Math.max(0, maxOutputBytes - Number(usage[0].output_bytes));
    const storageLimitReached = Number(usage[0].output_bytes) + outputBytes > maxOutputBytes;
    const marker = storageLimitReached
      ? Buffer.from(`${maxOutputBytes}-byte limit reached.`).subarray(0, remainingBytes).toString()
      : "";
    await connection.execute(
      "INSERT INTO steps (run_id, position, command, status, exit_code, duration_ms, stdout, stderr) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        id,
        Number(usage[0].position) + 1,
        storageLimitReached ? "" : command,
        storageLimitReached ? "failed" : step.status,
        storageLimitReached ? (step.exitCode ?? 1) : (step.exitCode ?? null),
        step.durationMs || 0,
        storageLimitReached ? "" : stdout,
        storageLimitReached ? marker : stderr,
      ],
    );
    if (storageLimitReached)
      await connection.execute(
        "UPDATE runs SET storage_limit_reached = 1, status = 'failed', updated_at = ? WHERE id = ?",
        [timestamp(), id],
      );
    await connection.commit();
    return storageLimitReached;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export default appendStep;
Object.assign(appendStep, { appendStep });
