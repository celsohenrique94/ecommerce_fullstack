import Link from "next/link";

import { LogoPetShop } from "@/components/LogoPetShop";

export default function LayoutAutenticacao({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-screen px-4 py-8 bg-white">
            <div className="mb-6">
                <LogoPetShop tamanho="media" />
            </div>
            <div className="w-full max-w-[460px]">{children}</div>
            <Link
                href="/"
                className="mt-6 text-[0.9rem] font-semibold text-texto-suave no-underline [transition:color_0.2s] hover:text-botao-destaque hover:underline"
            >
                ← Voltar para a loja
            </Link>
        </div>
    );
}
