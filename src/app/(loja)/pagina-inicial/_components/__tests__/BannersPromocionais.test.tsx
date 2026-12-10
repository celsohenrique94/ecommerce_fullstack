import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    buscarCuponsAtivosParaBanner: vi.fn(),
}));

vi.mock("@/lib/dados/cupom", () => ({
    buscarCuponsAtivosParaBanner: mocks.buscarCuponsAtivosParaBanner,
}));

vi.mock("next/link", () => ({
    default: ({
        href,
        children,
        ...props
    }: {
        href: string;
        children?: React.ReactNode;
        [chave: string]: unknown;
    }) => (
        <a href={href} {...props}>
            {children}
        </a>
    ),
}));

import { BannersPromocionais } from "../BannersPromocionais";
import { GradeBannersPromocionais } from "../GradeBannersPromocionais";

describe("GradeBannersPromocionais", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        cleanup();
    });

    it("exibe apenas os 2 banners (ofertas e frete grátis acima de R$ 200) quando não há cupons ativos", () => {
        render(<GradeBannersPromocionais cupons={[]} />);

        expect(screen.getByText("Ofertas")).toBeInTheDocument();
        expect(screen.getByText("em compras acima de R$ 200")).toBeInTheDocument();
        expect(
            screen.getByRole("link", { name: /Ofertas para mimar seu pet/i })
        ).toHaveAttribute("href", "/produto?categoria=ofertas");
        expect(
            screen.getByRole("link", { name: /Frete grátis em compras acima de R\$ 200/i })
        ).toHaveAttribute("href", "/produto");

        expect(screen.queryByText(/% OFF/i)).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Ir para o banner 1" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Ir para o banner 2" })).toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: "Ir para o banner 3" })
        ).not.toBeInTheDocument();
    });

    it("exibe 3 banners quando há 1 cupom ativo sem valor mínimo", () => {
        render(
            <GradeBannersPromocionais
                cupons={[
                    {
                        id: 1,
                        codigo: "BEMVINDO10",
                        desconto_percentual: 10,
                        valor_minimo_centavos: 0,
                    },
                ]}
            />
        );

        expect(screen.getByText("10% OFF")).toBeInTheDocument();
        expect(screen.getByText("BEMVINDO10")).toBeInTheDocument();
        expect(screen.getByText("Use no carrinho")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Ir para o banner 3" })).toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: /Exibir cupom/i })
        ).not.toBeInTheDocument();
    });

    it("exibe um slide próprio para cada cupom ativo e permite navegar pelo carrossel único", () => {
        render(
            <GradeBannersPromocionais
                cupons={[
                    {
                        id: 1,
                        codigo: "PET20",
                        desconto_percentual: 20,
                        valor_minimo_centavos: 15000,
                    },
                    {
                        id: 2,
                        codigo: "MIMO10",
                        desconto_percentual: 10,
                        valor_minimo_centavos: 0,
                    },
                ]}
            />
        );

        // 2 banners fixos (Ofertas + Frete Grátis) + 2 slides de cupom = 4 slides
        expect(screen.getByText("20% OFF")).toBeInTheDocument();
        expect(screen.getByText("PET20")).toBeInTheDocument();
        expect(screen.getByText("Acima de R$ 150")).toBeInTheDocument();
        expect(screen.getByText("10% OFF")).toBeInTheDocument();
        expect(screen.getByText("MIMO10")).toBeInTheDocument();
        expect(screen.getByText("Use no carrinho")).toBeInTheDocument();

        expect(screen.getByRole("button", { name: "Ir para o banner 3" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Ir para o banner 4" })).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Ir para o banner 3" }));
        expect(
            screen.getByRole("button", { name: "Ir para o banner 3" })
        ).toHaveAttribute("aria-current", "true");

        act(() => {
            vi.advanceTimersByTime(7000);
        });

        expect(
            screen.getByRole("button", { name: "Ir para o banner 4" })
        ).toHaveAttribute("aria-current", "true");
    });

    it("avança o carrossel mobile automaticamente e pelas setas de navegação", () => {
        render(<GradeBannersPromocionais cupons={[]} />);

        expect(
            screen.getByRole("button", { name: "Ir para o banner 1" })
        ).toHaveAttribute("aria-current", "true");

        act(() => {
            vi.advanceTimersByTime(7000);
        });

        expect(
            screen.getByRole("button", { name: "Ir para o banner 2" })
        ).toHaveAttribute("aria-current", "true");

        fireEvent.click(screen.getByRole("button", { name: "Banner anterior" }));

        expect(
            screen.getByRole("button", { name: "Ir para o banner 1" })
        ).toHaveAttribute("aria-current", "true");
    });
});

describe("BannersPromocionais", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("carrega os cupons ativos do banco e repassa para a grade de banners", async () => {
        mocks.buscarCuponsAtivosParaBanner.mockResolvedValue([
            {
                id: 3,
                codigo: "AMIGOPET15",
                desconto_percentual: 15,
                valor_minimo_centavos: 10000,
            },
        ]);

        render(await BannersPromocionais());

        expect(mocks.buscarCuponsAtivosParaBanner).toHaveBeenCalledTimes(1);
        expect(screen.getByText("15% OFF")).toBeInTheDocument();
        expect(screen.getByText("AMIGOPET15")).toBeInTheDocument();
        expect(screen.getByText("Acima de R$ 100")).toBeInTheDocument();
    });

    it("mantém os 2 banners estáticos quando a consulta de cupons falha por queda do banco", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.buscarCuponsAtivosParaBanner.mockRejectedValue(new Error("db offline"));

        render(await BannersPromocionais());

        expect(screen.getByText("Ofertas")).toBeInTheDocument();
        expect(screen.getByText("em compras acima de R$ 200")).toBeInTheDocument();
        expect(screen.queryByText(/% OFF/i)).not.toBeInTheDocument();
        expect(consoleError).toHaveBeenCalled();

        consoleError.mockRestore();
    });
});
