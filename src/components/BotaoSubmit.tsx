import type { ReactNode } from "react";

export interface BotaoSubmitProps {
    className: string;
    label?: string;
    disabled?: boolean;
    conteudo: ReactNode;
}

export function BotaoSubmit({ className, label, disabled, conteudo }: BotaoSubmitProps) {
    return (
        <button
            type="submit"
            aria-label={label || undefined}
            className={className}
            disabled={disabled}>
            {conteudo}
        </button>
    )
}