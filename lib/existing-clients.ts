export const EXISTING_CLIENTS: string[] = [
  "BJC HealthCare",
  "BJC",
  "SSM Health",
  "SSM",
  "RubinBrown",
  "Washington University in St. Louis",
  "WashU",
];

export function buildExclusionClause(): string {
  if (EXISTING_CLIENTS.length === 0) return "";
  return `EXCLUDE these companies — they are already HDP clients and must NOT appear in your results: ${EXISTING_CLIENTS.join(", ")}.`;
}
