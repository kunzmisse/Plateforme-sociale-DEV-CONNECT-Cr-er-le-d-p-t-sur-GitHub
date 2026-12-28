import { useMemo, useState } from 'react'
import { Activity, BookOpen, Braces, Cloud, Code2, Copy, ExternalLink, Play, Plus, RefreshCw, Save, Trash2 } from 'lucide-react'

type Snippet = { id: string; title: string; language: string; code: string; createdAt: string }
type Monitor = { id: string; url: string; status: 'idle' | 'checking' | 'up' | 'down'; latency?: number; checkedAt?: string; error?: string }

const apiCatalog = [
  { name: 'JSONPlaceholder', category: 'Données de test', access: 'Sans clé', description: 'API REST de démonstration : utilisateurs, articles, commentaires et albums.', url: 'https://jsonplaceholder.typicode.com', docs: 'https://jsonplaceholder.typicode.com/guide/' , sample: "fetch('https://jsonplaceholder.typicode.com/posts/1').then(r => r.json()).then(console.log)" },
  { name: 'DummyJSON', category: 'Données de test', access: 'Sans clé', description: 'Produits, utilisateurs, recettes et authentification simulée pour prototyper.', url: 'https://dummyjson.com', docs: 'https://dummyjson.com/docs', sample: "fetch('https://dummyjson.com/products').then(r => r.json()).then(console.log)" },
  { name: 'Open-Meteo', category: 'Météo', access: 'Sans clé', description: 'Prévisions météo et données climatiques. Vérifie les conditions d’utilisation pour ton projet.', url: 'https://open-meteo.com', docs: 'https://open-meteo.com/en/docs', sample: "fetch('https://api.open-meteo.com/v1/forecast?latitude=48.85&longitude=2.35&current=temperature_2m').then(r => r.json()).then(console.log)" },
  { name: 'GitHub REST API', category: 'Développement', access: 'Public sans jeton (limité)', description: 'Consulte des dépôts, utilisateurs et événements publics GitHub.', url: 'https://api.github.com', docs: 'https://docs.github.com/en/rest', sample: "fetch('https://api.github.com/repos/facebook/react').then(r => r.json()).then(console.log)" },
]

const starterCode = `// Essaie JavaScript dans le bac à sable DEV CONNECT
const message = 'Hello, développeur 👋'
document.querySelector('#resultat').textContent = message
console.log('Le code fonctionne !')`

const starterHtml = `<main class="demo">
  <span class="tag">DEV CONNECT SANDBOX</span>
  <h1>Mon premier aperçu</h1>
  <p>Modifie le HTML, le CSS et le JavaScript puis clique sur Exécuter.</p>
  <button id="action">Clique ici</button>
  <p id="resultat">Le résultat apparaîtra ici.</p>
</main>`

const starterCss = `.demo { font-family: system-ui; color: #30251f; padding: 28px; }
h1 { color: #e77935; }
button { border: 0; border-radius: 9px; padding: 10px 15px; color: white; background: #e77935; cursor: pointer; }
.tag { color: #a45b2b; font-size: 11px; font-weight: 800; letter-spacing: 1px; }`

