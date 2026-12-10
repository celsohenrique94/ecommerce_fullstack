interface BotaoCarregarMaisProps {
    exibidos: number;
    total: number;
    rotuloSingular: string;
    rotuloPlural: string;
    aoCarregarMais: () => void;
}

export function BotaoCarregarMais({
    exibidos,
    total,
    rotuloSingular,
    rotuloPlural,
    aoCarregarMais,
}: BotaoCarregarMaisProps) {
    if (exibidos >= total) {
        return null;
    }

    const rotulo = total === 1 ? rotuloSingular : rotuloPlural;

    return (
        <div className="mt-4 flex flex-col items-center gap-2.5">
            <p className="text-[0.85rem] text-texto-suave">
                Mostrando {exibidos} de {total} {rotulo}
            </p>
            <button
                type="button"
                onClick={aoCarregarMais}
                className="px-6 py-2.5 text-[0.9rem] font-semibold font-[inherit] text-item-menu bg-white border border-borda rounded-full shadow-[0_2px_10px_rgba(59,35,20,0.06)] cursor-pointer [transition:background-color_0.2s,border-color_0.2s,color_0.2s] hover:bg-superficie-quente hover:border-botao-destaque hover:text-botao-destaque"
            >
                Carregar mais
            </button>
        </div>
    );
}
