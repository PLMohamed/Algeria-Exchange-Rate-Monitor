import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { SiteHeader } from "@/components/site-header";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "DZD Monitor — Algerian dinar exchange rates",
    template: "%s — DZD Monitor",
  },
  description:
    "Daily Bank of Algeria exchange rates of the Algerian dinar against major currencies, with history and charts.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground sm:px-6">
            <p>
              Data: Bank of Algeria (Banque d&apos;Algérie) daily quotation.
              Not affiliated with the Bank of Algeria.
            </p>
            <p>Rates are informational and must not be used as financial advice.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
