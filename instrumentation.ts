import { z } from 'zod'

// Visitors see validation errors directly, so default Zod messages must be Dutch.
export function register() {
  z.config(z.locales.nl())
}
