"use client";

/**
 * App-wide state: seed/Supabase data in raw form (what the agents operate
 * on), the derived risk map, the agent feed + coordinator plan, and the
 * signed-in user.
 *
 * Simulations and decisions run locally first (instant UI) and are then
 * persisted through the API when a Supabase admin session exists.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  decideAction,
  getAgentActions,
  getAgentActivity,
  saveBeds,
  simulateOutbreak,
  type BedSaveResult,
} from "@/lib/api";
import { assessAll, RISK_LABEL } from "@/lib/agents/risk";
import { buildPlan } from "@/lib/agents/coordinator";
import {
  adaptAmbulances,
  adaptDistricts,
  adaptHospitals,
  adaptPharmacies,
  forecastDayLabels,
  NEUTRAL_FORECAST_LABELS,
} from "@/lib/data/adapters";
import type {
  RawAmbulance,
  RawDistrict,
  RawHospital,
  RawPharmacy,
  RiskResult,
} from "@/lib/data/raw-types";
import seedDistrictsJson from "@/lib/data/seed/districts.json";
import seedHospitalsJson from "@/lib/data/seed/hospitals.json";
import seedPharmaciesJson from "@/lib/data/seed/pharmacies.json";
import seedAmbulancesJson from "@/lib/data/seed/ambulances.json";
import type {
  AgentAction,
  AgentActivity,
  Ambulance,
  District,
  Hospital,
  Pharmacy,
  SessionUser,
} from "@/lib/types";
import { createClient } from "@/lib/supabase/client";

export type { BedSaveResult };

const seed = {
  districts: seedDistrictsJson as RawDistrict[],
  hospitals: seedHospitalsJson as RawHospital[],
  pharmacies: seedPharmaciesJson as RawPharmacy[],
  ambulances: seedAmbulancesJson as RawAmbulance[],
};

interface AppState {
  /** Presentation data (adapted for the UI), kept in sync with the raw feed. */
  districts: District[];
  hospitals: Hospital[];
  pharmacies: Pharmacy[];
  ambulances: Ambulance[];
  /** Risk Prediction Agent output, keyed by district slug. */
  risk: Record<string, RiskResult>;
  /** Raw district rows as they currently stand (incl. unapproved simulation). */
  draft: RawDistrict[];
  events: AgentActivity[];
  plan: AgentAction[];
  simulate: (
    districtId: string,
    caseMultiplier: number,
    rainfallMm: number,
  ) => Promise<void>;
  decide: (
    actionId: string,
    status: "approved" | "overridden",
  ) => Promise<void>;
  resetData: () => void;
  user: SessionUser | null;
  /** False until the session has been rehydrated (avoids auth UI flicker). */
  authReady: boolean;
  signIn: (u: SessionUser) => void;
  signOut: () => void;
  updateHospital: (id: string, freeBeds: number, icuFree: number) => Promise<BedSaveResult>;
}

const SESSION_KEY = "denguenet-user";

const Ctx = createContext<AppState | null>(null);

