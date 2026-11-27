interface BotaoSubmitProps {
    className: string;
    label: string;
    disabled?: boolean;
    conteudo: React.ReactNode;
}

export function BotaoSubmit({ className, label, disabled, conteudo }: BotaoSubmitProps) {
    return (
        <button 
            type="submit"
            aria-label={label}
            className={className} 
            disabled={disabled}>
            {conteudo}
        </button>
    )
}