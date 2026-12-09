const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatBRL(cents) {
  return brl.format(cents / 100)
}

/** Converte o texto digitado num campo com máscara ("R$ 1.234,56", "123456") em centavos. */
export function parseBRLInput(text) {
  const digits = String(text ?? '').replace(/\D/g, '')
  return digits ? Number.parseInt(digits, 10) : 0
}
