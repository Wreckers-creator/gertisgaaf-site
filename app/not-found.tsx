import Link from 'next/link'

export default function NotFound() {
  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center', background: '#050816', color: '#fff' }}>
      <p style={{ color: '#22d3ee', fontWeight: 700, letterSpacing: 2 }}>404</p>
      <h1 style={{ fontSize: 40, margin: 0 }}>Deze pagina bestaat niet</h1>
      <p style={{ opacity: 0.8, maxWidth: 480 }}>De link klopt niet meer of de pagina is verhuisd. Ga terug naar home en doe gezellig mee.</p>
      <Link href="/" style={{ background: '#0ea5e9', color: '#fff', padding: '12px 24px', borderRadius: 999, fontWeight: 700, textDecoration: 'none' }}>Naar home</Link>
    </main>
  )
}
