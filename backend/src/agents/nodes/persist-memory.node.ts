import { GraphNode } from "@langchain/langgraph";
import { extractAndSaveMemories } from "../../services/memory-extraction.service.js";
import { getAllMemoriesContext } from "../../services/memory.service.js";
import { PlannerState, type PlannerStateType } from "../state.js";

export const persistMemoryNode: GraphNode<typeof PlannerState> = async (
  state,
) => {
  const existingMemoryContext = await getAllMemoriesContext();

  void extractAndSaveMemories({
    userMessage: state.userMessage,
    assistantResponse: state.finalResponse,
    existingMemoryContext,
  }).catch((error) => {
    console.error("Memory persistence failed:", error);
  });

  return {} satisfies Partial<PlannerStateType>;
};
