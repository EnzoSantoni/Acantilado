import { error, ok } from '../lib/respuestas.js'

/** GET /api/salud: comprueba que /api/* responde. No toca la base. */
export default async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return error(405, 'Método no permitido.', { Allow: 'GET, HEAD' })
  }
  return ok({ ok: true })
}

export const config = { path: '/api/salud' }
