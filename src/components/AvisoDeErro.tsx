"use client";

import { useRouter } from "next/navigation";

interface AvisoDeErroProps {
    mensagem: string;
    aoTentarNovamente?: () => void;
}

export function AvisoDeErro({ mensagem, aoTentarNovamente }: AvisoDeErroProps) {
    const router = useRouter();

    const tentarNovamente = () => {
        if (aoTentarNovamente) {
            aoTentarNovamente();
            return;
        }

        router.refresh();
    };

    return (
        <div role="alert" className="flex flex-col items-start gap-3 p-4 bg-superficie-quente [border:var(--bordaPadrao)] rounded-lg">
            <p className="text-[0.9rem] text-texto-item">{mensagem}</p>
            <button
                type="button"
                onClick={tentarNovamente}
                className="px-4 py-2 text-[0.85rem] font-semibold font-[inherit] text-white bg-botao-destaque border-none rounded-lg cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover"
            >
                Tentar novamente
            </button>
        </div>
    );
}
