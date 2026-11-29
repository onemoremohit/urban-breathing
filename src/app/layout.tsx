import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";

export const metadata: Metadata = {
  title: "UrbanBreathing — AI-Powered Urban Air Quality & Household Protection Assistant",
  description:
    "Understand Your Air. Protect Your Family. Change Your Everyday. Personalized air-quality planning for Indian households.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
