import { Schema, model, type InferSchemaType } from "mongoose";

export const MEMORY_TYPES = [
  "preference",
  "skill",
  "goal",
  "general",
] as const;

export type MemoryType = (typeof MEMORY_TYPES)[number];

const memoryItemSchema = new Schema(
  {
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const memoryProfileSchema = new Schema(
  {
    preferences: { type: [memoryItemSchema], default: [] },
    skills: { type: [memoryItemSchema], default: [] },
    goals: { type: [memoryItemSchema], default: [] },
    general: { type: [memoryItemSchema], default: [] },
  },
  { timestamps: true },
);

export type MemoryProfileDocument = InferSchemaType<typeof memoryProfileSchema>;

export const MemoryProfile = model("MemoryProfile", memoryProfileSchema);
