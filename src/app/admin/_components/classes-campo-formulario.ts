import type { ClassesCampoFormulario } from "@/components/CampoFormulario";

export const CLASSES_CAMPO_PADRAO: ClassesCampoFormulario = {
    campo: 'campoCadastro',
    rotulo: 'rotuloFormulario',
    entrada: 'entradaFormulario',
    mensagemErro: 'mensagemErroFormulario',
};

export const CLASSES_CAMPO_DESCRICAO: ClassesCampoFormulario = {
    ...CLASSES_CAMPO_PADRAO,
    entrada: 'entradaFormulario entradaDescricao',
};
