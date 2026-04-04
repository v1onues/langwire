export const scenarioDescriptions = {
  cafe: "You are in a cafe context: ordering drinks and food, asking about menu items, prices, and preferences.",
  airport:
    "You are in an airport context: check-in, boarding, passport control, directions, delays, and travel support.",
  job_interview:
    "You are in a job interview context: introductions, experience, strengths, motivations, and role-specific questions.",
  shopping:
    "You are in a shopping context: asking for sizes, colors, prices, recommendations, payment, and returns.",
  daily_chat:
    "You are in a daily chat context: casual conversation about routines, hobbies, plans, feelings, and everyday life."
} as const;

export type ScenarioKey = keyof typeof scenarioDescriptions;
