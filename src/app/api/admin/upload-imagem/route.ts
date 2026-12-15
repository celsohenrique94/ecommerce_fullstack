import { NextResponse } from "next/server";

import { usuarioPossuiPermissaoDeAdmin } from "@/lib/acoes/verificar-admin";
import {
    enviarImagemParaCloudinary,
    validarArquivoImagem,
    validarPastaUpload,
} from "@/lib/imagens/upload-cloudinary";

export async function POST(requisicao: Request) {
    if (!(await usuarioPossuiPermissaoDeAdmin())) {
        return NextResponse.json({ erro: "Acesso negado." }, { status: 403 });
    }

    let formData: FormData;
    try {
        formData = await requisicao.formData();
    } catch {
        return NextResponse.json(
            { erro: "Envie um arquivo de imagem válido." },
            { status: 400 }
        );
    }

    const arquivo = formData.get("arquivo");

    if (!(arquivo instanceof File)) {
        return NextResponse.json(
            { erro: "Nenhum arquivo de imagem foi selecionado." },
            { status: 400 }
        );
    }

    const erroValidacao = validarArquivoImagem(arquivo);
    if (erroValidacao) {
        return NextResponse.json({ erro: erroValidacao }, { status: 400 });
    }

    const pastaDestino = validarPastaUpload(formData.get("pasta"));
    if (pastaDestino === null) {
        return NextResponse.json(
            { erro: "Pasta de destino inválida." },
            { status: 400 }
        );
    }

    const resultado = await enviarImagemParaCloudinary(arquivo, pastaDestino);

    if (!resultado.sucesso) {
        return NextResponse.json(
            { erro: resultado.erro },
            { status: resultado.status }
        );
    }

    return NextResponse.json({ url: resultado.url });
}
