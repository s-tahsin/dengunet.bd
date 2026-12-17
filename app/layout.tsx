import type { Metadata } from "next";
import { Inter, Hind_Siliguri } from "next/font/google";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { AppProvider } from "@/lib/store";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Hind Siliguri covers Latin + Bengali so the UI can go Bangla-ready
// without swapping fonts later (non-functional requirement: Bangla-ready font).
const hindSiliguri = Hind_Siliguri({
  variable: "--font-bangla",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "DengueNet BD — Dengue risk & emergency support for Bangladesh",
    template: "%s · DengueNet BD",
  },
  description:
    "A map-based dengue risk and emergency support system for Bangladesh: district risk levels, hospital beds, ambulances, medicine stock and AI agents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
