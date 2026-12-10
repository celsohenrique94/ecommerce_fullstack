import type { HTMLAttributes, ReactNode } from "react";

interface PainelCartaoProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
}

export function PainelCartao({ children, className = "", ...propriedades }: PainelCartaoProps) {
    return (
        <div
            className={`mb-6 p-6 bg-white rounded-2xl shadow-[0_4px_20px_rgba(59,35,20,0.06)] ${className}`}
            {...propriedades}
        >
            {children}
        </div>
    );
}
