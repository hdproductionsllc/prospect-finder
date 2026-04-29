import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HDP Prospect Finder",
  description: "Internal tool for Henry David Photography",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          <header className="border-b border-rule">
            <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
              <a href="/" className="font-display text-xl">
                HDP <span className="text-muted">Prospect Finder</span>
              </a>
              <nav className="flex gap-6 label">
                <a href="/analyze" className="hover:text-ink">Analyze URL</a>
                <a href="/discover" className="hover:text-ink">Find prospects</a>
              </nav>
            </div>
          </header>
          <main className="max-w-5xl mx-auto px-6 py-10">{children}</main>
        </div>
      </body>
    </html>
  );
}
