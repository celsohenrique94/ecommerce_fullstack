import { CarrinhoCliente } from './_components/CarrinhoCliente';

import './_style/carrinho.css'

export default function PaginaCarrinho() {
    return (
    <div>
        <main className="paginaConteudo">
            <CarrinhoCliente/>
        </main>
    </div>
    );
}