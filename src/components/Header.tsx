'use client'

import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { faBars, faCartShopping, faXmark } from "@fortawesome/free-solid-svg-icons";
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
  const cabecalhoRef = useRef<HTMLElement>(null);
  const [caminhoMenuAberto, setCaminhoMenuAberto] = useState<string | null>(null);

  // Detecta hidratação sem setState em useEffect (React 19) para evitar divergência SSR com o localStorage do carrinho.
  const hidratado = useSyncExternalStore(
    inscreverSemEventos,
    retornarVerdadeiro,
    retornarFalso
  );
  const quantidadeItensCarrinho = usarCarrinho((estado) => estado.itens.length);
  const exibirContadorCarrinho = hidratado && quantidadeItensCarrinho > 0;
  const textoContadorCarrinho =
    quantidadeItensCarrinho > 99 ? "99+" : String(quantidadeItensCarrinho);

  const chaveCaminhoAtual = caminhoAtual ?? "";
  const menuMobileAberto = caminhoMenuAberto === chaveCaminhoAtual;

  useEffect(() => {
    if (!menuMobileAberto) return;

    function aoClicarFora(evento: MouseEvent) {
      if (
        cabecalhoRef.current &&
        !cabecalhoRef.current.contains(evento.target as Node)
      ) {
        setCaminhoMenuAberto(null);
      }
    }

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        setCaminhoMenuAberto(null);
      }
    }

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoPressionarTecla);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoPressionarTecla);
    };
  }, [menuMobileAberto]);

  const menuPrincipal = [
    { id: 1, href: "/", texto: "Página Inicial" },
    { id: 2, href: "/produto", texto: "Produtos" },
    ...(isSignedIn
      ? [
          { id: 3, href: "/meus-pedidos", texto: "Meus Pedidos" },
          { id: 4, href: "/favoritos", texto: "Favoritos" },
        ]
      : []),
  ];

  const carrinhoAtivo = rotaEstaAtiva(caminhoAtual, "/carrinho");

  function alternarMenuMobile() {
    setCaminhoMenuAberto((anterior) =>
      anterior === chaveCaminhoAtual ? null : chaveCaminhoAtual
    );
  }

  function fecharMenuMobile() {
    setCaminhoMenuAberto(null);
  }

  return (
    <header
      ref={cabecalhoRef}
      className="sticky top-0 z-40 bg-cabecalho [border-bottom:var(--bordaPadrao)] shadow-cartao"
    >
      <div className="mx-auto w-full max-w-[1360px] px-3 py-2 md:px-5 md:py-2.5">
        <div className="flex items-center justify-between gap-2 md:gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label={menuMobileAberto ? "Fechar menu" : "Abrir menu"}
              aria-expanded={menuMobileAberto}
              aria-controls="menu-navegacao-mobile"
              onClick={alternarMenuMobile}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border-0 bg-transparent text-item-menu text-[1.15rem] cursor-pointer [transition:background-color_0.2s,color_0.2s] hover:bg-superficie-quente hover:text-botao-destaque"
            >
              <FontAwesomeIcon
                icon={menuMobileAberto ? faXmark : faBars}
                aria-hidden="true"
              />
            </button>

            <LogoPetShop tamanho="compacta" />
          </div>

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center ml-2"
          >
            <ul className="flex flex-row items-center gap-2 list-none">
              {menuPrincipal.map((link) => {
                const linkAtivo = rotaEstaAtiva(caminhoAtual, link.href);
                return (
                  <li key={link.id}>
                    <Link
                      href={link.href}
                      aria-current={linkAtivo ? "page" : undefined}
                      className={`inline-flex items-center justify-center min-h-10 px-4 py-2 text-[14px] leading-tight font-semibold rounded-full no-underline [transition:background-color_0.2s,color_0.2s] ${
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
            </ul>
          </nav>

          <div className="flex items-center gap-1.5 md:gap-2 md:ml-auto shrink-0">
            <Link
              href="/carrinho"
              aria-current={carrinhoAtivo ? "page" : undefined}
              className={`inline-flex items-center justify-center gap-1.5 min-h-10 px-3 md:px-4 py-1.5 md:py-2 text-[13px] md:text-[14px] leading-tight font-semibold rounded-full no-underline [transition:background-color_0.2s,border-color_0.2s,color_0.2s] ${
                carrinhoAtivo
                  ? "bg-superficie-quente text-botao-destaque border border-botao-destaque"
                  : "bg-white text-item-menu [border:var(--bordaPadrao)] hover:bg-superficie-quente hover:border-botao-destaque hover:text-botao-destaque"
              }`}
            >
              <FontAwesomeIcon
                icon={faCartShopping}
                aria-hidden="true"
                className="text-[14px] shrink-0"
              />
              <span className="sr-only sm:not-sr-only">Carrinho</span>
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

            {!isLoaded ? (
              <div
                aria-hidden
                data-testid="conta-carregando"
                className="h-[40px] w-[40px] md:w-[88px]"
              />
            ) : isSignedIn ? (
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: { width: "38px", height: "38px" },
                  },
                }}
              />
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center justify-center min-h-10 px-4 md:px-5 py-1.5 md:py-2 text-[13px] md:text-[14px] leading-tight font-semibold text-center text-white bg-botao-destaque rounded-full shadow-sm no-underline [transition:background-color_0.2s,transform_0.2s] hover:bg-destaque-hover hover:-translate-y-[1px]"
              >
                Login
              </Link>
            )}
          </div>
        </div>

        {menuMobileAberto && (
          <nav
            id="menu-navegacao-mobile"
            aria-label="Menu mobile"
            className="md:hidden mt-2 pt-2 [border-top:var(--bordaPadrao)]"
          >
            <ul className="flex flex-col gap-1 list-none">
              {menuPrincipal.map((link) => {
                const linkAtivo = rotaEstaAtiva(caminhoAtual, link.href);
                return (
                  <li key={link.id}>
                    <Link
                      href={link.href}
                      aria-current={linkAtivo ? "page" : undefined}
                      onClick={fecharMenuMobile}
                      className={`flex items-center w-full min-h-11 px-3.5 py-2 text-[15px] font-semibold rounded-xl no-underline [transition:background-color_0.2s,color_0.2s] ${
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
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}

function HeaderComRotaAtiva() {
  const caminhoAtual = usePathname();
  return <ConteudoHeader caminhoAtual={caminhoAtual} />;
}

// Isola usePathname() em Suspense para cumprir o cacheComponents/PPR do Next.js 16 no layout compartilhado.
export const Header = () => {
  return (
    <Suspense fallback={<ConteudoHeader caminhoAtual={null} />}>
      <HeaderComRotaAtiva />
    </Suspense>
  );
};
