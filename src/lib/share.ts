export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled'

function makeFile(fileName: string, content: string) {
  return new File([content], fileName, { type: 'application/json' })
}

export function canShareFiles(): boolean {
  try {
    return !!navigator.canShare?.({ files: [makeFile('teste.json', '{}')] })
  } catch {
    return false
  }
}

/** Abre o menu de compartilhamento do Android (Drive, WhatsApp, e-mail…). */
export async function shareFile(fileName: string, content: string): Promise<ShareOutcome> {
  try {
    await navigator.share({ files: [makeFile(fileName, content)], title: fileName })
    return 'shared'
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
    throw e
  }
}

/** Salva o arquivo na pasta de downloads do aparelho. */
export function downloadFile(fileName: string, content: string): ShareOutcome {
  const url = URL.createObjectURL(makeFile(fileName, content))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}
