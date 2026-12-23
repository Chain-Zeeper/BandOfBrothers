import "./globals.css";
import "./motion.css";
import { Barlow_Condensed, Manrope } from "next/font/google";
import { Header, Footer } from "@/components/Chrome";
import BikeLoader from "@/components/BikeLoader";
import RevealObserver from "@/components/RevealObserver";
import PointerEffects from "@/components/PointerEffects";
import type { Metadata } from "next";

const display = Barlow_Condensed({ subsets: ["latin"], weight: "700", variable: "--f-display" });
const body = Manrope({ subsets: ["latin"], variable: "--f-body" });
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000"),
  ),
  title: {
    default: "Band of Brothers MC Bhutan | Motorcycle Club",
    template: "%s | Band of Brothers MC Bhutan",
  },
  description:
    "Band of Brothers Motorcycle Club Bhutan brings riders together for brotherhood, safe rides, community service and adventure across Bhutan. Discover our story, events and membership.",
  applicationName: "Band of Brothers MC Bhutan",
  openGraph: {
    type: "website",
    siteName: "Band of Brothers MC Bhutan",
    title: "Band of Brothers MC Bhutan | Motorcycle Club",
    description:
      "Ride together, bond forever. Discover Band of Brothers Motorcycle Club Bhutan, our rides, community work and upcoming Bhutan Riders Meet.",
    images: [{ url: "/band-of-brothers-club-photo.jpeg", alt: "Band of Brothers MC Bhutan riders" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Band of Brothers MC Bhutan | Motorcycle Club",
    description:
      "Ride together, bond forever. Discover our rides, community work and upcoming Bhutan Riders Meet.",
    images: ["/band-of-brothers-club-photo.jpeg"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="font-sans"><BikeLoader /><RevealObserver /><PointerEffects /><Header />{children}<Footer /></body>
    </html>
  );
}
