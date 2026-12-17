"use client";

/**
 * Agent activity feed — the AI agents' running commentary. Reads the shared
 * store, so every entry a simulation, decision or bed update logs appears
 * here instantly. Mounted on the risk map, admin console and staff portal.
 */

import { useApp } from "@/lib/store";
import type { AgentKind } from "@/lib/types";

export const AGENT_LABEL: Record<AgentKind, string> = {
  risk: "Risk agent",
  hospital: "Hospital agent",
  supply: "Supply agent",
  coordinator: "Coordinator agent",
};

/** Accent colour per agent (risk + brand tokens from globals.css). */
export const AGENT_COLOR: Record<AgentKind, string> = {
  risk: "#c1272d",
  hospital: "#0f5132",
  supply: "#7c3aed",
  coordinator: "#0f5132",
};

export default function AgentFeed({ limit = 6 }: { limit?: number }) {
  const { events } = useApp();

  if (events.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        The agents are quiet right now — run a simulation to see them work.
      </p>
    );
  }

  return (
    <ol className="flex flex-col gap-2.5" aria-live="polite">
      {events.slice(0, limit).map((e) => (
        <li
          key={e.id}
          className="grid grid-cols-[3.2rem_1fr] gap-2 text-[13.5px] leading-snug"
        >
          <span className="tabular-nums pt-px text-xs text-muted-foreground">
            {e.time}
          </span>
          <span className="text-muted-foreground">
            <span
              className="font-semibold"
              style={{ color: AGENT_COLOR[e.agent] }}
            >
              {AGENT_LABEL[e.agent]}
            </span>{" "}
            {e.message}
          </span>
        </li>
      ))}
    </ol>
  );
}
