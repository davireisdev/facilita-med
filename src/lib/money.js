const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatBRL(cents) {
  return brl.format(cents / 100)
}

/** Converte o texto digitado num campo com máscara ("R$ 1.234,56", "123456") em centavos. */
export function parseBRLInput(text) {
  const digits = String(text ?? '').replace(/\D/g, '')
  return digits ? Number.parseInt(digits, 10) : 0
}

/** Limite de dígitos da máscara: até R$ 999.999.999,99. */
export const BRL_INPUT_MAX_DIGITS = 11

/**
 * Máscara de digitação em BRL: os dígitos entram pela direita como centavos
 * ("1" → "R$ 0,01", "1234" → "R$ 12,34"). Ignora o que não é dígito e devolve ""
 * quando não sobra valor, para o campo mostrar o placeholder.
 */
export function formatBRLInput(text) {
  const digits = String(text ?? '')
    .replace(/\D/g, '')
    .replace(/^0+/, '')
    .slice(0, BRL_INPUT_MAX_DIGITS)
  return digits ? formatBRL(Number.parseInt(digits, 10)) : ''
}
