interface ClassesCampoInput {
    campo: string;
    rotulo: string;
    entrada: string;
    mensagemErro: string;
}

interface InfoInput {
    label: string
    id: string
    type: string
    autoComplete?: string
    obrigatorio?: boolean
}

interface CampoInputProps {
    infoInput: InfoInput;
    classes: ClassesCampoInput;
    value: string;
    onChange: (valor: string) => void;
    msgErro?: string | false | null;
}

export const CampoInput = ({ infoInput: { label, id, type, autoComplete, obrigatorio = true },
                            classes,
                            value,
                            onChange,
                            msgErro }: CampoInputProps) => {
    return (
        <div className={classes.campo}>
            <label className={classes.rotulo} htmlFor={id}>
                {label}
            </label>
            <input
                className={classes.entrada}
                id={id}
                name={id}
                type={type}
                autoComplete={autoComplete}
                required={obrigatorio}
                value={value}
                onChange={(evento) => onChange(evento.target.value)}
            />
            <p className={classes.mensagemErro} role="alert">
                {msgErro}
            </p>
        </div>
    );
}
