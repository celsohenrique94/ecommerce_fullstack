export function formatarValor(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatarData(data: Date): string {
    return data.toLocaleDateString("pt-BR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "America/Sao_Paulo",
    });
}

// A quantidade de asteriscos é fixa para não revelar o tamanho do nome.
export function mascararNome(nomeCompleto: string): string {
    const partesDoNome = nomeCompleto.trim().split(/\s+/);
    const primeiroEUltimoNome =
        partesDoNome.length > 1 ? [partesDoNome[0], partesDoNome[partesDoNome.length - 1]] : partesDoNome;

    return primeiroEUltimoNome.map((parte) => `${parte.charAt(0)}****`).join(" ");
}
