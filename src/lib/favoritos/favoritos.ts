import { create } from "zustand";

interface EstadoFavoritos {
    ids: number[];
    usuarioAutenticadoId: string | null;
    authCarregado: boolean;
    emAndamento: Record<number, boolean>;
    definirSessao: (usuarioId: string | null, authCarregado: boolean) => void;
    definirIds: (ids: number[]) => void;
    definirFavoritoLocal: (produtoId: number, favoritado: boolean) => void;
    definirEmAndamento: (produtoId: number, ativo: boolean) => void;
    limpar: () => void;
}

export const usarFavoritos = create<EstadoFavoritos>()((set) => ({
    ids: [],
    usuarioAutenticadoId: null,
    authCarregado: false,
    emAndamento: {},

    definirSessao: (usuarioId, authCarregado) =>
        set((estado) => ({
            usuarioAutenticadoId: usuarioId,
            authCarregado,
            ...(usuarioId === null || estado.usuarioAutenticadoId !== usuarioId
                ? { ids: [], emAndamento: {} }
                : { ids: estado.ids }),
        })),

    definirIds: (ids) => set({ ids }),

    definirFavoritoLocal: (produtoId, favoritado) =>
        set((estado) => {
            const jaExiste = estado.ids.includes(produtoId);
            if (favoritado && !jaExiste) {
                return { ids: [produtoId, ...estado.ids] };
            }
            if (!favoritado && jaExiste) {
                return { ids: estado.ids.filter((id) => id !== produtoId) };
            }
            return estado;
        }),

    definirEmAndamento: (produtoId, ativo) =>
        set((estado) => {
            if (ativo) {
                return { emAndamento: { ...estado.emAndamento, [produtoId]: true } };
            }
            const restante = { ...estado.emAndamento };
            delete restante[produtoId];
            return { emAndamento: restante };
        }),

    limpar: () =>
        set({
            ids: [],
            usuarioAutenticadoId: null,
            authCarregado: false,
            emAndamento: {},
        }),
}));
