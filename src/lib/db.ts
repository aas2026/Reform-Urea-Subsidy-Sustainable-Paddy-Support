/**
 * Connection to the Neon Postgres database (project icy-truth-07153652).
 *
 * Server code only: never import this from a client component. The connection
 * string comes from the DATABASE_URL environment variable, which is set in
 * Vercel (and in a local, git-ignored .env file). It is never committed.
 *
 * Used by cropStore.ts, soilStore.ts and photoStore.ts; see
 * docs/ARCHITECTURE.md sections 6.1 and 13.2 before adding another.
 */
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let sql: NeonQueryFunction<false, false> | undefined;

/** Returns the database URL, or throws a clear error when it is not set. */
export function databaseUrl(env: Record<string, string | undefined> = process.env): string {
  const url = env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add it in Vercel (Project Settings > Environment Variables) or copy .env.example to .env.",
    );
  }
  return url;
}

/** A query function for the Neon database, created on first use. */
export function getSql(): NeonQueryFunction<false, false> {
  sql ??= neon(databaseUrl());
  return sql;
}

/**
 * Runs a set-up step (creating a table) once and shares it between callers.
 * A failed try is forgotten, so a dropped connection cannot block later ones.
 */
export function once(step: () => Promise<unknown>): () => Promise<unknown> {
  let ready: Promise<unknown> | undefined;
  return () => {
    if (!ready) {
      const attempt = step();
      ready = attempt;
      attempt.catch(() => {
        if (ready === attempt) ready = undefined;
      });
    }
    return ready;
  };
}
