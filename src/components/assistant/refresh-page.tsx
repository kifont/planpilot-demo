"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Reloads the page's server data once, so the account shows a change the chat just made. */
export function RefreshPage() {
  const router = useRouter();
  useEffect(() => router.refresh(), [router]);
  return null;
}
