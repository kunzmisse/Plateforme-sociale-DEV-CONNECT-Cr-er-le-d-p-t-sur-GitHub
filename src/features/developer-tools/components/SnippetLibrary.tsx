import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Copy, Plus, Search, Trash2 } from 'lucide-react'
import { readSnippets, writeSnippets } from '../storage'
import type { CodeSnippet } from '../types'

const languages = ['typescript', 'javascript', 'tsx', 'jsx', 'html', 'css', 'python', 'sql', 'json', 'bash']

export default function SnippetLibrary() {
  const [snippets, setSnippets] = useState<CodeSnippet[]>(readSnippets)
  const [title, setTitle] = useState('')
  const [language, setLanguage] = useState('typescript')
  const [code, setCode] = useState('')
  const [query, setQuery] = useState('')
  const [feedback, setFeedback] = useState('')
  const visible = useMemo(() => snippets.filter(item => (item.title + item.language + item.code).toLowerCase().includes(query.toLowerCase())), [snippets, query])

  useEffect(() => {
    if (!writeSnippets(snippets)) setFeedback('Stockage indisponible ou saturé : cet extrait ne pourra pas être conservé.')
  }, [snippets])

  function addSnippet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || !code.trim()) return
    if (snippets.length >= 100) { setFeedback('Limite de 100 extraits atteinte. Supprime un ancien extrait.'); return }
    setSnippets(current => [{ id: crypto.randomUUID(), title: title.trim(), language, code, updatedAt: new Date().toISOString() }, ...current])
    setTitle(''); setCode(''); setFeedback('Extrait enregistré sur cet appareil.')
  }

  async function copySnippet(value: string) {
    try { await navigator.clipboard.writeText(value); setFeedback('Code copié dans le presse-papiers.') }
    catch { setFeedback('Le navigateur a refusé l’accès au presse-papiers.') }
  }

  function removeSnippet(id: string) { setSnippets(current => current.filter(item => item.id !== id)); setFeedback('Extrait supprimé.') }

  return <div className="dw-snippets-layout">
    <section className="dw-panel dw-snippet-form-panel">
      <div className="dw-panel-title"><div><span className="dw-kicker">BIBLIOTHÈQUE PERSONNELLE</span><h2>Nouvel extrait</h2><p>Garde tes commandes et morceaux de code à portée de main.</p></div></div>
      <form className="dw-snippet-form" onSubmit={addSnippet}>
        <label className="dw-field"><span>Nom de l’extrait</span><input value={title} onChange={event => setTitle(event.target.value)} placeholder="Ex. Fetch avec gestion d’erreur" maxLength={80} required/></label>
        <label className="dw-field"><span>Langage</span><select value={language} onChange={event => setLanguage(event.target.value)}>{languages.map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="dw-field"><span>Code</span><textarea value={code} onChange={event => setCode(event.target.value)} placeholder="Colle ton code ici…" spellCheck={false} maxLength={100000} required/></label>
        <button className="dw-button dw-button-primary" type="submit" disabled={!title.trim() || !code.trim()}><Plus size={15}/> Enregistrer l’extrait</button>
      </form>
      {feedback && <p className="dw-feedback" role="status">{feedback}</p>}
      <p className="dw-security-note">Stockage local à cet appareil : les extraits ne sont pas envoyés à Supabase et ne sont pas synchronisés entre appareils.</p>
    </section>
    <section className="dw-panel dw-snippet-list-panel">
      <div className="dw-panel-title"><div><span className="dw-kicker">COLLECTION</span><h2>Mes extraits</h2></div><span className="dw-count">{snippets.length} / 100</span></div>
      <label className="dw-search"><Search size={15}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Filtrer les extraits"/></label>
      <div className="dw-snippet-list">
        {visible.map(item => <article className="dw-snippet-card" key={item.id}><header><div><strong>{item.title}</strong><span>{item.language} · {new Date(item.updatedAt).toLocaleDateString('fr-FR')}</span></div><div><button className="dw-icon-button" onClick={() => void copySnippet(item.code)} aria-label="Copier l’extrait"><Copy size={15}/></button><button className="dw-icon-button danger" onClick={() => removeSnippet(item.id)} aria-label="Supprimer l’extrait"><Trash2 size={15}/></button></div></header><pre><code>{item.code}</code></pre></article>)}
        {visible.length === 0 && <div className="dw-empty-state"><span>{snippets.length ? 'Aucun résultat pour cette recherche.' : 'Ta bibliothèque est vide.'}</span><small>{snippets.length ? 'Essaie un autre terme.' : 'Enregistre ton premier extrait avec le formulaire.'}</small></div>}
      </div>
    </section>
  </div>
}
