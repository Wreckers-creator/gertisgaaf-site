'use client'

import { useState } from 'react'
import { Loader2, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function LoginForm({ next }: { next: string }) {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const password = String(new FormData(e.currentTarget).get('password') ?? '')
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (res.ok) {
      window.location.assign(next)
      return
    }
    setError((await res.json().catch(() => null))?.error ?? 'Inloggen mislukt')
    setLoading(false)
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-sm font-bold">
          Wachtwoord
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          autoFocus
          className="h-12 text-base"
        />
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm">
          {error}
        </p>
      )}
      <Button type="submit" disabled={loading} className="h-12 text-base font-bold">
        {loading ? <Loader2 className="animate-spin" aria-hidden /> : <Lock aria-hidden />}
        Open de studio
      </Button>
    </form>
  )
}
