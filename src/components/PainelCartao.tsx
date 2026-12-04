import type { HTMLAttributes, ReactNode } from "react";

interface PainelCartaoProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
}

export function PainelCartao({ children, className = "", ...propriedades }: PainelCartaoProps) {
    return (
        <div
            className={`mb-6 p-6 bg-white [border:var(--bordaPadrao)] rounded-[10px] shadow-cartao ${className}`}
            {...propriedades}
        >
            {children}
        </div>
    );
}
