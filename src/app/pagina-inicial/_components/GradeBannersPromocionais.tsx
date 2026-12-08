"use client";

import { type CSSProperties, type TouchEvent, useEffect, useRef, useState } from "react";

import Link from "next/link";

import type { CupomBanner } from "@/lib/dados/cupom";
import { VALOR_MINIMO_FRETE_GRATIS_CENTAVOS } from "@/lib/utils/frete";

const INTERVALO_CARROSSEL_MS = 7000;
const DISTANCIA_MINIMA_SWIPE_PX = 40;

interface GradeBannersPromocionaisProps {
    cupons: CupomBanner[];
}

function formatarValorMinimoBanner(centavos: number): string {
    const reais = centavos / 100;
    const casasDecimais = centavos % 100 === 0 ? 0 : 2;

    return reais
        .toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
            minimumFractionDigits: casasDecimais,
            maximumFractionDigits: casasDecimais,
        })
        .replace(/\u00A0/g, " ");
}

function OndaInferiorBanner() {
    return (
        <svg
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-full h-3.5"
            viewBox="0 0 600 28"
            preserveAspectRatio="none"
        >
            <path d="M0 15 Q150 0 300 15 T600 8 V28 H0Z" fill="#FFD84D" />
        </svg>
    );
}

function IlustracaoOfertas() {
    return (
        <svg
            aria-hidden="true"
            className="pointer-events-none absolute right-1 bottom-2 h-[86%] w-[42%] max-w-[235px]"
            viewBox="285 18 308 250"
            fill="none"
        >
            <g fill="#FFF6CC" opacity="0.35">
                <g transform="translate(302 42) rotate(-20) scale(0.75)">
                    <ellipse cx="0" cy="8" rx="13" ry="11" />
                    <circle cx="-14" cy="-8" r="5.5" />
                    <circle cx="-5" cy="-16" r="5.5" />
                    <circle cx="6" cy="-16" r="5.5" />
                    <circle cx="15" cy="-8" r="5.5" />
                </g>
            </g>
            <g fill="#FFD84D">
                <circle cx="352" cy="62" r="6" />
                <circle cx="578" cy="40" r="7" />
                <circle cx="585" cy="130" r="5" />
            </g>
            <polygon
                points="576.0,136.0 554.3,153.2 567.8,177.3 541.2,184.9 544.4,212.4 516.9,209.2 509.3,235.8 485.2,222.3 468.0,244.0 450.8,222.3 426.7,235.8 419.1,209.2 391.6,212.4 394.8,184.9 368.2,177.3 381.7,153.2 360.0,136.0 381.7,118.8 368.2,94.7 394.8,87.1 391.6,59.6 419.1,62.8 426.7,36.2 450.8,49.7 468.0,28.0 485.2,49.7 509.3,36.2 516.9,62.8 544.4,59.6 541.2,87.1 567.8,94.7 554.3,118.8"
                fill="#FFD84D"
            />
            <circle cx="468" cy="136" r="72" fill="#FFF6CC" />
            <text
                x="468"
                y="165"
                textAnchor="middle"
                fill="#E8590C"
                fontSize="84"
                fontWeight="700"
                style={{ fontFamily: "var(--fonteTitulos)" }}
            >
                %
            </text>
            <g transform="translate(524 206) rotate(-14) scale(0.72)">
                <path
                    d="M-100 0 L-76 -32 H55 Q70 -32 70 -17 V17 Q70 32 55 32 H-76 Z"
                    fill="#2BB5C0"
                />
                <circle cx="-72" cy="0" r="6" fill="#FFF6CC" />
                <text
                    x="-4"
                    y="10"
                    textAnchor="middle"
                    fill="#3A2312"
                    fontSize="28"
                    fontWeight="700"
                    style={{ fontFamily: "var(--fonteTitulos)" }}
                >
                    OFERTA
                </text>
            </g>
            <g transform="translate(352 246) scale(0.54)">
                <ellipse cx="-58" cy="-5" rx="22" ry="44" fill="#8B5A2B" transform="rotate(12 -58 -5)" />
                <ellipse cx="58" cy="-5" rx="22" ry="44" fill="#8B5A2B" transform="rotate(-12 58 -5)" />
                <circle cx="0" cy="0" r="62" fill="#E8A25C" />
                <ellipse cx="0" cy="25" rx="34" ry="26" fill="#FFF1DC" />
                <circle cx="-24" cy="-13" r="8" fill="#3A2312" />
                <circle cx="24" cy="-13" r="8" fill="#3A2312" />
                <circle cx="-21" cy="-16" r="2.5" fill="#FFFFFF" />
                <circle cx="27" cy="-16" r="2.5" fill="#FFFFFF" />
                <ellipse cx="0" cy="13" rx="12" ry="8" fill="#3A2312" />
                <path
                    d="M0 21 V31 M0 31 Q-12 41 -22 31 M0 31 Q12 41 22 31"
                    fill="none"
                    stroke="#3A2312"
                    strokeWidth="3"
                    strokeLinecap="round"
                />
                <path d="M-10 37 Q0 57 10 37 Z" fill="#FF7A8A" />
            </g>
        </svg>
    );
}

