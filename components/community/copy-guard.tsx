'use client'

import { useEffect } from 'react'

const EDITABLE = 'input, textarea, select, [contenteditable="true"]'

function isEditable(target: EventTarget | null) {
  return target instanceof Element && target.closest(EDITABLE) !== null
}

export function CopyGuard() {
  useEffect(() => {
    const block = (event: Event) => {
      if (!isEditable(event.target)) event.preventDefault()
    }
    const blockImageMenu = (event: Event) => {
      if (event.target instanceof HTMLImageElement) event.preventDefault()
    }

    document.documentElement.classList.add('copy-guard')
    document.addEventListener('copy', block)
    document.addEventListener('cut', block)
    document.addEventListener('selectstart', block)
    document.addEventListener('dragstart', block)
    document.addEventListener('contextmenu', blockImageMenu)

    return () => {
      document.documentElement.classList.remove('copy-guard')
      document.removeEventListener('copy', block)
      document.removeEventListener('cut', block)
      document.removeEventListener('selectstart', block)
      document.removeEventListener('dragstart', block)
      document.removeEventListener('contextmenu', blockImageMenu)
    }
  }, [])

  return null
}
