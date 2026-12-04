import { PaginaConteudo } from '@/components/PaginaConteudo';

import { CarrinhoCliente } from './_components/CarrinhoCliente';

export default function PaginaCarrinho() {
    return (
    <div>
        <PaginaConteudo>
            <CarrinhoCliente/>
        </PaginaConteudo>
    </div>
    );
}
