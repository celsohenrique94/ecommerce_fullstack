'use client'

import Image from "next/image";
import Link from "next/link";

import { UserButton, useAuth } from "@clerk/nextjs";

export const Header = () => {
  const { isLoaded, isSignedIn } = useAuth()

  const menuEsquerda = [
    { id: 1, href: "/", texto: "Página Inicial" },
    { id: 2, href: "/produto", texto: "Produtos" },
  ]

  const menuDireita = [
    ...(isSignedIn
      ? [{ id: 3, href: "/meus-pedidos", texto: "Meus Pedidos" }]
      : []),
    { id: 4, href: "/carrinho", texto: "Carrinho" },
  ]

  return (
    <header className="bg-cabecalho [border-bottom:var(--bordaPadrao)]">
        <nav>
            <ul className="flex flex-row items-center gap-[5px] m-[5px] list-none max-md:items-stretch">
                {menuEsquerda.map((link) => (
                    <li key={link.id} className="max-md:flex-1 max-md:min-w-0">
                        <Link className="inline-block p-2.5 w-[130px] max-md:inline-flex max-md:items-center max-md:justify-center max-md:w-full max-md:h-full max-md:min-h-11 max-md:px-1 max-md:py-1 max-md:text-[11.5px] max-md:leading-[1.15] text-center text-white bg-item-menu rounded-[5px] [transition:background-color_0.2s,transform_0.2s] hover:[transform:translateY(-2px)] hover:bg-botao-destaque" href={link.href}>
                            {link.texto}
                        </Link>
                    </li>
                ))}

                {menuDireita.map((link, index) => (
                    <li key={link.id} className={`max-md:flex-1 max-md:min-w-0${index === 0 ? " ml-auto max-md:ml-0" : ""}`}>
                        <Link className="inline-block p-2.5 w-[130px] max-md:inline-flex max-md:items-center max-md:justify-center max-md:w-full max-md:h-full max-md:min-h-11 max-md:px-1 max-md:py-1 max-md:text-[11.5px] max-md:leading-[1.15] text-center text-white bg-item-menu rounded-[5px] [transition:background-color_0.2s,transform_0.2s] hover:[transform:translateY(-2px)] hover:bg-botao-destaque" href={link.href}>
                            {link.texto}
                        </Link>
                    </li>
                ))}

                <li className="max-md:flex max-md:flex-1 max-md:min-w-0 max-md:items-center max-md:justify-center">
                    {!isLoaded ? (
                    <div
                        aria-hidden
                        data-testid="conta-carregando"
                        className="h-[45px] w-[45px] max-md:w-full"
                    />
                    ) : isSignedIn ? (
                    <UserButton
                        appearance={{
                        elements: {
                            avatarBox: { width: "45px", height: "45px" },
                        },
                        }}
                    />
                    ) : (
                    <Link className="inline-block p-2 w-[130px] max-md:inline-flex max-md:items-center max-md:justify-center max-md:w-full max-md:h-full max-md:min-h-11 max-md:px-1 max-md:py-1 max-md:text-[11.5px] max-md:leading-[1.15] font-semibold text-center text-white bg-botao-destaque border-2 border-botao-destaque rounded-[5px] [transition:background-color_0.2s,border-color_0.2s,transform_0.2s] hover:[transform:translateY(-2px)] hover:bg-destaque-hover hover:border-destaque-hover" href="/login">
                        Login
                    </Link>
                    )}
                </li>
            </ul>
        </nav>
            <Image 
                src="/banners/banner-novo.png"
                alt="Foto PetShop"
                width={0}                  
                height={0}                 
                sizes="100vw"              
                loading="eager"            
                className="block w-full h-[180px] md:h-[300px] object-cover"/>
        </header>
    );
}
