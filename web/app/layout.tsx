import "./globals.css";
import { Barlow_Condensed, Manrope } from "next/font/google";
import { Header, Footer } from "@/components/Chrome";
import BikeLoader from "@/components/BikeLoader";
import RevealObserver from "@/components/RevealObserver";

const display = Barlow_Condensed({ subsets: ["latin"], weight: "700", variable: "--f-display" });
const body = Manrope({ subsets: ["latin"], variable: "--f-body" });
export const metadata = { title: "Band of Brothers MC Bhutan" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="font-sans"><BikeLoader /><RevealObserver /><Header />{children}<Footer /></body>
    </html>
  );
}
