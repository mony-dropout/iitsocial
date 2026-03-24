import { AppShellProvider } from "@/components/providers";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/footer";
import { getCurrentViewer, getNextUsername } from "@/lib/auth/session";
import { getUnreadNotificationCount } from "@/lib/queries";
import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

const sans = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "IITSocial",
  description: "A polished college social site for IIT Delhi.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const viewer = await getCurrentViewer();
  const unreadCount = viewer ? await getUnreadNotificationCount(viewer.id) : 0;
  const nextUsername = viewer ? null : await getNextUsername();

  return (
    <html lang="en" className={`${sans.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full">
        <AppShellProvider
          key={`${viewer?.id ?? "guest"}:${unreadCount}:${nextUsername ?? "none"}`}
          initialUser={viewer}
          initialUnreadCount={unreadCount}
          initialNextUsername={nextUsername}
        >
          <div className="flex min-h-full flex-col">
            <SiteHeader />
            <main className="flex flex-1 flex-col">{children}</main>
            <Footer />
          </div>
        </AppShellProvider>
      </body>
    </html>
  );
}
