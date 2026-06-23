export const queryKeys = {
  conversations: ["conversations"] as const,
  plans: ["plans"] as const,
  history: ["history"] as const,
  conversation: (id: string) => ["conversation", id] as const,
};
