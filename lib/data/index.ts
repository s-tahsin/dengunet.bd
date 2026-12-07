/**
 * Barrel for mock data. `lib/api.ts` imports from here, so when a data file
 * grows or splits, export it from this single place.
 */

export { districts, riskCounts } from "./districts";
export { hospitals } from "./hospitals";
export { pharmacies } from "./pharmacies";
export { ambulances, ambulanceDistricts } from "./ambulances";
export { agentActions, agentActivity, shortages } from "./agents";
