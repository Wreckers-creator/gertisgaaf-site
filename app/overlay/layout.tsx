import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Overlay',
  robots: { index: false, follow: false },
}

export default function OverlayLayout({ children }: { children: React.ReactNode }) {
  return children
}
