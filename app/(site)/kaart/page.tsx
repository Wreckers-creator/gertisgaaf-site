import type { Metadata } from 'next'
import { Suspense } from 'react'
import { KaartPagina } from '@/components/kaart/kaart-pagina'
import CatalogusSectie from '@/components/kaart/catalogus-sectie'

export const metadata: Metadata = {
  title: 'GTA 6 kaart — GertisGaaf',
  description:
    'Interactieve kaart van Leonida met alle bevestigde GTA 6-locaties. Filter, zoek en vink af wat je gevonden hebt. Daaronder een doorzoekbare catalogus met Leonida-items waarvan de positie nog te verifiëren is.',
}

export default function KaartPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <KaartPagina />
      <CatalogusSectie />
    </Suspense>
  )
}
