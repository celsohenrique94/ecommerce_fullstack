import { EstruturaCampo, type ClassesCampoFormulario } from "./CampoFormulario";

export type ClassesCampoInput = ClassesCampoFormulario;

export interface InfoInput {
    label: string;
    id: string;
    type: string;
    autoComplete?: string;
    obrigatorio?: boolean;
}

export interface CampoInputProps {
    infoInput: InfoInput;
    classes: ClassesCampoInput;
    value: string;
    onChange: (valor: string) => void;
    msgErro?: string | false | null;
}

export const CampoInput = ({
    infoInput: { label, id, type, autoComplete = "off", obrigatorio = true },
    classes,
    value,
    onChange,
    msgErro,
}: CampoInputProps) => {
    return (
        <EstruturaCampo id={id} label={label} classes={classes} msgErro={msgErro}>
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
        </EstruturaCampo>
    );
};
