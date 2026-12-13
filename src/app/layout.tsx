import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

export const metadataBase = new URL("https://notes.milo.web.id");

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
    default: "Milo's Notes",
    template: "%s — Milo's Notes",
  },
  description: "Things I build, break, and learn.",
  openGraph: {
    type: "website",
    siteName: "Milo's Notes",
  },
  icons: [
    { rel: "icon", type: "image/svg+xml", url: "/favicon.svg" },
    { rel: "apple-touch-icon", sizes: "180x180", url: "/apple-icon.png" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="mx-auto flex w-full max-w-3xl items-center gap-3 px-5 pt-8 pb-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            Milo&apos;s Notes
          </Link>
          <a
            href="https://milo.web.id"
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs text-[#9a9a9a] transition-colors hover:text-[#2c2c2c]"
          >
            milo.web.id
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
              <path d="M7 17 17 7" />
              <path d="M8 7h9v9" />
            </svg>
          </a>
        </header>
        {/* no flex-1: a short page should end where its content ends, not
            stretch the footer to the bottom of the viewport */}
        <main className="mx-auto w-full max-w-3xl px-5 pb-8">{children}</main>
        <footer className="mx-auto w-full max-w-3xl border-t border-[#dcdcdc] px-5 pt-5 pb-10 text-xs text-[#6b6b6b]">
          © 2025-2026 Faris Kahlil Haidar
        </footer>
      </body>
    </html>
  );
}
