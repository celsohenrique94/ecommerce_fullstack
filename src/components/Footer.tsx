import {
    faEnvelope,
    faLocationDot,
    faPhone,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

import { LogoPetShop } from "@/components/LogoPetShop";

export const Footer = () => {
    const linksRodape = [
        { id: 1, href: "/", texto: "Página Inicial" },
        { id: 2, href: "/produto", texto: "Produtos" },
        { id: 3, href: "/produto?categoria=ofertas", texto: "Ofertas" },
        { id: 4, href: "/carrinho", texto: "Carrinho" },
    ];

    const infoContato = [
        { id: 1, icone: faEnvelope, texto: "contato@petshop.com" },
        { id: 2, icone: faPhone, texto: "(41) 00000-0000" },
        { id: 3, icone: faLocationDot, texto: "São José dos Pinhais, PR" },
    ];

    return (
        <footer className="mt-10 bg-cabecalho [border-top:var(--bordaPadrao)] text-texto-item">
            <div className="mx-auto w-full max-w-[1360px] px-4 md:px-6 pt-10 pb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
                    <div className="flex flex-col items-start gap-3">
                        <LogoPetShop tamanho="compacta" />
                        <p className="text-[14px] leading-[1.6] text-texto-suave max-w-[280px]">
                            Tudo para o seu pet, em um só lugar! Cuidado, qualidade e praticidade
                            entregues na sua casa.
                        </p>
                    </div>

                    <div>
                        <h3 className="mb-3 text-[16px] font-bold text-texto-item">
                            Navegação
                        </h3>
                        <ul className="flex flex-col gap-1.5 list-none">
                            {linksRodape.map((link) => (
                                <li key={link.id}>
                                    <Link
                                        href={link.href}
                                        className="inline-flex items-center max-md:min-h-10 text-[14px] font-medium text-texto-suave no-underline [transition:color_0.2s] hover:text-botao-destaque"
                                    >
                                        {link.texto}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h3 className="mb-3 text-[16px] font-bold text-texto-item">
                            Contato
                        </h3>
                        <ul className="flex flex-col gap-2.5 list-none">
                            {infoContato.map((info) => (
                                <li
                                    key={info.id}
                                    className="flex items-center gap-2.5 text-[14px] text-texto-suave"
                                >
                                    <FontAwesomeIcon
                                        icon={info.icone}
                                        aria-hidden="true"
                                        className="w-4 text-botao-destaque shrink-0"
                                    />
                                    <span>{info.texto}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <p className="mt-8 pt-4 [border-top:var(--bordaPadrao)] text-center text-[13px] text-texto-suave">
                    © 2026 PetShop Store — Todos os direitos reservados
                </p>
            </div>
        </footer>
    );
};
