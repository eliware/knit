function createSessionCompareAndSet({ pool, sessionCrypto, once, reportError }) {
  const { hash } = sessionCrypto;
  return function compareAndSet(sessionId, expectedGeneration, session, callback) {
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
  };
}

export default createSessionCompareAndSet;
