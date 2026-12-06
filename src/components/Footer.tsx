import Link from "next/link";

export const Footer = () => {
    const linksRodape = [
        { id: 1, href: "/", texto: "Página Inicial" },
        { id: 2, href: "/produto", texto: "Produtos" },
        { id: 3, href: "/carrinho", texto: "Carrinho" }
    ]

    const infoContato = [
        {id: 1, texto: "contato@petshop.com"},
        {id: 2, texto: "(41) 00000-0000"},
        {id: 3, texto: "São José dos Pinhais, PR"}
    ]


    return (
         <footer className="mt-5 [border-top:3px_solid_var(--corMel)] bg-item-menu px-4 md:px-10 pt-8 pb-4 text-fundo-pagina">
            <div className="grid grid-cols-1 md:[grid-template-columns:repeat(auto-fit,minmax(300px,1fr))] gap-6 mx-auto md:pl-[10%] max-w-[1200px]">
                <div>
                    <h3 className="mb-2.5 text-[18px] text-fundo-pagina">PetShop Store</h3>
                    <p>Tudo para o seu pet, em um só lugar!</p>
                </div>
                <div>
                    <h3 className="mb-2.5 text-[18px] text-fundo-pagina">Navegação</h3>
                    <ul className="leading-[2] list-none">
                        {linksRodape.map((links) =>(
                            <li key={links.id}>
                                <Link className="text-fundo-pagina max-md:inline-flex max-md:items-center max-md:min-h-11 [transition:color_0.2s] hover:text-mel" href={links.href}>{links.texto}</Link>
                            </li>
                        ))}
                    </ul>
                </div>
                <div>
                    <h3 className="mb-2.5 text-[18px] text-fundo-pagina">Contato</h3>
                    <ul className="leading-[2] list-none">
                        {infoContato.map((info) => (
                            <li key={info.id}>{info.texto}</li>
                        ))}
                    </ul>
                </div>
            </div>
            <p className="mt-6 [border-top:1px_solid_rgba(250,248,244,0.25)] pt-3 text-center text-[14px]">© 2026 PetShop Store</p>
        </footer>
    );
}
