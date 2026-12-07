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

export const metadata: Metadata = {
  title: "PetShop Store",
  description: "Tudo para o seu pet, em um só lugar!",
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
