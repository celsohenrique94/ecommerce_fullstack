import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonBannersPromocionais() {
    return (
        <section
            aria-busy="true"
            aria-label="Carregando banners promocionais"
            className="px-2.5 pt-2.5 md:px-4 md:pt-3 w-full"
        >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 xl:gap-4">
                <div
                    className={`${CLASSES_SKELETON} w-full rounded-xl h-[180px] sm:h-[205px] lg:h-[210px] xl:h-[230px] min-[1536px]:h-[265px]`}
                />
                <div
                    className={`${CLASSES_SKELETON} hidden lg:block w-full rounded-xl lg:h-[210px] xl:h-[230px] min-[1536px]:h-[265px]`}
                />
                <div
                    className={`${CLASSES_SKELETON} hidden lg:block w-full rounded-xl lg:h-[210px] xl:h-[230px] min-[1536px]:h-[265px]`}
                />
            </div>
        </section>
    );
}
