/** Tempo para o navegador começar o download antes de liberar a URL do Blob. */
const REVOKE_DELAY_MS = 10_000

/** Baixa um texto como arquivo, pelo link de download do navegador. */
export function downloadTextFile(fileName, text, mimeType) {
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}
