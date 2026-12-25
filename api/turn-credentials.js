export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0')
  res.setHeader('Vary', 'Authorization')

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Méthode non autorisée.' })
  }

  const authorization = req.headers.authorization || ''
  const accessToken = authorization.startsWith('Bearer ')
    ? authorization.slice(7).trim()
    : ''

  if (!accessToken) {
    return res.status(401).json({ error: 'Connexion requise.' })
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const turnixToken = process.env.TURNIX_API_TOKEN

  if (!supabaseUrl || !supabaseKey || !turnixToken) {
    return res.status(503).json({ error: 'Configuration du relais audio incomplète.' })
  }

  try {
    const authResponse = await fetch(supabaseUrl.replace(/\/$/, '') + '/auth/v1/user', {
      headers: {
        apikey: supabaseKey,
        Authorization: 'Bearer ' + accessToken
      }
    })

    if (!authResponse.ok) {
      return res.status(401).json({ error: 'Session invalide. Reconnecte-toi.' })
    }

    const authUser = await authResponse.json()
    if (!authUser || !authUser.id) {
      return res.status(401).json({ error: 'Session invalide. Reconnecte-toi.' })
    }

    const forwardedFor = req.headers['x-forwarded-for']
    const clientIp = (typeof forwardedFor === 'string' ? forwardedFor.split(',')[0] : '')
      .trim() || req.headers['x-real-ip'] || ''

    const turnixHeaders = {
      Authorization: 'Bearer ' + turnixToken,
      'Content-Type': 'application/json'
    }
    if (clientIp) turnixHeaders['X-TURN-CLIENT-IP'] = clientIp

    const turnixResponse = await fetch('https://turnix.io/api/v1/credentials/ice', {
      method: 'POST',
      headers: turnixHeaders,
      body: JSON.stringify({ ttl: 3600 })
    })

    if (!turnixResponse.ok) {
      return res.status(502).json({ error: 'Le service de relais audio ne répond pas correctement.' })
    }

    const turnixData = await turnixResponse.json()
    if (!Array.isArray(turnixData.iceServers) || turnixData.iceServers.length === 0) {
      return res.status(502).json({ error: 'Le service de relais audio a renvoyé une configuration invalide.' })
    }

    return res.status(200).json({
      iceServers: turnixData.iceServers,
      expiresAt: turnixData.expiresAt || null
    })
  } catch {
    return res.status(502).json({ error: 'Impossible de contacter le service de relais audio.' })
  }
}
