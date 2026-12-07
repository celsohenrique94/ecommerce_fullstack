import { ClerkProvider } from "@clerk/nextjs";
import { config } from "@fortawesome/fontawesome-svg-core";
import type { Metadata } from "next";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

import "@fortawesome/fontawesome-svg-core/styles.css";
import "./globals.css";

config.autoAddCss = false;

export const metadata: Metadata = {
  title: "PetShop Store",
  description: "Tudo para o seu pet, em um só lugar!",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <ClerkProvider afterSignOutUrl="/">
            <html lang="pt-br">
                <body>
                    <Header/>
                    <div className="flex-1">{children}</div>
                    <Footer/>
                </body>
            </html>
        </ClerkProvider>
    );
    }
