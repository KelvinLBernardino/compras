/**
 * Pede ao navegador armazenamento persistente, para que o Chrome não apague
 * o IndexedDB automaticamente quando faltar espaço no aparelho.
 * No Android/Chrome a concessão é automática para PWAs instalados ou sites
 * usados com frequência; caso contrário retorna false e tentamos de novo depois.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}

export interface StorageInfo {
  persisted: boolean
  usageBytes?: number
  quotaBytes?: number
}

export async function getStorageInfo(): Promise<StorageInfo> {
  const persisted = (await navigator.storage?.persisted?.()) ?? false
  const estimate = await navigator.storage?.estimate?.()
  return { persisted, usageBytes: estimate?.usage, quotaBytes: estimate?.quota }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`
}
