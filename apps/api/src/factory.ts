import { OpenAPIHono, z } from "@hono/zod-openapi";
import type { Context } from "hono";
import type { Db } from "./db";
import type { UserRow } from "./db/schema";
import type { Env } from "./env";

export type AppEnv = {
  Bindings: Env;
  Variables: {
    db: Db;
    /** Set by `requireUser`. */
    user: UserRow;
  };
};

export type AppContext = Context<AppEnv>;

export const createRouter = () =>
  new OpenAPIHono<AppEnv>({
    defaultHook: (result, c) => {
      if (!result.success) {
        return c.json(
          { message: "Permintaan tidak valid.", detail: z.prettifyError(result.error) },
          400,
        );
      }
    },
  });

/** OpenAPI entry for a JSON response. */
export const json = <T extends z.ZodType>(description: string, schema: T) => ({
  description,
  content: { "application/json": { schema } },
});

export const errorSchema = z.object({ message: z.string() });
