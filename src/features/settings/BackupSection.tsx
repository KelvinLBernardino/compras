import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import {
  BackupError,
  backupFileName,
  createBackup,
  getLastBackupAt,
  markBackupDone,
  parseBackup,
  restoreBackup,
  summarizeBackup,
} from '../../db/backup'
import { describeDaysAgo } from '../../lib/backupReminder'
import { formatDate, pluralize } from '../../lib/format'
import { canShareFiles, downloadFile, shareFile, type ShareOutcome } from '../../lib/share'
import { formatBytes, getStorageInfo, type StorageInfo } from '../../lib/storage'

interface Status {
  text: string
  kind: 'ok' | 'error'
}

export function BackupSection() {
  const lastBackupAt = useLiveQuery(() => getLastBackupAt().then((v) => v ?? null))
  const [status, setStatus] = useState<Status>()
  const [busy, setBusy] = useState(false)
  const [storage, setStorage] = useState<StorageInfo>()
  const fileInput = useRef<HTMLInputElement>(null)
  const shareSupported = canShareFiles()

  useEffect(() => {
    void getStorageInfo().then(setStorage)
  }, [lastBackupAt])

  async function handleExport(method: 'share' | 'download') {
    setBusy(true)
    setStatus(undefined)
    try {
      const backup = await createBackup()
      const name = backupFileName()
      const content = JSON.stringify(backup, null, 1)
      const outcome: ShareOutcome =
        method === 'share' ? await shareFile(name, content) : downloadFile(name, content)
      if (outcome === 'cancelled') return
      await markBackupDone(backup.exportedAt)
      setStatus({
        text: outcome === 'shared' ? 'Backup compartilhado.' : `Backup salvo em Downloads (${name}).`,
        kind: 'ok',
      })
    } catch (e) {
      setStatus({ text: `Não foi possível exportar: ${(e as Error).message}`, kind: 'error' })
    } finally {
      setBusy(false)
    }
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!file) return
    setStatus(undefined)
    try {
      const backup = parseBackup(await file.text())
      const s = summarizeBackup(backup)
      const message =
        `Restaurar o backup de ${formatDate(backup.exportedAt)}?\n\n` +
        `${pluralize(s.activeLists, 'lista ativa', 'listas ativas')}, ` +
        `${pluralize(s.archivedLists, 'compra anterior', 'compras anteriores')}, ` +
        `${pluralize(s.items, 'item', 'itens')}.\n\n` +
        'ATENÇÃO: todos os dados atuais serão substituídos.'
      if (!confirm(message)) return
      setBusy(true)
      await restoreBackup(backup)
      setStatus({ text: `Backup de ${formatDate(backup.exportedAt)} restaurado.`, kind: 'ok' })
    } catch (err) {
      const text = err instanceof BackupError ? err.message : `Erro ao restaurar: ${(err as Error).message}`
      setStatus({ text, kind: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="section" id="backup">
      <h2 className="section__title">Backup</h2>
      <p className="section__hint">
        Seus dados ficam só neste celular. Se limpar os dados do navegador ou desinstalar o app, eles somem —
        guarde um backup no Drive, e-mail ou WhatsApp.
      </p>

      {lastBackupAt !== undefined && (
        <p className="notice">
          {lastBackupAt === null
            ? 'Nenhum backup feito ainda.'
            : `Último backup: ${formatDate(lastBackupAt)} (${describeDaysAgo(lastBackupAt)}).`}
        </p>
      )}

      <div className="stack">
        {shareSupported && (
          <button className="btn btn--primary btn--block" onClick={() => handleExport('share')} disabled={busy}>
            Compartilhar backup…
          </button>
        )}
        <button
          className={`btn btn--block${shareSupported ? '' : ' btn--primary'}`}
          onClick={() => handleExport('download')}
          disabled={busy}
        >
          Salvar backup no aparelho
        </button>
        <button className="btn btn--block" onClick={() => fileInput.current?.click()} disabled={busy}>
          Restaurar backup…
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          onChange={handleFile}
          hidden
          aria-label="Arquivo de backup"
        />
      </div>

      {status && (
        <p className={`status status--${status.kind}`} role={status.kind === 'error' ? 'alert' : 'status'}>
          {status.text}
        </p>
      )}

      {storage && (
        <p className="section__hint section__hint--small">
          Armazenamento protegido contra limpeza automática: {storage.persisted ? 'sim' : 'não'}
          {storage.usageBytes !== undefined && ` · espaço usado: ${formatBytes(storage.usageBytes)}`}
        </p>
      )}
    </section>
  )
}
