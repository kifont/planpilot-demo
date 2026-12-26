import type { Metadata } from "next";
import { SignInReturn } from "./sign-in-return";

export const metadata: Metadata = {
  title: "Signing in",
  robots: { index: false, follow: false },
};

/** Where the AI account sign-in window returns to. It hands the result to the chat and closes. */
export default function SignInCallbackPage() {
  return <SignInReturn />;
}
