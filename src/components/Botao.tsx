import type { ReactNode } from "react";

export interface BotaoProps {
    className: string;
    label?: string;
    onClick: () => void;
    disabled?: boolean;
    conteudo: ReactNode;
}

export function Botao({ className, label, onClick, disabled, conteudo }: BotaoProps) {
    return (
        <button
            type="button"
            aria-label={label}
            className={className}
            onClick={onClick}
            disabled={disabled}>
            {conteudo}
        </button>
    );
}