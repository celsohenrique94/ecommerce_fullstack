import { buscarCuponsAtivosParaBanner } from "@/lib/dados/cupom";

import { GradeBannersPromocionais } from "./GradeBannersPromocionais";

export async function BannersPromocionais() {
    const cupons = await buscarCuponsAtivosParaBanner().catch((erro) => {
        console.error("Erro ao carregar cupons dos banners:", erro);
        return [];
    });

    return <GradeBannersPromocionais cupons={cupons} />;
}
