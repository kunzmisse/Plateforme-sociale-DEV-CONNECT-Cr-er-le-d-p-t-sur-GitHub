import { useMemo, useState } from 'react'
import { ArrowUpRight, Check, Clock3, Copy, Play, Search, X } from 'lucide-react'
import { apiCatalog } from '../catalog'
import type { ApiResponse } from '../types'

const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

export default function ApiExplorer() {
  const [query, setQuery] = useState('')
  const [url, setUrl] = useState<string>(apiCatalog[0].url)
  const [method, setMethod] = useState<string>('GET')
  const [headersText, setHeadersText] = useState('{
  "Accept": "application/json"
}')
  const [body, setBody] = useState('{
  "title": "Mon nouvel article",
  "body": "Contenu de démonstration",
  "userId": 1
}')
  const [response, setResponse] = useState<ApiResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const filtered = useMemo(() => apiCatalog.filter(item => (item.name + item.category + item.description).toLowerCase().includes(query.toLowerCase())), [query])

  function chooseExample(item: typeof apiCatalog[number]) {
    setUrl(item.url)
    setMethod(item.method)
    setResponse(null)
    setError('')
  }

  async function sendRequest() {
    let target: URL
    let headers: Record<string, string>
    try {
      target = new URL(url)
      if (!['https:', 'http:'].includes(target.protocol) || target.username || target.password) throw new Error('Utilise une URL HTTP(S) valide, sans identifiants intégrés.')
      const parsedHeaders: unknown = JSON.parse(headersText || '{}')
      if (!parsedHeaders || Array.isArray(parsedHeaders) || typeof parsedHeaders !== 'object') throw new Error('Les en-têtes doivent être un objet JSON.')
      if (Object.values(parsedHeaders).some(value => typeof value !== 'string')) throw new Error('Chaque valeur d’en-tête doit être du texte.')
      headers = parsedHeaders as Record<string, string>
      if (method !== 'GET' && method !== 'DELETE' && body.trim()) {
        JSON.parse(body)
        if (!Object.keys(headers).some(key => key.toLowerCase() === 'content-type')) headers['Content-Type'] = 'application/json'
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Paramètres de requête invalides.')
      return
    }

    setBusy(true)
    setError('')
    setResponse(null)
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 15000)
    const started = performance.now()
    try {
      const result = await fetch(target.toString(), {
        method,
        headers,
        ...(method !== 'GET' && method !== 'DELETE' && body.trim() ? { body } : {}),
        signal: controller.signal,
      })
      const raw = await result.text()
      let formatted = raw
      let isJson = false
      try { formatted = JSON.stringify(JSON.parse(raw), null, 2); isJson = true } catch { /* réponse texte */ }
      const responseHeaders: Record<string, string> = {}
      result.headers.forEach((value, key) => { responseHeaders[key] = value })
      setResponse({ status: result.status, statusText: result.statusText, duration: Math.round(performance.now() - started), body: formatted, headers: responseHeaders, isJson })
    } catch (reason) {
      setError(reason instanceof Error && reason.name === 'AbortError'
        ? 'La requête a dépassé le délai de 15 secondes.'
        : 'La requête n’a pas abouti. Vérifie l’URL, le réseau et les règles CORS du serveur.')
    } finally {
      window.clearTimeout(timeout)
      setBusy(false)
    }
  }

  async function copyResponse() {
    if (!response) return
    try { await navigator.clipboard.writeText(response.body); setCopied(true); window.setTimeout(() => setCopied(false), 1600) } catch { setError('Le navigateur a refusé l’accès au presse-papiers.') }
  }

  return <div className="dw-grid dw-api-layout">
    <aside className="dw-panel dw-api-catalog">
      <div className="dw-panel-title"><div><span className="dw-kicker">CATALOGUE</span><h2>APIs de départ</h2></div><span className="dw-count">{filtered.length}</span></div>
      <label className="dw-search"><Search size={15}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Rechercher une API"/></label>
      <div className="dw-api-list">
        {filtered.map(item => <button key={item.id} className={url === item.url ? 'dw-api-choice selected' : 'dw-api-choice'} onClick={() => chooseExample(item)}>
          <span className="dw-api-symbol">{item.name.slice(0, 1)}</span><span className="dw-api-choice-copy"><strong>{item.name}</strong><small>{item.category}</small></span><ArrowUpRight size={15}/>
        </button>)}
        {filtered.length === 0 && <p className="dw-empty-small">Aucune API ne correspond à cette recherche.</p>}
      </div>
      <p className="dw-muted-note">Sélectionne une API pour préremplir la requête, puis lance-la dans l’explorateur.</p>
    </aside>

    <section className="dw-panel dw-request-panel">
      <div className="dw-panel-title"><div><span className="dw-kicker">HTTP CLIENT</span><h2>Explorateur de requêtes</h2></div><span className="dw-live-label"><i/> Prêt</span></div>
      <div className="dw-request-bar"><select aria-label="Méthode HTTP" value={method} onChange={event => setMethod(event.target.value)}>{methods.map(value => <option key={value}>{value}</option>)}</select><input aria-label="URL de la requête" value={url} onChange={event => setUrl(event.target.value)} placeholder="https://api.exemple.com/v1/resource"/><button className="dw-button dw-button-primary" onClick={() => void sendRequest()} disabled={busy || !url.trim()}>{busy ? <span className="dw-spinner"/> : <Play size={15}/>} {busy ? 'Envoi…' : 'Envoyer'}</button></div>
      <div className="dw-editor-grid">
        <label className="dw-field"><span>En-têtes <small>JSON</small></span><textarea value={headersText} onChange={event => setHeadersText(event.target.value)} spellCheck={false}/></label>
        {method !== 'GET' && method !== 'DELETE' && <label className="dw-field"><span>Corps de la requête <small>JSON</small></span><textarea value={body} onChange={event => setBody(event.target.value)} spellCheck={false}/></label>}
      </div>
      {error && <div className="dw-alert" role="alert"><X size={16}/>{error}</div>}
      <div className="dw-response">
        <div className="dw-response-head"><div><span className="dw-kicker">RÉSULTAT</span><h3>Réponse serveur</h3></div>{response && <div className="dw-response-meta"><span className={response.status < 400 ? 'dw-status success' : 'dw-status failure'}>{response.status} {response.statusText}</span><span><Clock3 size={13}/>{response.duration} ms</span><button className="dw-icon-button" onClick={() => void copyResponse()} aria-label="Copier la réponse">{copied ? <Check size={15}/> : <Copy size={15}/>}</button></div>}</div>
        {response ? <><pre className="dw-code-output"><code>{response.body || 'Réponse vide'}</code></pre><details className="dw-headers"><summary>En-têtes de réponse</summary><pre>{JSON.stringify(response.headers, null, 2)}</pre></details></> : <div className="dw-response-empty">{busy ? <><span className="dw-spinner"/> Requête en cours…</> : 'La réponse HTTP apparaîtra ici après l’envoi.'}</div>}
      </div>
      <p className="dw-security-note">Les requêtes partent directement de ton navigateur. N’ajoute jamais de secret de production ici : les règles CORS du serveur peuvent empêcher la lecture de la réponse.</p>
    </section>
  </div>
}
