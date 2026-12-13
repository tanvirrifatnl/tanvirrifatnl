import React from "react";
import "@/styles/reset.css";
import "@/styles/theme.css";
import "@/styles/globals.css";
import "@/styles/lenis.css";
import { Inter, Playfair_Display } from "next/font/google";
import AuthProvider from "@/components/frontend/providers/AuthProvider";
import GoogleOneTap from "@/components/frontend/providers/GoogleOneTap";
import { getGoogleClientId } from "@/lib/google-client-id";
// import SmoothScrollProvider from "@/components/frontend/providers/SmoothScrollProvider";
import ReferralClaimer from "@/components/frontend/providers/ReferralClaimer";
import Header from "@/components/frontend/layout/Header";
import Footer from "@/components/frontend/layout/Footer";
import BIFBanner from "@/components/frontend/section/Profile/BIFBanner";
import { getPersonalInfo } from "@/lib/fetch-personal-info";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400", "500", "600", "700"],
});

export const runtime = "nodejs";
export const revalidate = 3600;

export const metadata = {
  title: {
    default: "Tanvir Rifat Realtor",
    template: "%s | Tanvir Rifat Realtor",
  },
  description:
    "St. John's real estate — homes, condos, and commercial properties across Newfoundland. Expert guidance for buying, selling, and halal financing.",
  applicationName: "Tanvir Rifat Realtor",
  icons: {
    icon: { url: "/favicon.svg", type: "image/svg+xml" },
    apple: "/logo.png",
  },
  openGraph: {
    type: "website",
    siteName: "Tanvir Rifat Realtor",
    locale: "en_CA",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props;
  const personalInfo = await getPersonalInfo();
  const googleClientId = getGoogleClientId();

  return (
    <html lang="en" data-theme="light">
      <body className={`${inter.variable} ${playfair.variable}`}>
        <AuthProvider>
          <GoogleOneTap clientId={googleClientId} />
          <ReferralClaimer />
          {/* <SmoothScrollProvider> */}
          <Header
            email={personalInfo?.email}
            serviceArea={personalInfo?.serviceArea}
          />
          <main>{children}</main>
          <Footer personalInfo={personalInfo} />
          {/* </SmoothScrollProvider> */}
          <BIFBanner />
        </AuthProvider>
      </body>
    </html>
  );
}
