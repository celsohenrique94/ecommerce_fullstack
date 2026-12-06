import type { HTMLAttributes, ReactNode } from "react";

interface PaginaConteudoProps extends HTMLAttributes<HTMLElement> {
    children: ReactNode;
    elemento?: "main" | "div";
}

export function PaginaConteudo({
    children,
    className = "",
    elemento: Elemento = "main",
    ...propriedades
}: PaginaConteudoProps) {
    return (
        <Elemento
            className={`mx-auto my-[30px] p-2.5 w-full max-w-[1200px] ${className}`}
            {...propriedades}
        >
            {children}
        </Elemento>
    );
}
