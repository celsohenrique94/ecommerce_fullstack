export type ItemDoCarrinhoDoCliente = {
    produtoId: number;
    quantidade: number;
};

export type FerramentaDoAgente = {
    definicao: {
        type: "function";
        function: {
            name: string;
            description: string;
            parameters: {
                type: "object";
                properties: Record<string, unknown>;
                required?: string[];
            };
        };
    };
    executar: (argumentosBrutos: unknown) => Promise<unknown>;
};
