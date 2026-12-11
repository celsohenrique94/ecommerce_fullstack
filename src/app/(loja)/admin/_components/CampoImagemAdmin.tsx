"use client";

import { type ChangeEvent, useRef, useState } from "react";

import { faCloudArrowUp } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";

import type { ClassesCampoFormulario } from "@/components/CampoFormulario";
import { EstruturaCampo } from "@/components/CampoFormulario";
import { urlDeImagemPertenceAoCloudinary } from "@/lib/imagens/url-de-imagem-cloudinary";
import {
    ACCEPT_ARQUIVO_IMAGEM,
    validarArquivoImagem,
} from "@/lib/imagens/validacao-arquivo-imagem";

interface CampoImagemAdminProps {
    id: string;
    label: string;
    classes: ClassesCampoFormulario;
    value: string;
    onChange: (novaUrl: string) => void;
    msgErro?: string;
    pastaDestino?: "categorias" | "produtos";
}

export function CampoImagemAdmin({
    id,
    label,
    classes,
    value,
    onChange,
    msgErro = "",
    pastaDestino,
}: CampoImagemAdminProps) {
    const inputArquivoRef = useRef<HTMLInputElement>(null);
    const [enviando, setEnviando] = useState(false);
    const [erroUpload, setErroUpload] = useState("");

    const urlLimpa = value.trim();
    const podeExibirPrevia = urlDeImagemPertenceAoCloudinary(urlLimpa);

    async function aoSelecionarArquivo(evento: ChangeEvent<HTMLInputElement>) {
        const arquivo = evento.target.files?.[0];
        evento.target.value = "";

        if (!arquivo) return;

        setErroUpload("");
        const erroValidacao = validarArquivoImagem(arquivo);
        if (erroValidacao) {
            setErroUpload(erroValidacao);
            return;
        }

        setEnviando(true);
        try {
            const corpo = new FormData();
            corpo.append("arquivo", arquivo);
            if (pastaDestino) {
                corpo.append("pasta", pastaDestino);
            }

            const resposta = await fetch("/api/admin/upload-imagem", {
                method: "POST",
                body: corpo,
            });

            const dados = (await resposta.json().catch(() => ({}))) as {
                url?: string;
                erro?: string;
            };

            if (!resposta.ok || !dados.url) {
                setErroUpload(
                    dados.erro ??
                    "Não foi possível enviar a imagem agora. Tente novamente ou cole a URL manualmente."
                );
                return;
            }

            onChange(dados.url);
        } catch (erro) {
            console.error("Erro ao enviar imagem:", erro);
            setErroUpload(
                "Não foi possível enviar a imagem agora. Tente novamente ou cole a URL manualmente."
            );
        } finally {
            setEnviando(false);
        }
    }

    const mensagemErroExibida = erroUpload || msgErro;

    return (
        <EstruturaCampo
            id={id}
            label={label}
            classes={classes}
            msgErro={mensagemErroExibida}
        >
            <input
                type="url"
                id={id}
                name={id}
                className={classes.entrada}
                value={value}
                onChange={(evento) => {
                    if (erroUpload) setErroUpload("");
                    onChange(evento.target.value);
                }}
                placeholder="https://res.cloudinary.com/..."
                autoComplete="off"
                required
            />

            <div className="flex flex-wrap items-center gap-3 mt-1.5">
                <input
                    ref={inputArquivoRef}
                    type="file"
                    accept={ACCEPT_ARQUIVO_IMAGEM}
                    aria-label={`Selecionar arquivo para ${label}`}
                    onChange={aoSelecionarArquivo}
                    className="hidden"
                />
                <button
                    type="button"
                    disabled={enviando}
                    onClick={() => inputArquivoRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-[0.85rem] font-semibold font-[inherit] text-white bg-item-menu border-0 rounded-md cursor-pointer hover:bg-botao-destaque disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    <FontAwesomeIcon icon={faCloudArrowUp} aria-hidden="true" />
                    <span>{enviando ? "Enviando imagem..." : "Enviar imagem"}</span>
                </button>
                <span className="text-[0.8rem] text-texto-suave">
                    JPG, PNG ou WebP até 5 MB (ou cole o link acima)
                </span>
            </div>

            {podeExibirPrevia && (
                <div className="mt-2">
                    <Image
                        src={urlLimpa}
                        alt={`Prévia de ${label}`}
                        width={120}
                        height={80}
                        className="w-[120px] h-[80px] object-cover rounded-md border border-borda bg-white"
                    />
                </div>
            )}
        </EstruturaCampo>
    );
}
