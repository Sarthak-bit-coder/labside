import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { DisplayControls } from "@/components/ui/DisplayControls";
import "./globals.css";

// Downloaded once at build time and served from our own site, so visitors never contact Google.
const font = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "LabSide", template: "%s | LabSide" },
  description: "Turns a lab handout into a one-step-at-a-time bench guide, and listens for color changes with your camera.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.className}>
      <body>
        <a className="skip" href="#main">Skip to main content</a>
        <header className="siteHeader">
          <div className="wrap siteHeaderRow">
            <Link href="/" className="brand">LabSide</Link>
            <nav aria-label="Main">
              <Link href="/lab">Start a lab</Link>
              <Link href="/watch-test">Try Color Watch</Link>
            </nav>
            <DisplayControls />
          </div>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}
