import { Schema, model, type InferSchemaType, Types } from "mongoose";

const taskSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String },
  resources: { type: [String], default: [] },
  estimatedTime: { type: String },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date },
});

const daySchema = new Schema(
  {
    title: { type: String, required: true },
    tasks: { type: [taskSchema], default: [] },
  },
  { _id: false },
);

const phaseSchema = new Schema(
  {
    title: { type: String, required: true },
    objectives: { type: [String], default: [] },
    days: { type: [daySchema], default: [] },
  },
  { _id: false },
);

const planSchema = new Schema(
  {
    title: { type: String, required: true },
    goal: { type: String, required: true },
    estimatedDuration: { type: String, required: true },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    status: {
      type: String,
      enum: ["draft", "active", "completed"],
      default: "active",
    },
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation" },
    phases: { type: [phaseSchema], default: [] },
  },
  { timestamps: true },
);

export type PlanDocument = InferSchemaType<typeof planSchema> & {
  _id: Types.ObjectId;
};

export const Plan = model("Plan", planSchema);

export function calculatePlanProgress(
  phases: PlanDocument["phases"],
): number {
  let total = 0;
  let completed = 0;

  for (const phase of phases) {
    for (const day of phase.days) {
      for (const task of day.tasks) {
        total += 1;
        if (task.completed) completed += 1;
      }
    }
  }

  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
}
