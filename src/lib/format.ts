const dayMonth = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' })

/** "hoje", "ontem" ou "dd/mm". */
export function formatRelativeDay(timestamp: number, now = Date.now()): string {
  const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0)
  const diffDays = Math.round((startOfDay(now) - startOfDay(timestamp)) / 86_400_000)
  if (diffDays === 0) return 'hoje'
  if (diffDays === 1) return 'ontem'
  return dayMonth.format(timestamp)
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

const fullDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })

/** "dd/mm/aaaa". */
export function formatDate(timestamp: number): string {
  return fullDate.format(timestamp)
}
