"use client";

import { AiConnect } from "@tensorpass/aiconnect";
import { AiConnectProvider } from "@tensorpass/aiconnect-react";
import { useState, type ReactNode } from "react";
import "@tensorpass/aiconnect-react/styles.css";
import "./assistant-theme.css";

function createClient() {
  return new AiConnect({
    siteKey: process.env.NEXT_PUBLIC_AICONNECT_SITE_KEY,
    signInCallback: "/aiconnect/callback",
    // Free models that support tools, so visitors can try the demo without OpenRouter credit.
    openRouterModel: "openrouter/free",
  });
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createClient);
  return (
    <AiConnectProvider client={client} locale="en">
      {children}
    </AiConnectProvider>
  );
}
