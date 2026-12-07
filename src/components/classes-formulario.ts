import type { ClassesCampoFormulario } from "./CampoFormulario";

export const CLASSES_TITULO_FORMULARIO =
    "mb-[30px] text-center text-[1.5em] font-bold";

export const CLASSES_FORMULARIO_PADRAO = "flex flex-col gap-4";

export const CLASSES_ROTULO_FORMULARIO =
    "text-[14px] font-medium text-item-menu";

export const CLASSES_ENTRADA_FORMULARIO =
    "w-full px-3 py-2.5 text-[16px] [font-family:inherit] [border:var(--bordaPadrao)] rounded-md focus:outline-none focus:shadow-[0_0_0_3px_rgba(194,65,12,0.25)] focus:border-botao-destaque";

export const CLASSES_ENTRADA_DESCRICAO = `${CLASSES_ENTRADA_FORMULARIO} h-[100px]`;

export const CLASSES_MENSAGEM_ERRO_FORMULARIO =
    "text-[14px] text-[#dc2626]";

export const CLASSES_RODAPE_FORMULARIO =
    "mt-[30px] text-center text-[14px] text-texto-suave";

export const CLASSES_LINK_DESTAQUE =
    "font-semibold text-botao-destaque no-underline hover:underline";

export const CLASSES_MENSAGEM_CODIGO = "mb-[25px] text-center";

export const CLASSES_CAMPO_FORMULARIO: ClassesCampoFormulario = {
    campo: "flex flex-col gap-1.5",
    rotulo: CLASSES_ROTULO_FORMULARIO,
    entrada: CLASSES_ENTRADA_FORMULARIO,
    mensagemErro: CLASSES_MENSAGEM_ERRO_FORMULARIO,
};

export const CLASSES_CAMPO_CADASTRO: ClassesCampoFormulario = {
    ...CLASSES_CAMPO_FORMULARIO,
    campo: "flex flex-col gap-1.5 min-w-0",
};