const now = () =>
  new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function makeEvent(agent: AgentActivity["agent"], message: string): AgentActivity {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    time: now(),
    agent,
    message,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [districts, setDistricts] = useState<RawDistrict[]>(seed.districts);
  const [hospitals, setHospitals] = useState<RawHospital[]>(seed.hospitals);
  const [pharmacies, setPharmacies] = useState<RawPharmacy[]>(seed.pharmacies);
  const [events, setEvents] = useState<AgentActivity[]>([]);
  const [plan, setPlan] = useState<AgentAction[]>([]);
  const ambulances = seed.ambulances;

  // Draft = reports the agents assessed but the public map hasn't shown yet.
  const [draft, setDraft] = useState<RawDistrict[]>(seed.districts);

  const risk = useMemo(() => assessAll(districts), [districts]);

  // Forecast weekday labels: neutral during prerender/hydration (reading
  // `new Date()` in a client component's prerender is an unstable value),
  // real weekday names one microtask after mount.
  const [dayLabels, setDayLabels] = useState<string[]>(NEUTRAL_FORECAST_LABELS);
  useEffect(() => {
    let alive = true;
    queueMicrotask(() => {
      if (alive) setDayLabels(forecastDayLabels());
    });
    return () => {
      alive = false;
    };
  }, []);

  const uiDistricts = useMemo(
    () => adaptDistricts(districts, risk, dayLabels),
    [districts, risk, dayLabels],
  );
  const uiHospitals = useMemo(
    () => adaptHospitals(hospitals, districts),
    [hospitals, districts],
  );
  const uiPharmacies = useMemo(() => adaptPharmacies(pharmacies), [pharmacies]);
  const uiAmbulances = useMemo(() => adaptAmbulances(ambulances), [ambulances]);

  // Load the feed + pending plan once the store mounts.
  useEffect(() => {
    let alive = true;
    Promise.all([getAgentActivity(), getAgentActions()])
      .then(([activity, actions]) => {
        if (!alive) return;
        setEvents((prev) => (prev.length > 0 ? prev : activity));
        setPlan((prev) => (prev.length > 0 ? prev : actions));
      })
      .catch(() => {
        // Offline: the feeds stay empty until the next successful load.
      });
    return () => {
      alive = false;
    };
  }, []);

  /** Local simulation (instant), reconciled with the persisted plan after. */
  const simulate = useCallback(
    async (districtId: string, caseMultiplier: number, rainfallMm: number) => {
      const before = assessAll(districts)[districtId];
      const nextDraft = districts.map((d) =>
        d.id === districtId
          ? {
              ...d,
              casesPrev7d: d.cases7d,
              cases7d: Math.round(d.cases7d * caseMultiplier),
              rainfall7dMm: rainfallMm,
              freeBeds: Math.max(0, Math.round(d.freeBeds / caseMultiplier)),
            }
          : d,
      );
      const nextHospitals = hospitals.map((h) =>
        h.district === districtId
          ? {
              ...h,
              freeBeds: Math.floor(h.freeBeds / (caseMultiplier * 2.5)),
              icuFree: Math.floor(h.icuFree / caseMultiplier),
            }
          : h,
      );
      const nextPharmacies = pharmacies.map((p) =>
        p.district === districtId
          ? {
              ...p,
              stock: Object.fromEntries(
                Object.entries(p.stock).map(([m, q]) => [
                  m,
                  Math.floor(q / (caseMultiplier * 2)),
                ]),
              ) as RawPharmacy["stock"],
            }
          : p,
      );

      const nextRisk = assessAll(nextDraft);
      const d = nextDraft.find((x) => x.id === districtId);
      if (!d) return;
      const after = nextRisk[districtId];
      const localPlan = buildPlan(
        districtId,
        nextDraft,
        nextHospitals,
        nextPharmacies,
        nextRisk,
      );

      setDraft(nextDraft);
      setHospitals(nextHospitals);
      setPharmacies(nextPharmacies);

      const localEvents: AgentActivity[] = [
        makeEvent(
          "coordinator",
          `Built a plan with ${localPlan.length} action(s) for ${d.name}. Waiting for admin approval.`,
        ),
        ...localPlan
          .filter((a) => a.agent !== "Risk")
          .map((a) =>
            makeEvent(
              a.agent.toLowerCase() as AgentActivity["agent"],
              `Suggests: ${a.title}.`,
            ),
          ),
        makeEvent(
          "risk",
          `${d.name}: ${RISK_LABEL[before.level].toLowerCase()} → ${RISK_LABEL[after.level].toLowerCase()} (score ${before.score} → ${after.score}). ${after.reasons.join(", ")}.`,
        ),
      ];

      setPlan(
        localPlan.map((a) => ({
          id: a.id,
          agent: a.agent.toLowerCase() as AgentAction["agent"],
          title: a.title,
          why: a.reason,
          districtId: a.districtId ?? districtId,
          status: a.status,
        })),
      );
      setEvents((ev) => [...localEvents, ...ev]);

      // Persist (admins only) — the response carries the database action ids.
      try {
        const result = await simulateOutbreak(
          districtId,
          caseMultiplier,
          rainfallMm,
        );
        setPlan((prev) =>
          prev.length === localPlan.length &&
          prev.every((a, i) => a.title === localPlan[i].title)
            ? result.plan
            : prev,
        );
      } catch {
        // Backend unreachable — the local plan stays valid for this session.
      }
    },
    [districts, hospitals, pharmacies],
  );

  const decide = useCallback(
    async (actionId: string, status: "approved" | "overridden") => {
      const action = plan.find((x) => x.id === actionId);
      if (!action) return;

      setPlan((p) => p.map((x) => (x.id === actionId ? { ...x, status } : x)));

      // Approving the risk action publishes the simulated numbers.
      if (status === "approved" && action.agent === "risk" && action.districtId) {
        const updated = draft.find((d) => d.id === action.districtId);
        if (updated) setDistricts((ds) => ds.map((d) => (d.id === action.districtId ? updated : d)));
      }

      setEvents((ev) => [
        makeEvent(
          "coordinator",
          `Admin ${status === "approved" ? "approved" : "overrode"}: ${action.title}.`,
        ),
        ...ev,
      ]);

      try {
        await decideAction({
          actionId,
          status,
          title: action.title,
          agent: action.agent,
        });
      } catch {
        // Not signed in as admin / offline — decision stays local.
      }
    },
    [plan, draft],
  );

  const resetData = useCallback(() => {
    setDistricts(seed.districts);
    setDraft(seed.districts);
    setHospitals(seed.hospitals);
    setPharmacies(seed.pharmacies);
    setPlan([]);
    getAgentActivity()
      .then((a) => setEvents(a))
      .catch(() => setEvents([]));
  }, []);

  // ── Auth ──────────────────────────────────────────────────────────────────
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let alive = true;

    const apply = (u: SessionUser | null) => {
      if (!alive) return;
      if (u) {
        setUser(u);
        try {
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(u));
        } catch {
          // sessionStorage unavailable — in-memory only
        }
      }
      setAuthReady(true);
    };

    // 1) This tab's demo/local session wins. Reading is synchronous, but the
    //    state update is deferred to a microtask so nothing commits during
    //    the effect body itself.
    let saved: SessionUser | null = null;
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      saved = raw ? (JSON.parse(raw) as SessionUser) : null;
    } catch {
      saved = null;
    }
    if (saved) {
      queueMicrotask(() => apply(saved));
      return () => {
        alive = false;
      };
    }

    // 2) Otherwise ask the server for the Supabase cookie session.
    fetch("/api/portal")
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user: SessionUser | null }) => apply(data.user))
      .catch(() => apply(null));

    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback((u: SessionUser) => {
    setUser(u);
    setAuthReady(true);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(u));
    } catch {
      // sessionStorage unavailable — in-memory only
    }
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    try {
      void createClient().auth.signOut();
    } catch {
      // Supabase not configured — nothing to sign out of
    }
  }, []);

  // ── Staff bed updates ─────────────────────────────────────────────────────
  const updateHospital = useCallback(
    async (id: string, freeBeds: number, icuFree: number): Promise<BedSaveResult> => {
      const h = hospitals.find((x) => x.id === id);
      if (!h) return "offline";

      // Optimistic: show the new numbers straight away.
      setHospitals((hs) =>
        hs.map((x) => (x.id === id ? { ...x, freeBeds, icuFree } : x)),
      );

      const result = await saveBeds(id, freeBeds, icuFree);
      setEvents((ev) => [
        makeEvent(
          "hospital",
          `${h.name} updated: ${freeBeds} dengue beds and ${icuFree} ICU beds free` +
            (result === "saved" ? " (saved to the database)." : "."),
        ),
        ...ev,
      ]);
      return result;
    },
    [hospitals],
  );

  const value: AppState = {
    districts: uiDistricts,
    hospitals: uiHospitals,
    pharmacies: uiPharmacies,
    ambulances: uiAmbulances,
    risk,
    draft,
    events,
    plan,
    simulate,
    decide,
    resetData,
    user,
    authReady,
    signIn,
    signOut,
    updateHospital,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}
