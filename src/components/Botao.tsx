type BotaoProps = {
    className: string;
    label?: string;
    onClick: () => void;
    conteudo: React.ReactNode;
}

export function Botao({ className, label, onClick, conteudo }: BotaoProps) {
    return (
        <button
            type="button"
            aria-label={label}
            className={className}
            onClick={onClick}>
            {conteudo}
        </button>
    );
}