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
    <header className="cabecalho">
        <nav>
            <ul className="menuNavegacao">
                {menuEsquerda.map((link) => (
                    <li key={link.id}>
                        <Link className="botaoMenu" href={link.href}>
                            {link.texto}
                        </Link>
                    </li>
                ))}

                {menuDireita.map((link, index) => (
                    <li key={link.id} className={index === 0 ? "itemFinal" : undefined}>
                        <Link className="botaoMenu" href={link.href}>
                            {link.texto}
                        </Link>
                    </li>
                ))}

                <li className="itemUsuario">
                    {isSignedIn ? (
                    <UserButton
                        appearance={{
                        elements: {
                            avatarBox: { width: "45px", height: "45px" },
                        },
                        }}
                    />
                    ) : (
                    <Link className="botaoLogin" href="/login">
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