export default function DeveloperTools() {
  const [tab, setTab] = useState<'api' | 'sandbox' | 'hosting' | 'monitor' | 'snippets'>('api')
  const [html, setHtml] = useState(starterHtml)
  const [css, setCss] = useState(starterCss)
  const [js, setJs] = useState(starterCode)
  const [preview, setPreview] = useState('')
  const [snippetTitle, setSnippetTitle] = useState('')
  const [snippetCode, setSnippetCode] = useState('')
  const [snippetLanguage, setSnippetLanguage] = useState('javascript')
  const [snippets, setSnippets] = useState<Snippet[]>(() => {
    try { return JSON.parse(localStorage.getItem('dc-dev-snippets') || '[]') as Snippet[] } catch { return [] }
  })
  const [monitorUrl, setMonitorUrl] = useState('')
  const [monitors, setMonitors] = useState<Monitor[]>([])
  const [apiSearch, setApiSearch] = useState('')
  const [copied, setCopied] = useState('')

  const filteredApis = useMemo(() => apiCatalog.filter(api => (api.name + api.category + api.description).toLowerCase().includes(apiSearch.toLowerCase())), [apiSearch])

  function runPreview() {
    const safeHtml = html.replace(/<script[\\s\\S]*?<\\/script>/gi, '')
    const safeJs = js.replace(/<\\/script/gi, '<\\\\/script')
    setPreview(`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:16px;background:#fffdfa;color:#30251f}${css}</style></head><body>${safeHtml}<script>
      const originalLog = console.log; console.log = (...args) => { originalLog(...args) };
      try { ${safeJs} } catch (error) { document.body.insertAdjacentHTML('beforeend', '<pre style="color:#b42318;white-space:pre-wrap"></pre>'); document.querySelector('pre').textContent = error.message; }
    <\\/script></body></html>`)
  }

  async function copyText(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setCopied(label); window.setTimeout(() => setCopied(''), 1800) }
    catch { setCopied('Copie non autorisée par le navigateur') }
  }

  function saveSnippet() {
    if (!snippetTitle.trim() || !snippetCode.trim()) return
    const next = [{ id: crypto.randomUUID(), title: snippetTitle.trim(), language: snippetLanguage, code: snippetCode, createdAt: new Date().toISOString() }, ...snippets]
    setSnippets(next)
    localStorage.setItem('dc-dev-snippets', JSON.stringify(next))
    setSnippetTitle(''); setSnippetCode('')
  }

  function deleteSnippet(id: string) {
    const next = snippets.filter(item => item.id !== id)
    setSnippets(next); localStorage.setItem('dc-dev-snippets', JSON.stringify(next))
  }

  async function checkMonitor(id: string, url: string) {
    setMonitors(rows => rows.map(row => row.id === id ? { ...row, status: 'checking', error: undefined } : row))
    const started = performance.now()
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 9000)
    try {
      const response = await fetch(url, { method: 'GET', mode: 'cors', signal: controller.signal, cache: 'no-store' })
      const latency = Math.round(performance.now() - started)
      setMonitors(rows => rows.map(row => row.id === id ? { ...row, status: response.ok ? 'up' : 'down', latency, checkedAt: new Date().toISOString(), error: response.ok ? undefined : 'HTTP ' + response.status } : row))
    } catch (error) {
      const message = error instanceof Error && error.name === 'AbortError' ? 'Délai dépassé (9 s)' : 'Vérification bloquée (CORS, réseau ou URL inaccessible)'
      setMonitors(rows => rows.map(row => row.id === id ? { ...row, status: 'down', checkedAt: new Date().toISOString(), error: message } : row))
    } finally { window.clearTimeout(timeout) }
  }

  function addMonitor() {
    const raw = monitorUrl.trim()
    try {
      const parsed = new URL(raw)
      if (!['http:', 'https:'].includes(parsed.protocol)) return
      const id = crypto.randomUUID()
      const next = [...monitors, { id, url: parsed.toString(), status: 'idle' as const }]
      setMonitors(next); setMonitorUrl('')
      void checkMonitor(id, parsed.toString())
    } catch { /* URL invalide : on conserve le champ pour correction. */ }
  }

  const tabs = [
    { id: 'api' as const, label: 'API Hub', icon: BookOpen },
    { id: 'sandbox' as const, label: 'Code Sandbox', icon: Braces },
    { id: 'hosting' as const, label: 'Cloud Hosting', icon: Cloud },
    { id: 'monitor' as const, label: 'API Monitor', icon: Activity },
    { id: 'snippets' as const, label: 'Code Snippets', icon: Code2 },
  ]

  return <section className="dc-devtools">
    <header className="dc-devtools-hero">
      <div className="eyebrow"><Code2 size={14}/> ESPACE DÉVELOPPEURS</div>
      <h1>Developer <span>Tools.</span></h1>
      <p>Des outils pratiques pour apprendre, prototyper, tester et partager tes projets — réunis dans DEV CONNECT.</p>
      <div className="dc-devtools-highlights"><span>5 modules</span><span>Outils gratuits pour démarrer</span><span>Ajoutés sans toucher aux espaces existants</span></div>
    </header>
    <nav className="dc-devtools-tabs" aria-label="Outils développeurs">
      {tabs.map(item => { const Icon = item.icon; return <button key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}><Icon size={16}/>{item.label}</button> })}
    </nav>

    {tab === 'api' && <div className="dc-devtools-panel">
      <div className="dc-devtools-panel-heading"><div><h2>API Hub</h2><p>Un catalogue de services accessibles pour tester tes idées sans commencer par gérer des clés secrètes.</p></div><span className="dc-devtools-pill">4 API de départ</span></div>
      <input className="dc-devtools-input" value={apiSearch} onChange={e => setApiSearch(e.target.value)} placeholder="Rechercher une API, une catégorie…"/>
      <div className="dc-api-grid">{filteredApis.map(api => <article className="dc-api-card" key={api.name}>
        <div className="dc-api-card-top"><span className="dc-devtools-icon"><Braces size={18}/></span><span className="dc-devtools-pill">{api.access}</span></div>
        <h3>{api.name}</h3><small>{api.category}</small><p>{api.description}</p>
        <div className="dc-api-code"><code>{api.sample}</code><button onClick={() => void copyText(api.sample, api.name)} aria-label="Copier l’exemple"><Copy size={15}/></button></div>
        <div className="dc-devtools-links"><a href={api.docs} target="_blank" rel="noreferrer">Documentation <ExternalLink size={13}/></a><a href={api.url} target="_blank" rel="noreferrer">Site API <ExternalLink size={13}/></a></div>
      </article>)}</div>
      {copied && <p className="dc-devtools-feedback">{copied === 'Copie non autorisée par le navigateur' ? copied : 'Exemple copié.'}</p>}
      <p className="dc-devtools-note">Conseil sécurité : ne colle jamais une clé privée ou un secret d’API dans un dépôt public ni dans le code exécuté côté navigateur.</p>
    </div>}

    {tab === 'sandbox' && <div className="dc-devtools-panel">
      <div className="dc-devtools-panel-heading"><div><h2>Code Sandbox</h2><p>Un mini-atelier HTML, CSS et JavaScript avec aperçu isolé dans une iframe sandboxée.</p></div><button className="dc-devtools-primary" onClick={runPreview}><Play size={15}/> Exécuter</button></div>
      <div className="dc-sandbox-editors">
        <label>HTML<textarea spellCheck={false} value={html} onChange={e => setHtml(e.target.value)}/></label>
        <label>CSS<textarea spellCheck={false} value={css} onChange={e => setCss(e.target.value)}/></label>
        <label>JavaScript<textarea spellCheck={false} value={js} onChange={e => setJs(e.target.value)}/></label>
      </div>
      <div className="dc-sandbox-preview-heading"><strong>Aperçu</strong><span>Exécution locale isolée</span><button className="dc-devtools-secondary" onClick={() => {setHtml(starterHtml);setCss(starterCss);setJs(starterCode);setPreview('')}}>Réinitialiser</button></div>
      {preview ? <iframe className="dc-sandbox-frame" title="Aperçu du code" sandbox="allow-scripts" srcDoc={preview}/> : <div className="dc-sandbox-empty">L’aperçu apparaîtra ici après avoir cliqué sur Exécuter.</div>}
      <p className="dc-devtools-note">Le bac à sable n’a pas accès aux cookies, au stockage ni à l’application DEV CONNECT. N’exécute que du code que tu comprends.</p>
    </div>}

    {tab === 'hosting' && <div className="dc-devtools-panel">
      <div className="dc-devtools-panel-heading"><div><h2>Cloud Hosting</h2><p>Prépare le déploiement de tes projets et retrouve les plateformes avec une offre de démarrage.</p></div><span className="dc-devtools-pill">Connexion requise</span></div>
      <div className="dc-hosting-notice"><Cloud size={22}/><div><strong>Déploiement direct non activé</strong><p>Pour héberger des projets depuis DEV CONNECT, il faut connecter un fournisseur, définir des quotas et sécuriser les identifiants côté serveur. Aucun compte ni service payant n’est créé automatiquement.</p></div></div>
      <div className="dc-hosting-grid">
        <article><h3>Vercel</h3><p>Déploiement de sites front-end et applications web depuis Git.</p><a href="https://vercel.com/docs" target="_blank" rel="noreferrer">Documentation <ExternalLink size={13}/></a></article>
        <article><h3>Netlify</h3><p>Hébergement web, builds et prévisualisations de déploiement.</p><a href="https://docs.netlify.com/" target="_blank" rel="noreferrer">Documentation <ExternalLink size={13}/></a></article>
        <article><h3>GitHub Pages</h3><p>Publication de sites statiques directement depuis un dépôt GitHub.</p><a href="https://docs.github.com/pages" target="_blank" rel="noreferrer">Documentation <ExternalLink size={13}/></a></article>
      </div>
      <p className="dc-devtools-note">Les offres gratuites et leurs limites peuvent évoluer. Vérifie les conditions de chaque fournisseur avant de publier un projet.</p>
    </div>}

    {tab === 'monitor' && <div className="dc-devtools-panel">
      <div className="dc-devtools-panel-heading"><div><h2>API Monitor</h2><p>Teste ponctuellement une URL publique et mesure son temps de réponse depuis ton navigateur.</p></div><span className="dc-devtools-pill">Contrôle manuel</span></div>
      <form className="dc-monitor-add" onSubmit={e => {e.preventDefault();addMonitor()}}><input className="dc-devtools-input" type="url" required value={monitorUrl} onChange={e => setMonitorUrl(e.target.value)} placeholder="https://api.exemple.com/health"/><button className="dc-devtools-primary" type="submit"><Plus size={15}/> Ajouter et tester</button></form>
      <div className="dc-monitor-list">{monitors.map(item => <article key={item.id} className="dc-monitor-row"><div className="dc-monitor-status"><i className={item.status}/><div><strong>{item.url}</strong><small>{item.checkedAt ? 'Vérifié à ' + new Date(item.checkedAt).toLocaleTimeString('fr-FR') : 'Pas encore testé'}{item.error ? ' · ' + item.error : ''}</small></div></div><div className="dc-monitor-actions">{item.latency !== undefined && <b>{item.latency} ms</b>}<button className="dc-devtools-secondary" disabled={item.status === 'checking'} onClick={() => void checkMonitor(item.id, item.url)}><RefreshCw size={14}/> Tester</button><button className="dc-devtools-icon-button" aria-label="Retirer" onClick={() => setMonitors(rows => rows.filter(row => row.id !== item.id))}><Trash2 size={15}/></button></div></article>)}
      {monitors.length === 0 && <div className="dc-sandbox-empty">Ajoute une URL publique pour lancer un contrôle.</div>}</div>
      <p className="dc-devtools-note">Un navigateur peut bloquer les tests cross-origin (CORS). Ce contrôle ponctuel n’est pas une surveillance continue et ne garantit pas la disponibilité du service.</p>
    </div>}

    {tab === 'snippets' && <div className="dc-devtools-panel">
      <div className="dc-devtools-panel-heading"><div><h2>Code Snippets</h2><p>Conserve tes exemples de code dans ce navigateur et copie-les quand tu en as besoin.</p></div><span className="dc-devtools-pill">{snippets.length} extrait(s)</span></div>
      <div className="dc-snippet-form"><input className="dc-devtools-input" value={snippetTitle} onChange={e => setSnippetTitle(e.target.value)} placeholder="Nom de l’extrait"/><select value={snippetLanguage} onChange={e => setSnippetLanguage(e.target.value)}><option value="javascript">JavaScript</option><option value="typescript">TypeScript</option><option value="html">HTML</option><option value="css">CSS</option><option value="python">Python</option><option value="sql">SQL</option></select><textarea value={snippetCode} onChange={e => setSnippetCode(e.target.value)} placeholder="Colle ou écris ton code ici…" spellCheck={false}/><button className="dc-devtools-primary" disabled={!snippetTitle.trim() || !snippetCode.trim()} onClick={saveSnippet}><Save size={15}/> Enregistrer l’extrait</button></div>
      <div className="dc-snippet-list">{snippets.map(item => <article key={item.id}><div className="dc-snippet-heading"><div><strong>{item.title}</strong><small>{item.language} · {new Date(item.createdAt).toLocaleDateString('fr-FR')}</small></div><div><button className="dc-devtools-secondary" onClick={() => void copyText(item.code, item.title)}><Copy size={14}/> Copier</button><button className="dc-devtools-icon-button" aria-label="Supprimer l’extrait" onClick={() => deleteSnippet(item.id)}><Trash2 size={15}/></button></div></div><pre><code>{item.code}</code></pre></article>)}
      {snippets.length === 0 && <div className="dc-sandbox-empty">Aucun extrait enregistré. Ajoute ton premier snippet ci-dessus.</div>}</div>
      {copied && <p className="dc-devtools-feedback">{copied === 'Copie non autorisée par le navigateur' ? copied : 'Code copié.'}</p>}
      <p className="dc-devtools-note">Les extraits sont enregistrés localement dans ce navigateur, pas encore synchronisés entre appareils.</p>
    </div>}
  </section>
}
