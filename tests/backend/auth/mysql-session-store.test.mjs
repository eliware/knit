import createSessionStore from "../../../src/backend/auth/mysql-session-store.mjs";
import { jest } from "@jest/globals";

function createPool() {
  const sessions = new Map();
  return {
    sessions,
    async execute(sql, values = []) {
      if (sql.startsWith("SELECT session_data FROM web_sessions")) {
        const row = sessions.get(values[0]);
        return [[row ? { session_data: row.session_data } : undefined].filter(Boolean), []];
      }
      if (sql.startsWith("INSERT INTO web_sessions")) {
        const [session_hash, generation_hash, session_data, expires_at] = values;
        const current = sessions.get(session_hash);
        if (!current || current.generation_hash === generation_hash) {
          sessions.set(session_hash, { generation_hash, session_data, expires_at });
        }
        return [{ affectedRows: 1 }, []];
      }
      if (sql.startsWith("SELECT session_hash FROM web_sessions")) {
        const row = sessions.get(values[0]);
        return [
          [row?.generation_hash === values[1] ? { session_hash: values[0] } : undefined].filter(
            Boolean,
          ),
          [],
        ];
      }
      if (sql.startsWith("UPDATE web_sessions SET")) {
        const [generation_hash, session_data, expires_at, session_hash, expected] = values;
        const row = sessions.get(session_hash);
        if (row?.generation_hash === expected) {
          sessions.set(session_hash, { generation_hash, session_data, expires_at });
          return [{ affectedRows: 1 }, []];
        }
        return [{ affectedRows: 0 }, []];
      }
      if (sql.startsWith("DELETE FROM web_sessions WHERE session_hash")) {
        return [{ affectedRows: Number(sessions.delete(values[0])) }, []];
      }
      if (sql.startsWith("DELETE FROM web_sessions WHERE expires_at"))
        return [{ affectedRows: 0 }, []];
      throw new Error(`Unexpected SQL: ${sql}`);
    },
  };
}

function callStore(store, method, ...args) {
  return new Promise((resolve, reject) => {
    store[method](...args, (error, value) => (error ? reject(error) : resolve(value)));
  });
}

test("encrypts sessions, persists them, and supports compare-and-set updates", async () => {
  const pool = createPool();
  const { store } = createSessionStore({ pool, secret: "a".repeat(64) });
  const initial = {
    __fastifySessionMetadata: { generation: "generation-1" },
    identity: { subject: "user-1" },
    cookie: { expires: null },
  };
  await callStore(store, "set", "session-id", initial);
  const [row] = [...pool.sessions.values()];
  expect(row.session_data).not.toContain("user-1");
  await expect(callStore(store, "get", "session-id")).resolves.toMatchObject({
    identity: { subject: "user-1" },
  });

  const updated = {
    __fastifySessionMetadata: { generation: "generation-2" },
    identity: { subject: "user-2" },
    cookie: { expires: null },
  };
  await callStore(store, "compareAndSet", "session-id", "generation-1", updated);
  await expect(callStore(store, "get", "session-id")).resolves.toMatchObject({
    identity: { subject: "user-2" },
  });
  await callStore(store, "destroy", "session-id");
  await expect(callStore(store, "get", "session-id")).resolves.toBeNull();
});

test("rejects a compare-and-set for a missing session", async () => {
  const { store } = createSessionStore({ pool: createPool(), secret: "a".repeat(64) });
  await expect(
    callStore(store, "compareAndSet", "missing", "generation", {}),
  ).rejects.toMatchObject({
    code: "ENOENT",
  });
});

test("removes expired session rows in bounded batches", async () => {
  const pool = createPool();
  const { deleteExpired } = createSessionStore({ pool, secret: "a".repeat(64) });
  await expect(deleteExpired()).resolves.toBe(0);
  expect(pool.sessions.size).toBe(0);
});

test("reports MariaDB errors from each session operation", async () => {
  const failure = Object.assign(new Error("database unavailable"), { code: "ER_DB" });
  const pool = { execute: jest.fn().mockRejectedValue(failure) };
  const log = { error: jest.fn() };
  const { store } = createSessionStore({ pool, secret: "a".repeat(64), log });
  await expect(callStore(store, "get", "id")).rejects.toBe(failure);
  await expect(callStore(store, "set", "id", {})).rejects.toBe(failure);
  await expect(callStore(store, "compareAndSet", "id", "generation", {})).rejects.toBe(failure);
  await expect(callStore(store, "destroy", "id")).rejects.toBe(failure);
  expect(log.error).toHaveBeenCalledTimes(4);
});

test("reconciles a session update race", async () => {
  for (const keepSession of [true, false]) {
    let queryCount = 0;
    const pool = {
      async execute(sql) {
        if (sql.startsWith("SELECT session_hash FROM web_sessions")) {
          queryCount += 1;
          return [queryCount === 1 || keepSession ? [{ session_hash: "hash" }] : [], []];
        }
        if (sql.startsWith("UPDATE web_sessions SET")) return [{ affectedRows: 0 }, []];
        throw new Error(`Unexpected SQL: ${sql}`);
      },
    };
    const { store } = createSessionStore({ pool, secret: "a".repeat(64) });
    const result = callStore(store, "compareAndSet", "id", "generation", {});
    if (keepSession) await expect(result).resolves.toBeUndefined();
    else await expect(result).rejects.toMatchObject({ code: "ENOENT" });
  }
});

test("calls a session callback only once after callback failure", async () => {
  const pool = createPool();
  const log = { error: jest.fn() };
  const { store } = createSessionStore({ pool, secret: "a".repeat(64), log });
  const callback = jest.fn(() => {
    throw new Error("callback failed");
  });
  store.set("id", {}, callback);
  await Promise.resolve();
  await Promise.resolve();
  expect(callback).toHaveBeenCalledTimes(1);
  expect(log.error).toHaveBeenCalledWith("@eliware/knit session database operation failed", {
    operation: "sessionSet",
    code: undefined,
  });
});

test("rejects an invalid session store secret", () => {
  expect(() => createSessionStore({ pool: createPool(), secret: "weak" })).toThrow(
    "KNIT_SESSION_SECRET must be a 64-character base64url secret",
  );
});