function IlustracaoFreteGratis() {
    return (
        <svg
            aria-hidden="true"
            className="pointer-events-none absolute right-1 bottom-2 h-[88%] w-[42%] max-w-[245px]"
            viewBox="285 18 310 250"
            fill="none"
        >
            <circle cx="462" cy="148" r="108" fill="#FFFFFF" opacity="0.3" />
            <g fill="#FFFFFF" opacity="0.72">
                <ellipse cx="400" cy="44" rx="34" ry="12" />
                <ellipse cx="422" cy="36" rx="22" ry="14" />
                <ellipse cx="545" cy="60" rx="36" ry="13" />
                <ellipse cx="566" cy="50" rx="22" ry="14" />
            </g>
            <g fill="#FFFFFF" opacity="0.35">
                <g transform="translate(310 46) rotate(-20) scale(0.75)">
                    <ellipse cx="0" cy="8" rx="13" ry="11" />
                    <circle cx="-14" cy="-8" r="5.5" />
                    <circle cx="-5" cy="-16" r="5.5" />
                    <circle cx="6" cy="-16" r="5.5" />
                    <circle cx="15" cy="-8" r="5.5" />
                </g>
            </g>
            <g stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity="0.85">
                <line x1="304" y1="194" x2="338" y2="194" />
                <line x1="292" y1="216" x2="334" y2="216" />
            </g>
            <g transform="translate(-194 58) scale(0.72)">
                <rect x="760" y="120" width="205" height="118" rx="14" fill="#FFFFFF" />
                <rect x="760" y="196" width="205" height="16" fill="#FF7A1A" />
                <g transform="translate(862 160) scale(1.7)" fill="#FF7A1A">
                    <ellipse cx="0" cy="8" rx="13" ry="11" />
                    <circle cx="-14" cy="-8" r="5.5" />
                    <circle cx="-5" cy="-16" r="5.5" />
                    <circle cx="6" cy="-16" r="5.5" />
                    <circle cx="15" cy="-8" r="5.5" />
                </g>
                <path d="M965 150 H1018 L1062 200 V238 H965 Z" fill="#FFB347" />
                <path d="M978 162 H1010 L1043 198 H978 Z" fill="#CFF3F5" />
                <g transform="translate(1004 196) scale(0.38)">
                    <ellipse cx="-58" cy="-5" rx="22" ry="44" fill="#8B5A2B" transform="rotate(12 -58 -5)" />
                    <ellipse cx="58" cy="-5" rx="22" ry="44" fill="#8B5A2B" transform="rotate(-12 58 -5)" />
                    <circle cx="0" cy="0" r="62" fill="#E8A25C" />
                    <ellipse cx="0" cy="25" rx="34" ry="26" fill="#FFF1DC" />
                    <circle cx="-24" cy="-13" r="8" fill="#3A2312" />
                    <circle cx="24" cy="-13" r="8" fill="#3A2312" />
                    <circle cx="-21" cy="-16" r="2.5" fill="#FFFFFF" />
                    <circle cx="27" cy="-16" r="2.5" fill="#FFFFFF" />
                    <ellipse cx="0" cy="13" rx="12" ry="8" fill="#3A2312" />
                    <path
                        d="M0 21 V31 M0 31 Q-12 41 -22 31 M0 31 Q12 41 22 31"
                        fill="none"
                        stroke="#3A2312"
                        strokeWidth="3"
                        strokeLinecap="round"
                    />
                    <path d="M-10 37 Q0 57 10 37 Z" fill="#FF7A8A" />
                </g>
                <path d="M978 162 H1010 L1043 198 H978 Z" fill="none" stroke="#FFB347" strokeWidth="3" />
                <rect x="760" y="232" width="302" height="10" rx="5" fill="#3A2312" />
                <circle cx="825" cy="244" r="26" fill="#3A2312" />
                <circle cx="825" cy="244" r="11" fill="#FFD84D" />
                <circle cx="1000" cy="244" r="26" fill="#3A2312" />
                <circle cx="1000" cy="244" r="11" fill="#FFD84D" />
            </g>
        </svg>
    );
}

