"use client";

import { AiChatInline, AiChatPopup, ConnectButton } from "@tensorpass/aiconnect-react";
import { buildSystemPrompt } from "@/assistant/system-prompt";
import { TOOL_LABELS } from "@/assistant/tool-labels";

const SUGGESTIONS = [
  "Why was I charged last time?",
  "What would I pay today if I move to Team?",
  "When does my subscription renew?",
  "Am I close to my storage limit?",
];

interface AssistantProps {
  variant: "inline" | "popup";
  customerId: string;
  customerName: string;
}

export function Assistant({ variant, customerId, customerName }: AssistantProps) {
  const Chat = variant === "inline" ? AiChatInline : AiChatPopup;

  // The chat reads its instructions only when it mounts, so each customer gets a chat of their own.
  // It offers to connect an AI account only once the free answers run out, so the footer always does.
  return (
    <Chat
      key={customerId}
      system={buildSystemPrompt({ id: customerId, name: customerName })}
      mcp="/api/mcp"
      title="Billing assistant"
      intro={`Ask about ${customerName}'s plan, invoices or usage`}
      placeholder="Ask a billing question"
      suggestions={SUGGESTIONS}
      toolLabels={TOOL_LABELS}
      footer={<ConnectButton />}
    />
  );
}
