/** Depois de quantos dias sem backup o app passa a lembrar. */
export const BACKUP_REMINDER_DAYS = 14

const DAY = 86_400_000

export function daysSince(timestamp: number, now = Date.now()): number {
  return Math.floor((now - timestamp) / DAY)
}

/** Mensagem de lembrete, ou undefined se não precisa lembrar. */
export function backupReminder(lastBackupAt: number | undefined, hasData: boolean, now = Date.now()) {
  if (!hasData) return undefined
  if (lastBackupAt === undefined) return 'Você ainda não fez nenhum backup.'
  const days = daysSince(lastBackupAt, now)
  if (days < BACKUP_REMINDER_DAYS) return undefined
  return `Último backup há ${days} dias.`
}

/** "hoje", "ontem", "há N dias". */
export function describeDaysAgo(timestamp: number, now = Date.now()): string {
  const days = daysSince(timestamp, now)
  if (days <= 0) return 'hoje'
  if (days === 1) return 'ontem'
  return `há ${days} dias`
}
