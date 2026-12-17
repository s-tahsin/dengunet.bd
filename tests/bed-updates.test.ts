import { describe, expect, it } from "vitest";
import { saveBedsToDatabase } from "@/lib/supabase/beds";
import { fakeSupabase } from "./fake-supabase";

describe("Saving hospital bed updates", () => {
  it("saves the new numbers for a signed-in, approved staff member", async () => {
    const { client, calls } = fakeSupabase({ signedIn: true, updateResult: [{ id: 2 }] });

    const result = await saveBedsToDatabase("h2", 31, 3, client);

    expect(result).toBe("saved");
    const update = calls.find((c) => c.action === "update");
    expect(update?.table).toBe("hospitals");
    expect(update?.values).toMatchObject({ available_dengue_beds: 31, available_icu_beds: 3 });
    expect(update?.values?.beds_updated_at).toEqual(expect.any(String));
  });

  it("finds the hospital by its app id (source_id)", async () => {
    const { client, calls } = fakeSupabase({ signedIn: true, updateResult: [{ id: 7 }] });

    await saveBedsToDatabase("h7", 10, 0, client);

    expect(calls[0].filters).toContainEqual(["source_id", "h7"]);
  });

  it("does not save when nobody is signed in (demo view)", async () => {
    const { client, calls } = fakeSupabase({ signedIn: false });

    const result = await saveBedsToDatabase("h2", 31, 3, client);

    expect(result).toBe("not-allowed");
    expect(calls).toHaveLength(0);
  });

  it("reports not allowed when the database refuses (not staff of this hospital)", async () => {
    const { client } = fakeSupabase({ signedIn: true, updateResult: [] });

    expect(await saveBedsToDatabase("h2", 31, 3, client)).toBe("not-allowed");
  });

  it("reports offline when the database returns an error", async () => {
    const { client } = fakeSupabase({ signedIn: true, updateError: true });

    expect(await saveBedsToDatabase("h2", 31, 3, client)).toBe("offline");
  });

  it("reports offline when the network is down", async () => {
    const { client } = fakeSupabase({ signedIn: true, throws: true });

    expect(await saveBedsToDatabase("h2", 31, 3, client)).toBe("offline");
  });

  it("rejects negative bed numbers without contacting the database", async () => {
    const { client, calls } = fakeSupabase({ signedIn: true, updateResult: [{ id: 2 }] });

    expect(await saveBedsToDatabase("h2", -1, 3, client)).toBe("not-allowed");
    expect(await saveBedsToDatabase("h2", 5, -2, client)).toBe("not-allowed");
    expect(calls).toHaveLength(0);
  });
});
