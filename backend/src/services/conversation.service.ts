import { Types } from "mongoose";
import {
  Conversation,
  type ConversationDocument,
} from "../models/conversation.model.js";
import { deletePlansByConversationId } from "./plan.service.js";

export async function listConversations() {
  return Conversation.find()
    .sort({ updatedAt: -1 })
    .select("title createdAt updatedAt")
    .lean();
}

export async function getConversationById(id: string) {
  if (!Types.ObjectId.isValid(id)) return null;
  return Conversation.findById(id).lean();
}

export async function createConversation(title?: string) {
  return Conversation.create({
    title: title || "New conversation",
    messages: [],
  });
}

export async function appendMessages(
  conversationId: string,
  messages: Array<{ role: "user" | "assistant"; content: string }>,
): Promise<ConversationDocument | null> {
  if (!Types.ObjectId.isValid(conversationId)) return null;

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) return null;

  for (const message of messages) {
    conversation.messages.push({
      role: message.role,
      content: message.content,
      createdAt: new Date(),
    });
  }

  if (conversation.messages.length === messages.length && messages[0]?.role === "user") {
    conversation.title = messages[0].content.slice(0, 80) || conversation.title;
  }

  await conversation.save();
  return conversation;
}

export async function getConversationHistory(
  conversationId: string,
): Promise<Array<{ role: "user" | "assistant"; content: string }>> {
  const conversation = await getConversationById(conversationId);
  if (!conversation) return [];

  return conversation.messages.map((message) => ({
    role: message.role as "user" | "assistant",
    content: message.content,
  }));
}

export async function deleteConversationAndPlans(conversationId: string) {
  if (!Types.ObjectId.isValid(conversationId)) return null;

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) return null;

  const plansDeleted = await deletePlansByConversationId(conversationId);
  await conversation.deleteOne();

  return { conversationId, plansDeleted };
}
