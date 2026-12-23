function createRunQueries(pool) {
  return {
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
  };
}
export default createRunQueries;
