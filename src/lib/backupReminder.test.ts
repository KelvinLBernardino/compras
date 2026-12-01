import { describe, expect, it } from 'vitest'
import { BACKUP_REMINDER_DAYS, backupReminder, describeDaysAgo } from './backupReminder'

const DAY = 86_400_000
const now = Date.UTC(2026, 11, 1, 12)

describe('lembrete de backup', () => {
  it('sem dados não lembra', () => {
    expect(backupReminder(undefined, false, now)).toBeUndefined()
  })

  it('com dados e nunca fez backup, lembra', () => {
    expect(backupReminder(undefined, true, now)).toMatch(/nenhum backup/)
  })

  it(`lembra só a partir de ${BACKUP_REMINDER_DAYS} dias`, () => {
    expect(backupReminder(now - (BACKUP_REMINDER_DAYS - 1) * DAY, true, now)).toBeUndefined()
    expect(backupReminder(now - BACKUP_REMINDER_DAYS * DAY, true, now)).toBe(
      `Último backup há ${BACKUP_REMINDER_DAYS} dias.`,
    )
  })

  it('descreve há quanto tempo', () => {
    expect(describeDaysAgo(now, now)).toBe('hoje')
    expect(describeDaysAgo(now - DAY, now)).toBe('ontem')
    expect(describeDaysAgo(now - 5 * DAY, now)).toBe('há 5 dias')
  })
})
