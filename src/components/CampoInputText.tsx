import { EstruturaCampo, type ClassesCampoFormulario } from "./CampoFormulario";

export interface InfoInputText {
    label: string;
    id: string;
    rows?: number;
    maxLength?: number;
    placeholder?: string;
    obrigatorio?: boolean;
    somenteLeitura?: boolean;
}

export interface CampoInputTextProps {
    infoInput: InfoInputText;
    classes: ClassesCampoFormulario;
    value: string;
    onChange: (valor: string) => void;
    msgErro?: string | false | null;
}

export const CampoInputText = ({
    infoInput: { label, id, rows, maxLength, placeholder, obrigatorio = true, somenteLeitura = false },
    classes,
    value,
    onChange,
    msgErro,
}: CampoInputTextProps) => {
    return (
        <EstruturaCampo id={id} label={label} classes={classes} msgErro={msgErro}>
            <textarea
                className={classes.entrada}
                id={id}
                name={id}
                rows={rows}
                maxLength={maxLength}
                placeholder={placeholder}
                required={obrigatorio}
                readOnly={somenteLeitura}
                value={value}
                onChange={(evento) => onChange(evento.target.value)}
            />
        </EstruturaCampo>
    );
};