import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonBarraBuscaInicial() {
    return (
        <section
            aria-busy="true"
            aria-label="Carregando barra de busca"
            className="px-2.5 pt-4 md:px-4 md:pt-5 mx-auto w-full max-w-[700px]"
        >
            <div className={`${CLASSES_SKELETON} w-full h-[54px] rounded-xl`} />
        </section>
    );
}
