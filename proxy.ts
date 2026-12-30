import { NextResponse, type NextRequest } from 'next/server'
import { isSessionValid, SESSION_COOKIE } from '@/lib/auth'

const PUBLIC_API = ['/api/community', '/api/game', '/api/auth/', '/api/cron/']

function isPublicApi(pathname: string) {
  return PUBLIC_API.some((p) => pathname === p || pathname.startsWith(p.endsWith('/') ? p : `${p}/`))
}

function isCrossSiteWrite(req: NextRequest) {
  if (req.method === 'GET' || req.method === 'HEAD') return false
  const origin = req.headers.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).host !== req.headers.get('host')
  } catch {
    return true
  }
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  const isApi = pathname.startsWith('/api/')

  if (isApi && isCrossSiteWrite(req)) {
    return NextResponse.json({ error: 'Verboden' }, { status: 403 })
  }
  if (isApi && isPublicApi(pathname)) return NextResponse.next()

  const ok = await isSessionValid(req.cookies.get(SESSION_COOKIE)?.value).catch(() => false)
  if (ok) return NextResponse.next()

  if (isApi) return NextResponse.json({ error: 'Log eerst in' }, { status: 401 })
  const login = new URL('/login', req.url)
  login.searchParams.set('next', `${pathname}${search}`)
  return NextResponse.redirect(login)
}

export const config = {
  matcher: ['/studio/:path*', '/api/:path*'],
}
