'use client'

import Image from "next/image";
import Link from "next/link";

import { UserButton, useAuth } from "@clerk/nextjs";

export const Header = () => {
  const { isSignedIn } = useAuth()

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
    <header className="bg-cabecalho">
        <nav>
            <ul className="flex flex-row items-center gap-[5px] m-[5px] list-none">
                {menuEsquerda.map((link) => (
                    <li key={link.id}>
                        <Link className="inline-block p-2.5 w-[130px] text-center text-white bg-item-menu rounded-[5px] [transition:background-color_0.2s,transform_0.2s] hover:[transform:translateY(-2px)] hover:bg-botao-destaque" href={link.href}>
                            {link.texto}
                        </Link>
                    </li>
                ))}

                {menuDireita.map((link, index) => (
                    <li key={link.id} className={index === 0 ? "ml-auto" : undefined}>
                        <Link className="inline-block p-2.5 w-[130px] text-center text-white bg-item-menu rounded-[5px] [transition:background-color_0.2s,transform_0.2s] hover:[transform:translateY(-2px)] hover:bg-botao-destaque" href={link.href}>
                            {link.texto}
                        </Link>
                    </li>
                ))}

                <li>
                    {isSignedIn ? (
                    <UserButton
                        appearance={{
                        elements: {
                            avatarBox: { width: "45px", height: "45px" },
                        },
                        }}
                    />
                    ) : (
                    <Link className="inline-block p-2.5 w-[130px] font-semibold text-center text-white bg-botao-login rounded-[5px] [transition:background-color_0.2s,transform_0.2s] hover:[transform:translateY(-2px)] hover:bg-[#e61b1b]" href="/login">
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
                style={{ 
                    width: '100%',        
                    height: '300px',       
                    objectFit: 'cover',   
                    display: 'block'
            }}/>
        </header>
    );
}
