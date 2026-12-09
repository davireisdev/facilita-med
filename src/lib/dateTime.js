const pad2 = (n) => String(n).padStart(2, '0')

/** Valor de um <input type="datetime-local"> ("2026-12-08T10:30") no fuso do aparelho. */
export function toDateTimeLocalValue(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

/** Lê o valor de um datetime-local como horário do aparelho. Vazio ou incompleto devolve null. */
export function parseDateTimeLocalValue(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value ?? '')
  if (!match) return null
  const [year, month, day, hours, minutes] = match.slice(1).map(Number)
  return new Date(year, month - 1, day, hours, minutes)
}

/** "08/12/2026 10:30" no fuso do aparelho. */
export function formatDateTimeBR(date) {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}
