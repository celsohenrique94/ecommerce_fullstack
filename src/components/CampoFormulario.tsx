import type { ReactNode } from "react";

export interface ClassesCampoFormulario {
    campo: string;
    rotulo: string;
    entrada: string;
    mensagemErro: string;
}

export interface EstruturaCampoProps {
    id: string;
    label: string;
    classes: ClassesCampoFormulario;
    msgErro?: string | false | null;
    children: ReactNode;
}

export function EstruturaCampo({ id, label, classes, msgErro, children }: EstruturaCampoProps) {
    return (
        <div className={classes.campo}>
            <label className={classes.rotulo} htmlFor={id}>
                {label}
            </label>
            {children}
            {msgErro && (
                <p className={classes.mensagemErro} role="alert">
                    {msgErro}
                </p>
            )}
        </div>
    );
}
