import type { Metadata, Viewport } from "next";
import { Gabarito, Nunito_Sans } from "next/font/google";
import "./globals.css";

const gabarito = Gabarito({
  subsets: ["latin"],
  variable: "--font-gabarito",
  display: "swap",
});

const nunito = Nunito_Sans({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Dash! — speed blind dating with a voice wingwoman",
    template: "%s · Dash!",
  },
  description:
    "Mira, your voice wingwoman, calls you in the browser, asks a few easy questions, and introduces you live to someone who fits. Less swiping. More butterflies.",
  applicationName: "Dash!",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6b6cf",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${gabarito.variable} ${nunito.variable}`}>
      <body>{children}</body>
    </html>
  );
}