function IlustracaoCupom() {
    return (
        <svg
            aria-hidden="true"
            className="pointer-events-none absolute right-1 bottom-2 h-[86%] w-[40%] max-w-[230px]"
            viewBox="0 0 250 220"
            fill="none"
        >
            <circle cx="145" cy="112" r="88" fill="#FFFFFF" opacity="0.34" />
            <g fill="#FFFFFF" opacity="0.45">
                <g transform="translate(42 42) rotate(-18) scale(0.65)">
                    <ellipse cx="0" cy="8" rx="13" ry="11" />
                    <circle cx="-14" cy="-8" r="5.5" />
                    <circle cx="-5" cy="-16" r="5.5" />
                    <circle cx="6" cy="-16" r="5.5" />
                    <circle cx="15" cy="-8" r="5.5" />
                </g>
            </g>
            <g fill="#FFD84D">
                <circle cx="226" cy="36" r="7" />
                <circle cx="52" cy="176" r="6" />
                <circle cx="230" cy="154" r="5" />
            </g>
            {/* Ticket de cupom */}
            <g transform="translate(142 112) rotate(-11)">
                <path
                    d="M-84 -46 H84 A10 10 0 0 1 94 -36 V-14 A14 14 0 0 0 94 14 V36 A10 10 0 0 1 84 46 H-84 A10 10 0 0 1 -94 36 V14 A14 14 0 0 0 -94 -14 V-36 A10 10 0 0 1 -84 -46 Z"
                    fill="#FFD84D"
                    stroke="#3A2312"
                    strokeWidth="4"
                />
                <line
                    x1="28"
                    y1="-38"
                    x2="28"
                    y2="38"
                    stroke="#3A2312"
                    strokeWidth="3.5"
                    strokeDasharray="7 6"
                    strokeLinecap="round"
                />
                <text
                    x="-32"
                    y="15"
                    textAnchor="middle"
                    fill="#3A2312"
                    fontSize="44"
                    fontWeight="700"
                    style={{ fontFamily: "var(--fonteTitulos)" }}
                >
                    %
                </text>
                <g transform="translate(60 0) scale(0.95)" fill="#1E8E75">
                    <ellipse cx="0" cy="8" rx="13" ry="11" />
                    <circle cx="-14" cy="-8" r="5.5" />
                    <circle cx="-5" cy="-16" r="5.5" />
                    <circle cx="6" cy="-16" r="5.5" />
                    <circle cx="15" cy="-8" r="5.5" />
                </g>
            </g>
            {/* Gatinho espiando no canto inferior */}
            <g transform="translate(76 198) scale(0.46)">
                <polygon points="-50,-22 -36,-76 -6,-42" fill="#E8A25C" />
                <polygon points="50,-22 36,-76 6,-42" fill="#E8A25C" />
                <polygon points="-40,-28 -32,-62 -14,-40" fill="#FF9AA2" />
                <polygon points="40,-28 32,-62 14,-40" fill="#FF9AA2" />
                <circle cx="0" cy="0" r="58" fill="#F2B872" />
                <ellipse cx="0" cy="20" rx="30" ry="22" fill="#FFF4E4" />
                <circle cx="-22" cy="-10" r="7.5" fill="#3A2312" />
                <circle cx="22" cy="-10" r="7.5" fill="#3A2312" />
                <circle cx="-19" cy="-13" r="2.3" fill="#FFFFFF" />
                <circle cx="25" cy="-13" r="2.3" fill="#FFFFFF" />
                <polygon points="-8,8 8,8 0,16" fill="#FF7A8A" />
                <path
                    d="M0 16 V24 M0 24 Q-10 32 -18 24 M0 24 Q10 32 18 24"
                    fill="none"
                    stroke="#3A2312"
                    strokeWidth="3"
                    strokeLinecap="round"
                />
            </g>
        </svg>
    );
}

