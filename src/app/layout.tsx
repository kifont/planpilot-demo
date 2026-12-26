import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AssistantProvider } from "@/components/assistant/assistant-provider";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "PlanPilot", template: "%s | PlanPilot" },
  description: "The customer portal of Northwind Notes: plans, invoices and usage in one place.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
          <AssistantProvider>{children}</AssistantProvider>
        </main>
        <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">
          Demo project. Northwind Notes is fictional and no real payments are made.
        </footer>
      </body>
    </html>
  );
}
