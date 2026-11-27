import Link from "next/link";

export const Footer = () => {
    const linksRodape = [
        { id: 1, href: "/", texto: "Página Inicial" },
        { id: 2, href: "/produto", texto: "Produtos" }
    ]

    const infoContato = [
        {id: 1, texto: "contato@petshop.com"},
        {id: 2, texto: "(41) 00000-0000"},
        {id: 3, texto: "São José dos Pinhais, PR"}
    ]


    return (
         <footer className="rodape">
            <div className="rodapeConteudo">
                <div>
                    <h3>PetShop Store</h3>
                    <p>Tudo para o seu pet, em um só lugar!</p>
                </div>
                <div>
                    <h3>Navegação</h3>
                    <ul>
                        {linksRodape.map((links) =>(
                            <li key={links.id}>
                                <Link href={links.href}>{links.texto}</Link>
                            </li>
                        ))}
                    </ul>
                </div>
                <div>
                    <h3>Contato</h3>
                    <ul>
                        {infoContato.map((info) => (
                            <li key={info.id}>{info.texto}</li>
                        ))}
                    </ul>
                </div>
            </div>
            <p className="rodapeDireitos">© 2026 PetShop Store</p>
        </footer>
    );
}