/**
 * A small stand-in for the Supabase client, so the tests run without a
 * real database. Each table returns the rows given to it; every query and
 * update is recorded so the tests can check what the app asked for.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export interface FakeOptions {
  signedIn?: boolean;
  /** Rows returned for each table, e.g. { profiles: { role: "admin" } }. */
  tables?: Record<string, unknown>;
  /** Rows returned by an update (an empty list means the database refused). */
  updateResult?: unknown[];
  /** Make every update fail, as if the database could not be reached. */
  updateError?: boolean;
  /** Make the client throw, as if there were no network. */
  throws?: boolean;
}

export interface FakeCall {
  table: string;
  action: "select" | "update";
  values?: Record<string, unknown>;
  filters: [string, unknown][];
}

export function fakeSupabase(opts: FakeOptions = {}) {
  const calls: FakeCall[] = [];

  const from = (table: string) => {
    if (opts.throws) throw new Error("network down");
    const call: FakeCall = { table, action: "select", filters: [] };
    calls.push(call);

    const finish = () => {
      if (call.action === "update") {
        return opts.updateError
          ? { data: null, error: { message: "failed" } }
          : { data: opts.updateResult ?? [], error: null };
      }
      return { data: opts.tables?.[table] ?? null, error: null };
    };

    const query = {
      select: () => query,
      update: (values: Record<string, unknown>) => {
        call.action = "update";
        call.values = values;
        return query;
      },
      eq: (column: string, value: unknown) => {
        call.filters.push([column, value]);
        return query;
      },
      limit: () => query,
      single: async () => finish(),
      maybeSingle: async () => finish(),
      then: (resolve: (v: unknown) => unknown) => Promise.resolve(finish()).then(resolve),
    };
    return query;
  };

  const client = {
    from,
    auth: {
      getSession: async () => ({
        data: { session: opts.signedIn ? { access_token: "token" } : null },
        error: null,
      }),
    },
  } as unknown as SupabaseClient;

  return { client, calls };
}
