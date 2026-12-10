import { CLASSES_PAGINA_ADMIN, CLASSES_TITULO_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";
import { AvisoDeErro } from "@/components/AvisoDeErro";
import { buscarCuponsParaAdministracao } from "@/lib/dados/cupom";
import { formatarDataParaInputDate } from "@/lib/utils/cupom";

import { AlterarDadosCupom } from "./_components/AlterarDadosCupom";

export default async function PaginaEditarCupom() {
    const cupons = await buscarCuponsParaAdministracao().catch((erro) => {
        console.error("Erro ao carregar cupons:", erro);
        return null;
    });

    if (cupons === null) {
        return (
            <main>
                <div className={CLASSES_PAGINA_ADMIN}>
                    <AvisoDeErro mensagem="Não foi possível carregar os cupons." />
                </div>
            </main>
        );
    }

    const cuponsSerializados = cupons.map((cupom) => ({
        id: cupom.id,
        codigo: cupom.codigo,
        desconto_percentual: cupom.desconto_percentual,
        valor_minimo_centavos: cupom.valor_minimo_centavos,
        valido_ate: formatarDataParaInputDate(cupom.valido_ate),
        ativo: cupom.ativo,
    }));

    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <h1 className={CLASSES_TITULO_ADMIN}>Editar Cupom</h1>
                <AlterarDadosCupom cupons={cuponsSerializados} />
            </div>
        </main>
    );
}
