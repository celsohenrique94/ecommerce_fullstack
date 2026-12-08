import { ClerkProvider } from "@clerk/nextjs";
import { config } from "@fortawesome/fontawesome-svg-core";
import type { Metadata } from "next";
import { Fredoka, Plus_Jakarta_Sans } from "next/font/google";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

import "@fortawesome/fontawesome-svg-core/styles.css";
import "./globals.css";

config.autoAddCss = false;

const fonteCorpo = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-corpo-google",
});

const fonteTitulos = Fredoka({
  subsets: ["latin"],
  variable: "--font-titulos-google",
});

function obterMetadataBase(): URL | undefined {
  const candidatos = [
    process.env.NEXT_PUBLIC_URL?.trim(),
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : undefined,
    process.env.VERCEL_URL?.trim()
      ? `https://${process.env.VERCEL_URL.trim()}`
      : undefined,
  ];

  for (const candidato of candidatos) {
    if (!candidato) continue;
    try {
      return new URL(candidato);
    } catch {
      continue;
    }
  }

  return undefined;
}

export const metadata: Metadata = {
  metadataBase: obterMetadataBase(),
  title: {
    default: "PetShop Store",
    template: "%s | PetShop Store",
  },
  description: "Tudo para o seu pet, em um só lugar!",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "PetShop Store",
    title: "PetShop Store",
    description: "Tudo para o seu pet, em um só lugar!",
    images: [
      {
        url: "/banners/banner-novo.png",
        alt: "PetShop Store",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PetShop Store",
    description: "Tudo para o seu pet, em um só lugar!",
    images: ["/banners/banner-novo.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <ClerkProvider afterSignOutUrl="/">
            <html
                lang="pt-br"
                className={`${fonteCorpo.variable} ${fonteTitulos.variable}`}
            >
                <body>
                    <Header/>
                    <div className="flex-1">{children}</div>
                    <Footer/>
                </body>
            </html>
        </ClerkProvider>
    );
    }
