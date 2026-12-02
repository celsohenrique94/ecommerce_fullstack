import { EstruturaCampo, type ClassesCampoFormulario } from "./CampoFormulario";

export interface OpcaoSelect {
    valor: number;
    texto: string;
}

export interface InfoSelect {
    label: string;
    id: string;
    opcoes: OpcaoSelect[];
    placeholder?: string;
    obrigatorio?: boolean;
}

export interface CampoSelectProps {
    infoInput: InfoSelect;
    classes: ClassesCampoFormulario;
    value: string;
    onChange: (valor: string) => void;
    msgErro?: string | false | null;
}

export const CampoInputSelect = ({
    infoInput: { label, id, opcoes, placeholder = "Selecione uma opção...", obrigatorio = true },
    classes,
    value,
    onChange,
    msgErro,
}: CampoSelectProps) => {
    return (
        <EstruturaCampo id={id} label={label} classes={classes} msgErro={msgErro}>
            <select
                className={classes.entrada}
                id={id}
                name={id}
                required={obrigatorio}
                value={value}
                onChange={(evento) => onChange(evento.target.value)}
            >
                <option value="" disabled>
                    {placeholder}
                </option>
                {opcoes.map((opcao) => (
                    <option key={opcao.valor} value={opcao.valor}>
                        {opcao.texto}
                    </option>
                ))}
            </select>
        </EstruturaCampo>
    );
};
