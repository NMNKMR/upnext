import { Schema, model, type InferSchemaType, Types } from "mongoose";

const messageSchema = new Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const conversationSchema = new Schema(
  {
    title: { type: String, required: true, default: "New conversation" },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true },
);

export type ConversationDocument = InferSchemaType<typeof conversationSchema> & {
  _id: Types.ObjectId;
};

export const Conversation = model("Conversation", conversationSchema);
