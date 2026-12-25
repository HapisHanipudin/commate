import { afterAll, beforeAll, expect, test } from "bun:test";
import { Client } from "pg";
import { startLocalDb } from "./local";

let server: Awaited<ReturnType<typeof startLocalDb>>;

beforeAll(async () => {
  server = await startLocalDb({ port: 0 });
  // Postgres starts slowly on a busy computer, and hooks get only 5 seconds by default.
}, 30_000);

afterAll(() => server.stop());

/** Sends each protocol message in its own packet, like the socket inside a Worker does. */
const query = async (id: number) => {
  const client = new Client(server.url);
  await client.connect();
  const { stream } = (client as unknown as { connection: { stream: import("node:net").Socket } })
    .connection;
  const write = stream.write.bind(stream);
  let last = Promise.resolve();
  Object.assign(stream, {
    cork: undefined,
    uncork: undefined,
    write: (...args: Parameters<typeof write>) => {
      last = last.then(async () => {
        await Bun.sleep(1);
        write(...args);
      });
      return true;
    },
  });
  const { rows } = await client.query(`select $1::int as value, ${id} as expected`, [id]);
  await client.end();
  return rows;
};

test("queries on several connections at once each get their own rows", async () => {
  const ids = [1, 2, 3, 4, 5];
  const results = await Promise.all(ids.map(query));
  expect(results).toEqual(ids.map((id) => [{ value: id, expected: id }]));
});
