import createSessionCrypto from "./session-crypto.mjs";

function once(callback) {
  let called = false;
  return (...args) => {
    if (called) return;
    called = true;
    callback(...args);
  };
}

function createMysqlSessionStore({ pool, secret, log }) {
  if (typeof secret !== "string" || !/^[A-Za-z0-9_-]{64}$/u.test(secret))
    throw new Error("KNIT_SESSION_SECRET must be a 64-character base64url secret");
  const sessionCrypto = createSessionCrypto(secret);
  const { hash } = sessionCrypto;
  const reportError = (operation, error, callback) => {
    log?.error("Knit session database operation failed", {
      operation,
      code: error?.code,
    });
    callback(error);
  };

  const store = {
    get(sessionId, callback) {
      const done = once(callback);
      pool
        .execute(
          "SELECT session_data FROM web_sessions WHERE session_hash = ? AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(6))",
          [hash(sessionId)],
        )
        .then(([rows]) => done(null, rows[0] ? sessionCrypto.decrypt(rows[0].session_data) : null))
        .catch((error) => reportError("sessionGet", error, done));
    },

    set(sessionId, session, callback) {
      const done = once(callback);
      const sessionHash = hash(sessionId);
      const generation = hash(session.__fastifySessionMetadata?.generation ?? sessionId);
      const sessionData = sessionCrypto.encrypt(session);
      const expiresAt = session.cookie?.expires ?? null;
      pool
        .execute(
          `INSERT INTO web_sessions (session_hash, generation_hash, session_data, expires_at)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             session_data = IF(generation_hash = VALUES(generation_hash)
               AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(6)), VALUES(session_data), session_data),
             expires_at = IF(generation_hash = VALUES(generation_hash)
               AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(6)), VALUES(expires_at), expires_at),
             generation_hash = IF(generation_hash = VALUES(generation_hash)
               AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(6)), VALUES(generation_hash), generation_hash)`,
          [sessionHash, generation, sessionData, expiresAt],
        )
        .then(() => done())
        .catch((error) => reportError("sessionSet", error, done));
    },

    compareAndSet(sessionId, expectedGeneration, session, callback) {
      const done = once(callback);
      const sessionHash = hash(sessionId);
      const expected = hash(expectedGeneration);
      pool
        .execute(
          "SELECT session_hash FROM web_sessions WHERE session_hash = ? AND generation_hash = ? AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(6))",
          [sessionHash, expected],
        )
        .then(([rows]) => {
          if (!rows.length)
            return done(Object.assign(new Error("Session changed"), { code: "ENOENT" }));
          const generation = hash(session.__fastifySessionMetadata?.generation ?? sessionId);
          const sessionData = sessionCrypto.encrypt(session);
          const expiresAt = session.cookie?.expires ?? null;
          return pool
            .execute(
              `UPDATE web_sessions SET generation_hash = ?, session_data = ?, expires_at = ?
               WHERE session_hash = ? AND generation_hash = ?
                 AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(6))`,
              [generation, sessionData, expiresAt, sessionHash, expected],
            )
            .then(([result]) => {
              if (result.affectedRows !== 0) return done();
              return pool
                .execute(
                  "SELECT session_hash FROM web_sessions WHERE session_hash = ? AND generation_hash = ? AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(6))",
                  [sessionHash, expected],
                )
                .then(([currentRows]) =>
                  done(
                    currentRows.length
                      ? undefined
                      : Object.assign(new Error("Session changed"), { code: "ENOENT" }),
                  ),
                );
            });
        })
        .catch((error) => reportError("sessionCompareAndSet", error, done));
    },

    destroy(sessionId, callback) {
      const done = once(callback);
      pool
        .execute("DELETE FROM web_sessions WHERE session_hash = ?", [hash(sessionId)])
        .then(() => done())
        .catch((error) => reportError("sessionDestroy", error, done));
    },
  };

  return {
    store,
    async deleteExpired() {
      const [result] = await pool.execute(
        "DELETE FROM web_sessions WHERE expires_at IS NOT NULL AND expires_at <= UTC_TIMESTAMP(6) LIMIT 1000",
      );
      return result.affectedRows;
    },
  };
}

export default createMysqlSessionStore;
Object.assign(createMysqlSessionStore, { createMysqlSessionStore });
