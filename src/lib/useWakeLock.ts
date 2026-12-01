import { useEffect } from 'react'

/**
 * Mantém a tela ligada enquanto o componente estiver montado.
 * O navegador solta o bloqueio quando o app vai para segundo plano,
 * então pedimos de novo ao voltar. Sem suporte, não faz nada.
 */
export function useWakeLock(enabled = true) {
  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return
    let sentinel: WakeLockSentinel | undefined
    let cancelled = false

    async function request() {
      try {
        const s = await navigator.wakeLock.request('screen')
        if (cancelled) void s.release()
        else sentinel = s
      } catch {
        // Ex.: bateria fraca ou página não visível — ignora.
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') void request()
    }

    void request()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      void sentinel?.release()
    }
  }, [enabled])
}
