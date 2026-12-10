import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonBannersPromocionais() {
    return (
        <section
            aria-busy="true"
            aria-label="Carregando banners promocionais"
            className="px-2.5 pt-3 md:px-4 md:pt-4 mx-auto w-full max-w-[1360px]"
        >
            <div
                className={`${CLASSES_SKELETON} w-full rounded-2xl h-[210px] sm:h-[245px] md:h-[290px] lg:h-[325px] xl:h-[355px]`}
            />
        </section>
    );
}
