import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

interface EstruturaLojaProps {
    children: React.ReactNode;
}

export function EstruturaLoja({ children }: EstruturaLojaProps) {
    return (
        <>
            <Header />
            <div className="flex-1">{children}</div>
            <Footer />
        </>
    );
}
