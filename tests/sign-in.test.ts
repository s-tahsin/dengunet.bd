import { describe, expect, it } from "vitest";
import type { User } from "@supabase/supabase-js";
import { buildSessionUser, toAppRole } from "@/lib/supabase/session";
import { PORTAL } from "@/components/AuthCard";
import { fakeSupabase } from "./fake-supabase";

const user = (email = "demo02@example.com") =>
  ({ id: "user-1", email, app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: "" }) as User;

describe("Database role → app role", () => {
  it("maps each database role to the right app role", () => {
    expect(toAppRole("admin")).toBe("admin");
    expect(toAppRole("hospital_staff")).toBe("hospital");
    expect(toAppRole("public_user")).toBe("public");
  });

  it("treats a missing or unknown role as a public user (never admin)", () => {
    expect(toAppRole(null)).toBe("public");
    expect(toAppRole(undefined)).toBe("public");
    expect(toAppRole("superuser")).toBe("public");
    expect(toAppRole("Admin")).toBe("public");
  });

  it("sends each role to its own portal after sign-in", () => {
    expect(PORTAL[toAppRole("admin")]).toBe("/admin");
    expect(PORTAL[toAppRole("hospital_staff")]).toBe("/staff");
    expect(PORTAL[toAppRole("public_user")]).toBe("/portal");
  });
});

describe("Building the signed-in user from the database", () => {
  it("gives an approved staff member their own hospital", async () => {
    const { client } = fakeSupabase({
      tables: {
        profiles: { full_name: "Rahima Begum", role: "hospital_staff", home_district_id: 1 },
        districts: { slug: "dhaka" },
        hospital_staff: { hospital_id: 2 },
        hospitals: { source_id: "h2" },
      },
    });

    const session = await buildSessionUser(client, user());

    expect(session).toEqual({ name: "Rahima Begum", role: "hospital", districtId: "dhaka", hospitalId: "h2" });
  });

  it("only looks up approved staff links", async () => {
    const { client, calls } = fakeSupabase({
      tables: { profiles: { full_name: "Staff", role: "hospital_staff" }, hospital_staff: null },
    });

    const session = await buildSessionUser(client, user());

    const link = calls.find((c) => c.table === "hospital_staff");
    expect(link?.filters).toContainEqual(["approval_status", "approved"]);
    expect(session.hospitalId).toBeUndefined();
  });

  it("uses the profile's home district", async () => {
    const { client } = fakeSupabase({
      tables: { profiles: { full_name: "Karim", role: "public_user", home_district_id: 9 }, districts: { slug: "sylhet" } },
    });

    expect((await buildSessionUser(client, user())).districtId).toBe("sylhet");
  });

  it("falls back to the email name and Dhaka when the profile is empty", async () => {
    const { client } = fakeSupabase({ tables: { profiles: { full_name: null, role: "public_user" } } });

    const session = await buildSessionUser(client, user("nusrat.jahan@example.com"));

    expect(session).toEqual({ name: "nusrat.jahan", role: "public", districtId: "dhaka", hospitalId: undefined });
  });

  it("never gives admin rights when the profile can't be read", async () => {
    const { client } = fakeSupabase({ tables: {} });

    expect((await buildSessionUser(client, user())).role).toBe("public");
  });
});
