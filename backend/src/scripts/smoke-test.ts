import { calculatePlanProgress } from "../models/plan.model.js";

const progress = calculatePlanProgress([
  {
    title: "Week 1",
    objectives: ["Learn basics"],
    days: [
      {
        title: "Day 1",
        tasks: [
          { title: "Task 1", completed: true },
          { title: "Task 2", completed: false },
        ],
      },
    ],
  },
] as never);

if (progress !== 50) {
  throw new Error(`Expected 50% progress, got ${progress}%`);
}

console.log("Smoke test passed: plan progress calculation works");
