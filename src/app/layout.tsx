import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { ToastProvider } from "@/components/ui/Toast";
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
  title: "Spec Sparring Partner",
  description:
    "AI personas spar against your product spec before you commit engineering time. Kill bad ideas early."
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
        <header className="border-b border-white/10 bg-black/20">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <Link href="/" className="group flex items-baseline gap-3">
              <span className="font-mono text-sm font-bold uppercase tracking-[0.2em] text-amber-400">
                Spec Sparring Partner
              </span>
              <span className="hidden text-xs text-white/40 sm:inline">
                kill bad specs in the ring
              </span>
            </Link>
            <Link
              href="/specs/new"
              className="rounded-md bg-amber-500 px-3 py-1.5 text-sm font-semibold text-black transition hover:bg-amber-400"
            >
              New spec
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">{children}</main>
        <footer className="border-t border-white/10 py-6 text-center text-xs text-white/30">
          Build or Don&apos;t Build — killing a bad idea early counts as a win.
        </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
