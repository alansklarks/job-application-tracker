import { useEffect } from 'react'

let lockCount = 0

/** Locks page scrolling while any overlay is mounted. */
export function useLockBodyScroll(): void {
  useEffect(() => {
    lockCount += 1
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      lockCount -= 1
      if (lockCount === 0) {
        document.body.style.overflow = previousOverflow
      }
    }
  }, [])
}
