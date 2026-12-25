import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

/** Parse, Bind, Describe, Execute, Close, Flush. A query is not finished until Sync follows. */
const UNFINISHED = new Set([..."PBDECH"].map((type) => type.charCodeAt(0)));

/**
 * Postgres with pgvector inside this process, for development and tests.
 *
 * PGlite has one session for all connections, and its server takes their messages in turns.
 * Two requests at the same time would overwrite each other's statement and swap rows. The
 * server already lets an open transaction finish first, so an unfinished query poses as one.
 */
export const startLocalDb = async (options: { port: number; dataDir?: string }) => {
  const db = await PGlite.create({ dataDir: options.dataDir, extensions: { vector } });
  const { execProtocolRawStream, isInTransaction } = db;
  let unfinished = false;
  db.execProtocolRawStream = (message, ...rest) => {
    unfinished = UNFINISHED.has(message[0]!);
    return execProtocolRawStream.call(db, message, ...rest);
  };
  db.isInTransaction = () => unfinished || isInTransaction.call(db);

  const server = new PGLiteSocketServer({ db, port: options.port, maxConnections: 20 });
  await server.start();
  return {
    url: `postgresql://postgres:postgres@${server.getServerConn()}/postgres`,
    stop: () => server.stop(),
  };
};

if (import.meta.main) {
  const { url } = await startLocalDb({ port: 5432, dataDir: "./.pglite" });
  console.log(`Postgres lokal siap di ${url}`);
}
