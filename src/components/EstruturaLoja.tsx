import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SincronizadorFavoritos } from "@/components/SincronizadorFavoritos";

interface EstruturaLojaProps {
    children: React.ReactNode;
}

export function EstruturaLoja({ children }: EstruturaLojaProps) {
    return (
        <>
            <SincronizadorFavoritos />
            <Header />
            <div className="flex-1">{children}</div>
            <Footer />
        </>
    );
}
