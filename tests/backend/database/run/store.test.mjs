import { jest } from "@jest/globals";
import createRunStore from "../../../../src/backend/database/run/store.mjs";

function createPool() {
  const runs = new Map();
  const steps = [];
  let stepId = 0;
  async function execute(sql, values = []) {
    if (sql.startsWith("SELECT id FROM runs WHERE delivery_id")) {
      const run = [...runs.values()].find((item) => item.delivery_id === values[0]);
      return [run ? [{ id: run.id }] : [], []];
    }
    if (sql.startsWith("INSERT INTO runs")) {
      const [
        id,
        delivery_id,
        event,
        repository,
        ref,
        before_sha,
        after_sha,
        target,
        created_at,
        updated_at,
      ] = values;
      if ([...runs.values()].some((run) => run.delivery_id && run.delivery_id === delivery_id)) {
        const error = new Error("Duplicate delivery");
        error.code = "ER_DUP_ENTRY";
        throw error;
      }
      runs.set(id, {
        id,
        delivery_id,
        event,
        repository,
        ref,
        before_sha,
        after_sha,
        target,
        status: "queued",
        storage_limit_reached: 0,
        created_at,
        updated_at,
      });
      return [{ affectedRows: 1 }, []];
    }
    if (sql.startsWith("SELECT * FROM runs WHERE id"))
      return [[runs.get(values[0])].filter(Boolean), []];
    if (sql.startsWith("SELECT * FROM runs ORDER BY")) {
      const ordered = [...runs.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
      return [ordered.slice(values[1], values[1] + values[0]), []];
    }
    if (sql.startsWith("SELECT * FROM steps")) {
      return [steps.filter((step) => step.run_id === values[0] && step.position > values[1]), []];
    }
    if (sql.startsWith("UPDATE runs SET status = 'unknown'")) {
      let affectedRows = 0;
      for (const run of runs.values()) {
        if (["queued", "running"].includes(run.status)) {
          run.status = "unknown";
          run.updated_at = values[0];
          affectedRows += 1;
        }
      }
      return [{ affectedRows }, []];
    }
    if (sql.startsWith("UPDATE runs SET status = 'running'")) {
      const run = runs.get(values[1]);
      if (run) Object.assign(run, { status: "running", updated_at: values[0] });
      return [{ affectedRows: run ? 1 : 0 }, []];
    }
    if (sql.startsWith("UPDATE runs SET status = 'failed'")) {
      const run = runs.get(values[1]);
      if (run)
        Object.assign(run, { storage_limit_reached: 1, status: "failed", updated_at: values[0] });
      return [{ affectedRows: run ? 1 : 0 }, []];
    }
    if (sql.startsWith("UPDATE runs SET storage_limit_reached = 1")) {
      const run = runs.get(values[1]);
      if (run)
        Object.assign(run, { storage_limit_reached: 1, status: "failed", updated_at: values[0] });
      return [{ affectedRows: run ? 1 : 0 }, []];
    }
    if (sql.startsWith("UPDATE runs SET status = ?")) {
      const run = runs.get(values[2]);
      if (run) Object.assign(run, { status: values[0], updated_at: values[1] });
      return [{ affectedRows: run ? 1 : 0 }, []];
    }
    if (sql.startsWith("UPDATE runs SET target")) {
      const run = runs.get(values[2]);
      if (run) Object.assign(run, { target: values[0], updated_at: values[1] });
      return [{ affectedRows: run ? 1 : 0 }, []];
    }
    if (sql.startsWith("DELETE FROM runs WHERE id")) {
      const run = runs.get(values[0]);
      const removed = run?.status === "queued" && runs.delete(values[0]);
      return [{ affectedRows: removed ? 1 : 0 }, []];
    }
    if (sql.startsWith("DELETE FROM runs")) {
      const oldRuns = [...runs.values()].filter((run) => run.created_at < values[0]);
      for (const run of oldRuns) runs.delete(run.id);
      return [{ affectedRows: oldRuns.length }, []];
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  }
  const connection = {
    beginTransaction: jest.fn(async () => {}),
    commit: jest.fn(async () => {}),
    rollback: jest.fn(async () => {}),
    release: jest.fn(),
    async execute(sql, values = []) {
      if (sql.startsWith("SELECT id FROM runs WHERE id"))
        return [[runs.has(values[0]) ? { id: values[0] } : undefined].filter(Boolean), []];
      if (sql.startsWith("SELECT COALESCE(SUM")) {
        const matching = steps.filter((step) => step.run_id === values[0]);
        const output_bytes = matching.reduce(
          (sum, step) => sum + Buffer.byteLength(step.command + step.stdout + step.stderr),
          0,
        );
        return [
          [{ output_bytes, position: Math.max(0, ...matching.map((step) => step.position)) }],
          [],
        ];
      }
      if (sql.startsWith("INSERT INTO steps")) {
        const [run_id, position, command, status, exit_code, duration_ms, stdout, stderr] = values;
        steps.push({
          id: ++stepId,
          run_id,
          position,
          command,
          status,
          exit_code,
          duration_ms,
          stdout,
          stderr,
        });
        return [{ affectedRows: 1 }, []];
      }
      return execute(sql, values);
    },
  };
  return { runs, steps, execute, getConnection: async () => connection };
}

test("discards a rejected queued run so its delivery can be sent again", async () => {
  const pool = createPool();
  let nextId = 0;
  const store = createRunStore(pool, { createId: () => String(++nextId) });
  const first = await store.createRun({ deliveryId: "delivery-1", event: "push" });
  await store.discardQueuedRun(first.id);
  const second = await store.createRun({ deliveryId: "delivery-1", event: "push" });
  expect(second).toEqual({ id: "2", duplicate: false });
  await store.startRun(second.id);
  await store.discardQueuedRun(second.id);
  expect((await store.getRun(second.id)).status).toBe("running");
});

test("persists unique runs and asynchronous redacted steps", async () => {
  const pool = createPool();
  let sequence = 0;
  const store = createRunStore(pool, {
    createId: () => String(++sequence),
    now: () => "2026-12-13",
  });
  const input = {
    deliveryId: "delivery-1",
    event: "push",
    repository: "eliware/knit",
    ref: "refs/heads/main",
    before: "a",
    after: "b",
    target: "prod",
  };
  await expect(store.createRun(input)).resolves.toEqual({ id: "1", duplicate: false });
  await expect(store.createRun(input)).resolves.toEqual({ id: "1", duplicate: true });
  await store.appendStep("1", {
    command: "deploy --password=sample-secret",
    status: "succeeded",
    exitCode: 0,
    durationMs: 10,
    stdout: "password=sample-secret",
    stderr: "",
  });
  await expect(store.listRuns(999, 0)).resolves.toHaveLength(1);
  await expect(store.listRuns(0, -1)).resolves.toHaveLength(1);
  await expect(store.getRun("missing")).resolves.toBeNull();
  const [step] = await store.getSteps("1");
  expect(step.stdout).not.toContain("sample-secret");
  await store.finishRun("1", "succeeded");
  await store.startRun("1");
  await store.setTarget("1", "staging");
  await expect(store.getRun("1")).resolves.toMatchObject({ status: "running", target: "staging" });
});

test("marks interrupted runs and prunes expired history", async () => {
  const pool = createPool();
  const store = createRunStore(pool, { createId: () => "2", now: () => "2026-12-13" });
  await store.createRun({ event: "push" });
  await expect(store.markInterrupted()).resolves.toBe(1);
  await expect(store.getRun("2")).resolves.toMatchObject({ status: "unknown" });
  await expect(store.pruneBefore("2026-12-14")).resolves.toBe(1);
  await expect(store.listRuns()).resolves.toEqual([]);
});

test("uses the configured output limit and stores an omission marker", async () => {
  const pool = createPool();
  const store = createRunStore(pool, { createId: () => "limited", maxOutputBytes: 32 });
  await store.createRun({ event: "push" });
  await expect(
    store.appendStep("limited", {
      command: "deploy",
      status: "succeeded",
      durationMs: 1,
      stdout: "x".repeat(64),
      stderr: "",
    }),
  ).resolves.toBe(true);
  await expect(store.getRun("limited")).resolves.toMatchObject({
    storage_limit_reached: 1,
    status: "failed",
  });
  const [step] = await store.getSteps("limited");
  expect(step.stderr).toContain("32-byte limit");
  expect(step.stdout).toBe("");
});

test("stores missing command fields as safe empty values", async () => {
  const pool = createPool();
  const store = createRunStore(pool, { createId: () => "optional" });
  await store.createRun({ event: "push", deliveryId: "" });
  await expect(store.appendStep("optional", { status: "succeeded", durationMs: 1 })).resolves.toBe(
    false,
  );
  await expect(store.getSteps("optional")).resolves.toEqual([
    expect.objectContaining({ command: "", exit_code: null, stdout: "", stderr: "" }),
  ]);
});

test("recovers a delivery race and rethrows unrelated insert errors", async () => {
  let lookup = 0;
  const duplicatePool = {
    async execute(sql) {
      if (sql.startsWith("SELECT id FROM runs WHERE delivery_id")) {
        lookup += 1;
        return [lookup === 1 ? [] : [{ id: "existing" }], []];
      }
      if (sql.startsWith("INSERT INTO runs"))
        throw Object.assign(new Error("duplicate delivery"), { code: "ER_DUP_ENTRY" });
      throw new Error(`Unexpected SQL: ${sql}`);
    },
  };
  const store = createRunStore(duplicatePool, { createId: () => "new" });
  await expect(store.createRun({ deliveryId: "delivery-race", event: "push" })).resolves.toEqual({
    id: "existing",
    duplicate: true,
  });

  const failure = new Error("database write failed");
  const failedStore = createRunStore(
    { execute: jest.fn().mockRejectedValue(failure) },
    { createId: () => "new" },
  );
  await expect(failedStore.createRun({ event: "push" })).rejects.toBe(failure);

  let emptyLookups = 0;
  const lostRacePool = {
    async execute(sql) {
      if (sql.startsWith("SELECT id FROM runs WHERE delivery_id")) {
        emptyLookups += 1;
        return [[], []];
      }
      if (sql.startsWith("INSERT INTO runs"))
        throw Object.assign(new Error("delivery duplicate"), { code: "ER_DUP_ENTRY" });
      throw new Error(`Unexpected SQL: ${sql}`);
    },
  };
  const lostRaceStore = createRunStore(lostRacePool, { createId: () => "lost" });
  await expect(
    lostRaceStore.createRun({ deliveryId: "delivery-lost", event: "push" }),
  ).rejects.toMatchObject({ code: "ER_DUP_ENTRY" });
  expect(emptyLookups).toBe(2);
});

test("uses default run store options", async () => {
  const pool = createPool();
  createRunStore(pool);
  const store = createRunStore(pool, { createId: () => "default" });
  await expect(store.createRun({ event: "push" })).resolves.toMatchObject({ duplicate: false });
});
