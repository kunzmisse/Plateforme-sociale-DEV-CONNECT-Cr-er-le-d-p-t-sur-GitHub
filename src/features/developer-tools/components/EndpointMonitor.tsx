import { useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, Clock3, Plus, RefreshCw, Trash2 } from 'lucide-react'
import type { EndpointCheck } from '../types'

export default function EndpointMonitor() {
  const [url, setUrl] = useState('')
  const [checks, setChecks] = useState<EndpointCheck[]>([])
  const [formError, setFormError] = useState('')

  async function runCheck(id: string, target: string) {
    setChecks(current => current.map(item => item.id === id ? { ...item, status: 'checking', message: undefined } : item))
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 10000)
    const started = performance.now()
    try {
      const response = await fetch(target, { method: 'GET', cache: 'no-store', signal: controller.signal })
      setChecks(current => current.map(item => item.id === id ? { ...item, status: response.ok ? 'online' : 'error', statusCode: response.status, latency: Math.round(performance.now() - started), checkedAt: new Date().toISOString(), message: response.ok ? 'Réponse HTTP reçue' : 'Le serveur a répondu avec une erreur HTTP' } : item))
    } catch (error) {
      const message = error instanceof Error && error.name === 'AbortError' ? 'Délai dépassé (10 s)' : 'Échec de lecture : réseau ou CORS'
      setChecks(current => current.map(item => item.id === id ? { ...item, status: 'error', checkedAt: new Date().toISOString(), message } : item))
    } finally { window.clearTimeout(timeout) }
  }

  function addEndpoint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    try {
      const parsed = new URL(url.trim())
      if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error('Entre une URL HTTP(S) valide, sans identifiants.')
      if (checks.some(item => item.url === parsed.toString())) throw new Error('Cette URL est déjà dans la liste.')
      const id = crypto.randomUUID()
      const next = { id, url: parsed.toString(), status: 'idle' as const }
      setChecks(current => [...current, next])
      setUrl('')
      void runCheck(id, next.url)
    } catch (error) { setFormError(error instanceof Error ? error.message : 'URL invalide.') }
  }

  return <div className="dw-panel dw-monitor-panel">
    <div className="dw-panel-title"><div><span className="dw-kicker">DIAGNOSTIC HTTP</span><h2>Contrôle de disponibilité</h2><p>Effectue des tests manuels ponctuels sur des endpoints accessibles depuis ton navigateur.</p></div><span className="dw-count">{checks.length} URL</span></div>
    <form className="dw-monitor-form" onSubmit={addEndpoint}><input type="url" value={url} onChange={event => setUrl(event.target.value)} placeholder="https://api.exemple.com/health" aria-label="URL à tester" required/><button className="dw-button dw-button-primary" type="submit"><Plus size={15}/> Ajouter et tester</button></form>
    {formError && <p className="dw-alert" role="alert">{formError}</p>}
    <div className="dw-monitor-list">
      {checks.map(item => <article className="dw-monitor-item" key={item.id}><div className="dw-monitor-main"><span className={'dw-monitor-indicator ' + item.status}/><div><strong>{item.url}</strong><small>{item.message || 'En attente du premier contrôle'}{item.checkedAt ? ' · ' + new Date(item.checkedAt).toLocaleTimeString('fr-FR') : ''}</small></div></div><div className="dw-monitor-meta">{item.statusCode && <span className={item.statusCode < 400 ? 'dw-status success' : 'dw-status failure'}>{item.statusCode}</span>}{item.latency !== undefined && <span><Clock3 size={13}/>{item.latency} ms</span>}<button className="dw-icon-button" onClick={() => void runCheck(item.id, item.url)} disabled={item.status === 'checking'} aria-label="Relancer le contrôle"><RefreshCw size={15}/></button><button className="dw-icon-button danger" onClick={() => setChecks(current => current.filter(row => row.id !== item.id))} aria-label="Retirer l’URL"><Trash2 size={15}/></button></div></article>)}
      {checks.length === 0 && <div className="dw-empty-state"><Activity size={22}/><strong>Aucun endpoint surveillé</strong><small>Ajoute une URL pour effectuer un premier contrôle.</small></div>}
    </div>
    <p className="dw-security-note">Ce module n’est pas une surveillance continue. Une erreur CORS peut empêcher le navigateur de lire une réponse même si le serveur fonctionne. Pour du monitoring fiable, il faut un service serveur planifié.</p>
  </div>
}
