export const STARTER_PROMPTS = [
  "Create a Docker learning plan for 4 weeks",
  "Help me prep for system design interviews",
  "Build a portfolio project roadmap in 6 weeks",
  "Plan my transition into backend engineering",
  "Design a React Native learning path",
  "Create a career growth plan for a senior dev",
  "Help me learn Kubernetes from scratch",
  "Roadmap to contribute to open source",
  "Plan a full-stack SaaS MVP in 8 weeks",
  "Guide me through AWS certification prep",
];

export function pickRandomPrompts(count = 3): string[] {
  const shuffled = [...STARTER_PROMPTS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
