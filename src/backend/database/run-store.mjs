import appendStep from "./append-step.mjs";
import configureStorageLimit from "./configure-storage-limit.mjs";

function mysqlTimestamp(value) {
  return new Date(value).toISOString().replace("T", " ").replace("Z", "");
}

function createRunStore(
  pool,
  { createId, now = () => new Date().toISOString(), maxOutputBytes = configureStorageLimit() } = {},
) {
  maxOutputBytes = configureStorageLimit(maxOutputBytes);
  const timestamp = () => mysqlTimestamp(now());

  return {
    async createRun(data) {
      if (data.deliveryId) {
        const [existing] = await pool.execute("SELECT id FROM runs WHERE delivery_id = ?", [
          data.deliveryId,
        ]);
        if (existing[0]) return { id: existing[0].id, duplicate: true };
      }
      const id = String(createId());
      const createdAt = timestamp();
      try {
        await pool.execute(
          "INSERT INTO runs (id, delivery_id, event, repository, ref, before_sha, after_sha, target, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?)",
          [
            id,
            data.deliveryId || null,
            data.event,
            data.repository || null,
            data.ref || null,
            data.before || null,
            data.after || null,
            data.target || null,
            createdAt,
            createdAt,
          ],
        );
        return { id, duplicate: false };
      } catch (error) {
        if (error.code !== "ER_DUP_ENTRY" || !data.deliveryId) throw error;
        const [existing] = await pool.execute("SELECT id FROM runs WHERE delivery_id = ?", [
          data.deliveryId,
        ]);
        if (!existing[0]) throw error;
        return { id: existing[0].id, duplicate: true };
      }
    },

    async listRuns(limit = 50, offset = 0) {
      const count = Math.max(1, Math.min(100, Number(limit) || 50));
      const start = Math.max(0, Number(offset) || 0);
      const [rows] = await pool.execute(
        "SELECT * FROM runs ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
        [count, start],
      );
      return rows;
    },

    async getRun(id) {
      const [rows] = await pool.execute("SELECT * FROM runs WHERE id = ? LIMIT 1", [id]);
      return rows[0] || null;
    },

    async getSteps(id, after = 0) {
      const [rows] = await pool.execute(
        "SELECT * FROM steps WHERE run_id = ? AND position > ? ORDER BY position",
        [id, Math.max(0, Number(after) || 0)],
      );
      return rows;
    },

    appendStep: (id, step) => appendStep(pool, id, step, { timestamp, maxOutputBytes }),

    async discardQueuedRun(id) {
      await pool.execute("DELETE FROM runs WHERE id = ? AND status = 'queued'", [id]);
    },

    async finishRun(id, status) {
      await pool.execute("UPDATE runs SET status = ?, updated_at = ? WHERE id = ?", [
        status,
        timestamp(),
        id,
      ]);
    },

    async startRun(id) {
      await pool.execute("UPDATE runs SET status = 'running', updated_at = ? WHERE id = ?", [
        timestamp(),
        id,
      ]);
    },

    async setTarget(id, target) {
      await pool.execute("UPDATE runs SET target = ?, updated_at = ? WHERE id = ?", [
        target,
        timestamp(),
        id,
      ]);
    },

    async markInterrupted() {
      const [result] = await pool.execute(
        "UPDATE runs SET status = 'unknown', updated_at = ? WHERE status IN ('queued', 'running')",
        [timestamp()],
      );
      return result.affectedRows;
    },

    async pruneBefore(value) {
      const [result] = await pool.execute("DELETE FROM runs WHERE created_at < ?", [
        mysqlTimestamp(value),
      ]);
      return result.affectedRows;
    },
  };
}

export default createRunStore;
Object.assign(createRunStore, { createRunStore, mysqlTimestamp });
