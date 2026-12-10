import { PaginaConteudo } from "@/components/PaginaConteudo";
import { PainelCartao } from "@/components/PainelCartao";
import { TituloSecao } from "@/components/TituloSecao";
import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonProduto() {
    return (
        <PaginaConteudo aria-busy="true" aria-label="Carregando produto">
            <PainelCartao>
                <div className="grid grid-cols-1 gap-[30px] mb-6 md:grid-cols-2">
                    <div className="relative mt-1.5 w-full max-w-[520px] mx-auto md:max-w-none border border-borda rounded-[10px] bg-white overflow-hidden">
                        <div className="aspect-[3/2] w-full rounded-none bg-transparent" />
                    </div>

                    <section className="flex flex-col gap-5">
                        <div className={`${CLASSES_SKELETON} w-4/5 h-8 rounded-lg`} />

                        <div className="flex flex-col gap-1">
                            <div className={`${CLASSES_SKELETON} w-2/5 h-[2.4rem] rounded-lg`} />
                            <div className={`${CLASSES_SKELETON} w-[60%] h-4 rounded-lg`} />
                        </div>

                        <label>Quantidade</label>
                        <div className={`${CLASSES_SKELETON} w-full h-[52px] rounded-[10px]`} />
                    </section>
                </div>

                <section className="[border-top:var(--bordaPadrao)] pt-6">
                    <TituloSecao>Descrição do produto</TituloSecao>
                    <div className={`${CLASSES_SKELETON} w-full h-4 mb-2.5 rounded-lg`} />
                    <div className={`${CLASSES_SKELETON} w-full h-4 mb-2.5 rounded-lg`} />
                    <div className={`${CLASSES_SKELETON} w-[60%] h-4 rounded-lg`} />
                    <ul className="flex flex-col gap-2 text-texto-item text-[0.9rem] list-none">
                        {Array.from({ length: 4 }).map((_, indice) => (
                            <li key={indice}>
                                <div className={`${CLASSES_SKELETON} w-full h-4 rounded-lg`} />
                            </li>
                        ))}
                    </ul>
                </section>
            </PainelCartao>
        </PaginaConteudo>
    );
}
