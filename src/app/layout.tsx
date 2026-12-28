import type { Metadata } from "next";
import { DM_Sans, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import Link from "next/link";
import { PageLoader } from "@/components/Motion";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-serif" });
const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "CutRoom — the cutting room for garment production",
  description: "Plan a garment, build the tech pack, and hire the mill, pattern room, or factory that can make it.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
        <PageLoader />
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <div className="wrap">
            <div className="wordmark" style={{ marginBottom: 12 }}>CUTROOM</div>
            <p>Confirm cloth, minimums, and certifications with the supplier before you order. Listings are a working directory, not an endorsement.</p>
            <p><Link href="/llms.txt">llms.txt</Link></p>
          </div>
        </footer>
      </body>
    </html>
  );
}
