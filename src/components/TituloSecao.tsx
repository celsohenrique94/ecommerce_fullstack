import type { HTMLAttributes, ReactNode } from "react";

interface TituloSecaoProps extends HTMLAttributes<HTMLHeadingElement> {
    children: ReactNode;
}

export function TituloSecao({ children, className = "", ...propriedades }: TituloSecaoProps) {
    return (
        <h2
            className={`flex items-center gap-2.5 mb-5 pb-3 text-[1.1rem] font-bold text-texto-item [border-bottom:var(--bordaPadrao)] ${className}`}
            {...propriedades}
        >
            {children}
        </h2>
    );
}
