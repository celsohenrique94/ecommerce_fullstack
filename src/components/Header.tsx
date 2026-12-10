'use client'

import { Suspense, useSyncExternalStore } from "react";

import { faCartShopping } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { UserButton, useAuth } from "@clerk/nextjs";

import { LogoPetShop } from "@/components/LogoPetShop";
import { usarCarrinho } from "@/lib/carrinho/carrinho";

const inscreverSemEventos = () => () => {};
const retornarVerdadeiro = () => true;
const retornarFalso = () => false;

function rotaEstaAtiva(caminhoAtual: string | null, href: string): boolean {
  if (!caminhoAtual) return false;
  if (href === "/") return caminhoAtual === "/";
  return caminhoAtual === href || caminhoAtual.startsWith(`${href}/`);
}

function ConteudoHeader({ caminhoAtual }: { caminhoAtual: string | null }) {
  const { isLoaded, isSignedIn } = useAuth();
  const hidratado = useSyncExternalStore(
    inscreverSemEventos,
    retornarVerdadeiro,
    retornarFalso
  );
  const quantidadeItensCarrinho = usarCarrinho((estado) => estado.itens.length);
  const exibirContadorCarrinho = hidratado && quantidadeItensCarrinho > 0;
  const textoContadorCarrinho =
    quantidadeItensCarrinho > 99 ? "99+" : String(quantidadeItensCarrinho);

  const menuPrincipal = [
    { id: 1, href: "/", texto: "Página Inicial" },
    { id: 2, href: "/produto", texto: "Produtos" },
    ...(isSignedIn
      ? [{ id: 3, href: "/meus-pedidos", texto: "Meus Pedidos" }]
      : []),
  ];

  const carrinhoAtivo = rotaEstaAtiva(caminhoAtual, "/carrinho");

  return (
    <header className="sticky top-0 z-40 bg-cabecalho [border-bottom:var(--bordaPadrao)] shadow-cartao">
      <div className="mx-auto w-full max-w-[1360px] px-2 py-2 md:px-5 md:py-2.5">
        <div className="flex justify-center pb-2 md:hidden">
          <LogoPetShop tamanho="compacta" />
        </div>

        <nav className="flex items-center md:gap-4">
          <div className="hidden md:flex shrink-0 mr-2">
            <LogoPetShop tamanho="compacta" />
          </div>

          <ul className="flex flex-1 flex-row items-center gap-1 md:gap-2 list-none max-md:justify-between">
            {menuPrincipal.map((link) => {
              const linkAtivo = rotaEstaAtiva(caminhoAtual, link.href);
              return (
                <li key={link.id} className="max-md:flex-1 max-md:min-w-0">
                  <Link
                    href={link.href}
                    aria-current={linkAtivo ? "page" : undefined}
                    className={`inline-flex items-center justify-center w-full md:w-auto min-h-10 px-2 md:px-4 py-1.5 md:py-2 text-[12px] md:text-[14px] leading-tight text-center font-semibold rounded-full no-underline [transition:background-color_0.2s,color_0.2s] ${
                      linkAtivo
                        ? "bg-superficie-quente text-botao-destaque"
                        : "text-item-menu hover:bg-superficie-quente hover:text-botao-destaque"
                    }`}
                  >
                    {link.texto}
                  </Link>
                </li>
              );
            })}

            <li className="md:ml-auto max-md:flex-1 max-md:min-w-0">
              <Link
                href="/carrinho"
                aria-current={carrinhoAtivo ? "page" : undefined}
                className={`inline-flex items-center justify-center gap-1.5 w-full md:w-auto min-h-10 px-2.5 md:px-4 py-1.5 md:py-2 text-[12px] md:text-[14px] leading-tight font-semibold rounded-full no-underline [transition:background-color_0.2s,border-color_0.2s,color_0.2s] ${
                  carrinhoAtivo
                    ? "bg-superficie-quente text-botao-destaque border border-botao-destaque"
                    : "bg-white text-item-menu [border:var(--bordaPadrao)] hover:bg-superficie-quente hover:border-botao-destaque hover:text-botao-destaque"
                }`}
              >
                <FontAwesomeIcon
                  icon={faCartShopping}
                  aria-hidden="true"
                  className="text-[12px] md:text-[14px] shrink-0"
                />
                <span>Carrinho</span>
                {exibirContadorCarrinho && (
                  <span
                    data-testid="contador-carrinho"
                    aria-label={`${quantidadeItensCarrinho} ${quantidadeItensCarrinho === 1 ? "item" : "itens"} no carrinho`}
                    className="inline-flex items-center justify-center min-w-[18px] h-[18px] md:min-w-[20px] md:h-[20px] px-1 md:px-1.5 text-[10px] md:text-[11px] leading-none font-bold text-white bg-botao-destaque rounded-full"
                  >
                    {textoContadorCarrinho}
                  </span>
                )}
              </Link>
            </li>

            <li className="max-md:flex max-md:flex-1 max-md:min-w-0 max-md:items-center max-md:justify-center">
              {!isLoaded ? (
                <div
                  aria-hidden
                  data-testid="conta-carregando"
                  className="h-[40px] w-[40px] md:w-[92px] max-md:w-full"
                />
              ) : isSignedIn ? (
                <UserButton
                  appearance={{
                    elements: {
                      avatarBox: { width: "40px", height: "40px" },
                    },
                  }}
                />
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center w-full md:w-auto min-h-10 px-3 md:px-5 py-1.5 md:py-2 text-[12px] md:text-[14px] leading-tight font-semibold text-center text-white bg-botao-destaque rounded-full shadow-sm no-underline [transition:background-color_0.2s,transform_0.2s] hover:bg-destaque-hover hover:-translate-y-[1px]"
                >
                  Login
                </Link>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

function HeaderComRotaAtiva() {
  const caminhoAtual = usePathname();
  return <ConteudoHeader caminhoAtual={caminhoAtual} />;
}

export const Header = () => {
  return (
    <Suspense fallback={<ConteudoHeader caminhoAtual={null} />}>
      <HeaderComRotaAtiva />
    </Suspense>
  );
};