const CLASSES_ALTURA_CARD =
    "relative overflow-hidden rounded-xl shadow-cartao h-[180px] sm:h-[205px] lg:h-[210px] xl:h-[230px] min-[1536px]:h-[265px] transition-transform duration-200 lg:hover:-translate-y-[4px]";

const CLASSES_CONTEUDO_ESQUERDA =
    "relative z-10 flex flex-col justify-between h-full max-w-[64%] sm:max-w-[60%] lg:max-w-[65%] xl:max-w-[62%] p-4 pb-5 sm:p-5 sm:pb-6 lg:p-4 lg:pb-5 xl:p-5 xl:pb-6";

export function GradeBannersPromocionais({ cupons }: GradeBannersPromocionaisProps) {
    const temCupons = cupons.length > 0;
    const totalBanners = temCupons ? 3 : 2;
    const valorMinimoFreteTexto = formatarValorMinimoBanner(VALOR_MINIMO_FRETE_GRATIS_CENTAVOS);

    const [indiceBannerMobile, setIndiceBannerMobile] = useState(0);
    const [indiceCupom, setIndiceCupom] = useState(0);
    const [carrosselPausado, setCarrosselPausado] = useState(false);
    const [cupomPausado, setCupomPausado] = useState(false);
    const inicioToqueX = useRef<number | null>(null);

    const indiceBannerSeguro = indiceBannerMobile % totalBanners;
    const indiceCupomSeguro = temCupons ? indiceCupom % cupons.length : 0;
    const cupomAtual = temCupons ? cupons[indiceCupomSeguro] : null;

    useEffect(() => {
        if (carrosselPausado || totalBanners <= 1) {
            return;
        }

        const temporizador = setInterval(() => {
            setIndiceBannerMobile((atual) => (atual + 1) % totalBanners);
        }, INTERVALO_CARROSSEL_MS);

        return () => clearInterval(temporizador);
    }, [carrosselPausado, totalBanners]);

    useEffect(() => {
        if (cupomPausado || cupons.length <= 1) {
            return;
        }

        const temporizador = setInterval(() => {
            setIndiceCupom((atual) => (atual + 1) % cupons.length);
        }, INTERVALO_CARROSSEL_MS);

        return () => clearInterval(temporizador);
    }, [cupomPausado, cupons.length]);

    function irParaBannerAnterior() {
        setIndiceBannerMobile((atual) => (atual - 1 + totalBanners) % totalBanners);
    }

    function irParaProximoBanner() {
        setIndiceBannerMobile((atual) => (atual + 1) % totalBanners);
    }

    function lidarInicioToque(evento: TouchEvent<HTMLDivElement>) {
        setCarrosselPausado(true);
        inicioToqueX.current = evento.touches[0]?.clientX ?? null;
    }

    function lidarFimToque(evento: TouchEvent<HTMLDivElement>) {
        const fimToqueX = evento.changedTouches[0]?.clientX ?? null;

        if (inicioToqueX.current !== null && fimToqueX !== null) {
            const diferenca = inicioToqueX.current - fimToqueX;
            if (diferenca > DISTANCIA_MINIMA_SWIPE_PX) {
                irParaProximoBanner();
            } else if (diferenca < -DISTANCIA_MINIMA_SWIPE_PX) {
                irParaBannerAnterior();
            }
        }

        inicioToqueX.current = null;
        setCarrosselPausado(false);
    }

    return (
        <section
            aria-label="Banners promocionais"
            className="px-2.5 pt-2.5 md:px-4 md:pt-3 w-full"
        >
            <div
                onMouseEnter={() => setCarrosselPausado(true)}
                onMouseLeave={() => setCarrosselPausado(false)}
                onTouchStart={lidarInicioToque}
                onTouchEnd={lidarFimToque}
            >
                <div className="overflow-hidden rounded-xl lg:overflow-visible lg:rounded-none">
                    <div
                        style={
                            {
                                "--deslocamento-banner": `-${indiceBannerSeguro * 100}%`,
                            } as CSSProperties
                        }
                        className={`flex transition-transform duration-500 ease-out max-lg:[transform:translateX(var(--deslocamento-banner))] lg:grid lg:gap-3 xl:gap-4 ${
                            temCupons ? "lg:grid-cols-3" : "lg:grid-cols-2"
                        }`}
                    >
                        {/* Banner 1: Ofertas */}
                        <div className="w-full shrink-0 lg:w-auto lg:shrink">
                            <Link
                                href="/produto?categoria=ofertas"
                                aria-label="Ofertas para mimar seu pet - Ver ofertas"
                                style={{
                                    background:
                                        "linear-gradient(90deg, #FFB347 0%, #FF7A1A 100%)",
                                }}
                                className={`block ${CLASSES_ALTURA_CARD}`}
                            >
                                <div className={CLASSES_CONTEUDO_ESQUERDA}>
                                    <div>
                                        <p className="font-titulos font-bold text-[#3A2312] text-2xl sm:text-[28px] lg:text-[22px] xl:text-[28px] min-[1536px]:text-[32px] leading-none">
                                            Ofertas
                                        </p>
                                        <p className="font-titulos font-semibold text-[#3A2312] text-sm sm:text-base lg:text-[13px] xl:text-base leading-tight mt-0.5">
                                            para mimar seu pet
                                        </p>
                                        <p className="font-padrao font-medium text-[#3A2312]/90 text-xs sm:text-[13px] lg:text-xs xl:text-[13px] leading-snug mt-0.5">
                                            em produtos selecionados
                                        </p>
                                    </div>
                                    <span className="inline-flex items-center justify-center bg-[#3B2F2F] text-white font-padrao font-bold text-xs sm:text-sm lg:text-xs xl:text-sm px-4 py-1.5 sm:px-5 sm:py-2 lg:px-4 lg:py-1.5 xl:px-5 xl:py-2 rounded-full w-fit shadow-sm">
                                        Ver ofertas
                                    </span>
                                </div>
                                <IlustracaoOfertas />
                                <OndaInferiorBanner />
                            </Link>
                        </div>

                        {/* Banner 2: Frete Grátis */}
                        <div className="w-full shrink-0 lg:w-auto lg:shrink">
                            <Link
                                href="/produto"
                                aria-label={`Frete grátis em compras acima de ${valorMinimoFreteTexto} - Ver produtos`}
                                style={{
                                    background:
                                        "linear-gradient(90deg, #B9EEF1 0%, #2BB5C0 100%)",
                                }}
                                className={`block ${CLASSES_ALTURA_CARD}`}
                            >
                                <div className={CLASSES_CONTEUDO_ESQUERDA}>
                                    <div>
                                        <p className="font-titulos font-bold text-[#3A2312] text-2xl sm:text-[28px] lg:text-[22px] xl:text-[28px] min-[1536px]:text-[32px] leading-tight flex flex-wrap items-center gap-1.5">
                                            <span>Frete</span>
                                            <span className="bg-[#FFD84D] text-[#3A2312] px-2.5 py-0.5 rounded-full leading-none">
                                                grátis
                                            </span>
                                        </p>
                                        <p className="font-padrao font-semibold text-[#3A2312] text-xs sm:text-sm lg:text-xs xl:text-sm leading-snug mt-1.5">
                                            em compras acima de {valorMinimoFreteTexto}
                                        </p>
                                    </div>
                                    <span className="inline-flex items-center justify-center bg-[#FF7A1A] text-white font-padrao font-bold text-xs sm:text-sm lg:text-xs xl:text-sm px-4 py-1.5 sm:px-5 sm:py-2 lg:px-4 lg:py-1.5 xl:px-5 xl:py-2 rounded-full w-fit shadow-sm">
                                        Ver produtos
                                    </span>
                                </div>
                                <IlustracaoFreteGratis />
                                <OndaInferiorBanner />
                            </Link>
                        </div>

                        {/* Banner 3: Cupom Dinâmico (só aparece se houver cupom ativo/válido) */}
                        {cupomAtual && (
                            <div className="w-full shrink-0 lg:w-auto lg:shrink">
                                <div
                                    onMouseEnter={() => setCupomPausado(true)}
                                    onMouseLeave={() => setCupomPausado(false)}
                                    style={{
                                        background:
                                            "linear-gradient(95deg, #FFE46B 0%, #A9F1D0 54%, #2CC09C 100%)",
                                    }}
                                    className={CLASSES_ALTURA_CARD}
                                >
                                    <Link
                                        href="/produto"
                                        aria-label={`Cupom ${cupomAtual.codigo} com ${cupomAtual.desconto_percentual}% de desconto - Ver produtos`}
                                        className="absolute inset-0 z-10"
                                    />
                                    <div className={`${CLASSES_CONTEUDO_ESQUERDA} pointer-events-none`}>
                                        <div>
                                            <p className="font-titulos font-bold text-[#3A2312] text-2xl sm:text-[28px] lg:text-[22px] xl:text-[28px] min-[1536px]:text-[32px] leading-none">
                                                {cupomAtual.desconto_percentual}% OFF
                                            </p>
                                            <p className="mt-1.5">
                                                <span className="inline-flex items-center bg-white/95 border-2 border-dashed border-[#3A2312]/70 text-[#3A2312] font-titulos font-bold tracking-wide text-xs sm:text-sm lg:text-xs xl:text-sm px-2.5 py-0.5 rounded-lg">
                                                    {cupomAtual.codigo}
                                                </span>
                                            </p>
                                            <p className="font-padrao font-semibold text-[#3A2312]/90 text-xs sm:text-[13px] lg:text-xs xl:text-[13px] leading-snug mt-1">
                                                {cupomAtual.valor_minimo_centavos > 0
                                                    ? `Acima de ${formatarValorMinimoBanner(cupomAtual.valor_minimo_centavos)}`
                                                    : "Use no carrinho"}
                                            </p>
                                        </div>
                                        <span className="inline-flex items-center justify-center bg-[#3B2F2F] text-white font-padrao font-bold text-xs sm:text-sm lg:text-xs xl:text-sm px-4 py-1.5 sm:px-5 sm:py-2 lg:px-4 lg:py-1.5 xl:px-5 xl:py-2 rounded-full w-fit shadow-sm">
                                            Ver produtos
                                        </span>
                                    </div>
                                    <IlustracaoCupom />
                                    {cupons.length > 1 && (
                                        <div
                                            aria-label="Selecionar cupom em destaque"
                                            className="absolute bottom-4 right-3 z-20 flex items-center gap-1.5 bg-white/80 px-2 py-1 rounded-full shadow-sm"
                                        >
                                            {cupons.map((cupom, indice) => {
                                                const selecionado = indice === indiceCupomSeguro;
                                                return (
                                                    <button
                                                        key={cupom.id}
                                                        type="button"
                                                        aria-label={`Exibir cupom ${cupom.codigo}`}
                                                        aria-current={selecionado ? "true" : undefined}
                                                        onClick={() => setIndiceCupom(indice)}
                                                        className={`h-2 rounded-full border-0 cursor-pointer transition-all ${
                                                            selecionado
                                                                ? "w-5 bg-[#3A2312]"
                                                                : "w-2 bg-[#3A2312]/35 hover:bg-[#3A2312]/60"
                                                        }`}
                                                    />
                                                );
                                            })}
                                        </div>
                                    )}
                                    <OndaInferiorBanner />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Controles do carrossel apenas no mobile/tablet (< lg) */}
                <div className="flex lg:hidden items-center justify-center gap-3 mt-2.5">
                    <button
                        type="button"
                        aria-label="Banner anterior"
                        onClick={irParaBannerAnterior}
                        className="w-7 h-7 rounded-full border-0 bg-card-produto text-texto-item shadow-cartao cursor-pointer flex items-center justify-center text-sm font-bold"
                    >
                        ‹
                    </button>
                    <div className="flex items-center gap-1.5">
                        {Array.from({ length: totalBanners }).map((_, indice) => {
                            const selecionado = indice === indiceBannerSeguro;
                            return (
                                <button
                                    key={indice}
                                    type="button"
                                    aria-label={`Ir para o banner ${indice + 1}`}
                                    aria-current={selecionado ? "true" : undefined}
                                    onClick={() => setIndiceBannerMobile(indice)}
                                    className={`h-2 rounded-full border-0 cursor-pointer transition-all ${
                                        selecionado
                                            ? "w-6 bg-item-menu"
                                            : "w-2 bg-item-menu/30"
                                    }`}
                                />
                            );
                        })}
                    </div>
                    <button
                        type="button"
                        aria-label="Próximo banner"
                        onClick={irParaProximoBanner}
                        className="w-7 h-7 rounded-full border-0 bg-card-produto text-texto-item shadow-cartao cursor-pointer flex items-center justify-center text-sm font-bold"
                    >
                        ›
                    </button>
                </div>
            </div>
        </section>
    );
}
