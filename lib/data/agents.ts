/**
 * Sample agent outputs for the admin screen: the Coordinator's pending plan
 * (approve / override) and the activity feed, plus the supply-agent shortage
 * cards used on /medicine.
 */

import type { AgentAction, AgentActivity, Shortage } from "../types";

export const agentActions: AgentAction[] = [
  {
    id: "act-1",
    agent: "risk",
    title: "Set Sylhet to very high risk on the public map",
    why: "606 cases in the last 7 days, cases up 200% on last week, heavy rain (160 mm this week)",
    districtId: "syl",
    status: "pending",
  },
  {
    id: "act-2",
    agent: "hospital",
    title:
      "Send new non-critical patients from Sylhet MAG Osmani Medical College Hospital to Maulvibazar District Sadar Hospital",
    why: "1 hospital(s) in Sylhet are over 92% full; Maulvibazar District Sadar Hospital has 59 free beds, 45 km away",
    districtId: "syl",
    status: "pending",
  },
  {
    id: "act-3",
    agent: "supply",
    title: "Move 296 units of ORS from Meherpur to Sylhet",
    why: "1 of 1 pharmacies in Sylhet are low or out",
    districtId: "syl",
    status: "pending",
  },
  {
    id: "act-4",
    agent: "supply",
    title: "Move 290 units of Paracetamol from Sherpur to Sylhet",
    why: "1 of 1 pharmacies in Sylhet are low or out",
    districtId: "syl",
    status: "pending",
  },
];

export const agentActivity: AgentActivity[] = [
  {
    id: "log-1",
    time: "19:01",
    agent: "coordinator",
    message: "Built a plan with 4 action(s) for Sylhet. Waiting for admin approval.",
  },
  {
    id: "log-2",
    time: "19:01",
    agent: "hospital",
    message:
      "Suggests: Send new non-critical patients from Sylhet MAG Osmani Medical College Hospital to Maulvibazar District Sadar Hospital.",
  },
  {
    id: "log-3",
    time: "19:01",
    agent: "supply",
    message: "Suggests: Move 296 units of ORS from Meherpur to Sylhet.",
  },
  {
    id: "log-4",
    time: "19:01",
    agent: "supply",
    message: "Suggests: Move 290 units of Paracetamol from Sherpur to Sylhet.",
  },
  {
    id: "log-5",
    time: "19:01",
    agent: "risk",
    message:
      "Sylhet: moderate → very high (score 38 → 80). 606 cases in the last 7 days, cases up 200% on last week, heavy rain (160 mm this week).",
  },
  {
    id: "log-6",
    time: "09:40",
    agent: "supply",
    message:
      "ORS low in 2 of 3 pharmacies in Chattogram. Suggested 296 units from Meherpur.",
  },
  {
    id: "log-7",
    time: "09:32",
    agent: "hospital",
    message:
      "Dhaka Medical College Hospital has no free dengue beds. New patients are pointed to Mugda Medical College Hospital.",
  },
  {
    id: "log-8",
    time: "09:30",
    agent: "risk",
    message:
      "Dhaka stays very high: 1,284 cases in the last 7 days, cases up 45% on last week, heavy rain (158 mm this week), only 8% of dengue beds free.",
  },
];

export const shortages: Shortage[] = [
  {
    id: "sh-1",
    title: "ORS in Chattogram",
    detail:
      "2 of 3 pharmacies low or out. Suggest sending 296 units from Meherpur.",
  },
  {
    id: "sh-2",
    title: "IV saline in Dhaka",
    detail:
      "3 of 6 pharmacies low or out. Suggest sending 282 units from Sylhet.",
  },
  {
    id: "sh-3",
    title: "ORS in Dhaka",
    detail:
      "5 of 6 pharmacies low or out. Suggest sending 296 units from Meherpur.",
  },
  {
    id: "sh-4",
    title: "Paracetamol in Dhaka",
    detail:
      "4 of 6 pharmacies low or out. Suggest sending 290 units from Sherpur.",
  },
  {
    id: "sh-5",
    title: "NS1 test kit in Dhaka",
    detail:
      "6 of 6 pharmacies low or out. Suggest sending 294 units from Satkhira.",
  },
  {
    id: "sh-6",
    title: "IV saline in Gazipur",
    detail:
      "2 of 2 pharmacies low or out. Suggest sending 282 units from Sylhet.",
  },
];
