import {
  ConditionalEdgeRouter,
  END,
  START,
  StateGraph,
} from "@langchain/langgraph";
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import {
  needsPlanGeneration,
  needsWebResearch,
} from "./schemas.js";
import {
  clarificationNode,
  contextNode,
  intentNode,
  persistMemoryNode,
  planGeneratorNode,
  researchNode,
  responseNode,
} from "./nodes/index.js";
import { PlannerState, type PlannerStateType } from "./state.js";
import {
  appendMessages,
  createConversation,
  getConversationHistory,
} from "../services/conversation.service.js";

const routeAfterClarification: ConditionalEdgeRouter<
  typeof PlannerState
> = (state) => {
  if (state.clarificationNeeded) {
    return "composeResponse";
  }
  if (needsWebResearch(state.intent)) {
    return "webResearch";
  }
  if (needsPlanGeneration(state.intent)) {
    return "generatePlan";
  }
  return "composeResponse";
};

const routeAfterResponse: ConditionalEdgeRouter<typeof PlannerState> = (
  state,
) => {
  if (state.clarificationNeeded) {
    return END;
  }
  return "persistMemory";
};

export const plannerGraph = new StateGraph(PlannerState)
  .addNode("classifyIntent", intentNode)
  .addNode("gatherContext", contextNode)
  .addNode("checkClarification", clarificationNode)
  .addNode("webResearch", researchNode)
  .addNode("generatePlan", planGeneratorNode)
  .addNode("composeResponse", responseNode)
  .addNode("persistMemory", persistMemoryNode)
  .addEdge(START, "classifyIntent")
  .addEdge("classifyIntent", "gatherContext")
  .addEdge("gatherContext", "checkClarification")
  .addConditionalEdges("checkClarification", routeAfterClarification, [
    "composeResponse",
    "webResearch",
    "generatePlan",
  ])
  .addEdge("webResearch", "generatePlan")
  .addEdge("generatePlan", "composeResponse")
  .addConditionalEdges("composeResponse", routeAfterResponse, [
    "persistMemory",
    END,
  ])
  .addEdge("persistMemory", END)
  .compile();

export async function runPlanner(input: {
  message: string;
  conversationId?: string;
  planId?: string;
  onStatus?: (message: string, step?: string) => void;
}) {
  let conversationId = input.conversationId;
  let historyMessages: Array<HumanMessage | AIMessage> = [];

  if (conversationId) {
    const history = await getConversationHistory(conversationId);
    historyMessages = history.map((entry) =>
      entry.role === "user"
        ? new HumanMessage(entry.content)
        : new AIMessage(entry.content),
    );
  } else {
    const conversation = await createConversation(
      input.message.slice(0, 80),
    );
    conversationId = conversation._id.toString();
  }

  const graphInput = {
    messages: [...historyMessages, new HumanMessage(input.message)],
    userMessage: input.message,
    conversationId,
    planId: input.planId,
  };

  let result: PlannerStateType | null = null;

  const stream = await plannerGraph.stream(graphInput, {
    streamMode: ["custom", "values"],
  });

  for await (const chunk of stream) {
    if (!Array.isArray(chunk) || chunk.length !== 2) continue;

    const [mode, payload] = chunk as [string, unknown];

    if (mode === "custom" && payload && typeof payload === "object") {
      const status = payload as { message?: string; step?: string };
      if (status.message) {
        input.onStatus?.(status.message, status.step);
      }
    }

    if (mode === "values" && payload && typeof payload === "object") {
      result = payload as PlannerStateType;
    }
  }

  if (!result) {
    throw new Error("Planner graph did not return a result");
  }

  await appendMessages(conversationId, [
    { role: "user", content: input.message },
    { role: "assistant", content: result.finalResponse },
  ]);

  return {
    ...result,
    conversationId,
  };
}
