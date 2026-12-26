"use client";

import type { ApprovalSetting, ToolCall } from "@tensorpass/aiconnect";
import {
  AiChatInline,
  AiChatPopup,
  ConnectButton,
  type ChatTurn,
} from "@tensorpass/aiconnect-react";
import { buildSystemPrompt } from "@/assistant/system-prompt";
import { TOOL_LABELS } from "@/assistant/tool-labels";
import { PlanChangeSummary } from "./plan-change-summary";
import { RefreshPage } from "./refresh-page";
import { tools } from "./tools";

const SUGGESTIONS = [
  "Why was I charged last time?",
  "What would I pay today if I move to Team?",
  "Switch me to yearly billing",
  "Am I close to my storage limit?",
];

/** A rule asks again for every change, so the visitor cannot approve all of them at once. */
const APPROVAL: ApprovalSetting = {
  mode: "ask",
  rules: [{ tool: "change_plan", effect: "ask" }],
};

function renderApprovalDetails(call: ToolCall) {
  return call.name === "change_plan" ? <PlanChangeSummary args={call.arguments} /> : undefined;
}

function renderToolResults(turn: ChatTurn) {
  const finished = turn.tools.find(({ call, result }) => call.name === "change_plan" && result);
  return finished ? <RefreshPage key={finished.call.id} /> : null;
}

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
      tools={tools}
      title="Billing assistant"
      intro={`Ask about ${customerName}'s plan, invoices or usage`}
      placeholder="Ask a billing question"
      suggestions={SUGGESTIONS}
      toolLabels={TOOL_LABELS}
      approval={APPROVAL}
      approvalDetails={renderApprovalDetails}
      renderToolResults={renderToolResults}
      footer={<ConnectButton />}
    />
  );
}
