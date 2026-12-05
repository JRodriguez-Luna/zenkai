import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Zenkai — Team Builder for Dragon Ball Legends",
    template: "%s · Zenkai",
  },
  description: "See which buffs actually reach your team.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg font-sans text-fg">
        <SiteHeader />
        {children}
        <footer className="p-6 text-center text-xs text-fg-muted">
          Fan project, not affiliated with Bandai Namco. Character data from
          legends.dbz.space.
        </footer>
      </body>
    </html>
  );
}
