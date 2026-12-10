const MENSAGENS: Record<string, string> = {
    // Login: mensagem única, sem revelar se o e-mail existe
    form_identifier_not_found: 'E-mail ou senha incorretos.',
    form_password_incorrect: 'E-mail ou senha incorretos.',

    // Campos do formulário
    form_param_nil: 'Preencha esse campo.',
    form_param_format_invalid: 'Digite um e-mail válido.',

    // Cadastro
    form_password_length_too_short: 'A senha deve ter no mínimo 10 caracteres.',
    form_password_pwned: 'Essa senha apareceu em vazamentos. Escolha outra.',
    form_identifier_exists: 'Não foi possível criar a conta com esse e-mail.',
    senhas_diferentes: 'As senhas não coincidem.',

    // Código de verificação
    form_code_incorrect: 'Código incorreto.',
    verification_expired: 'O código expirou. Solicite um novo.',
    too_many_requests: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.',
    muitas_tentativas: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.'
}

const MENSAGEM_PADRAO = 'Algo deu errado. Tente novamente.'

export function exibirMensagemErro(tipoErro?: string): string {
    if (!tipoErro) {
        return MENSAGEM_PADRAO
    }
    return MENSAGENS[tipoErro] ?? MENSAGEM_PADRAO
}