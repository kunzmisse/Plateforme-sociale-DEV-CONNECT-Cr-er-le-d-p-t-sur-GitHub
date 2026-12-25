import { useEffect, useState } from 'react'
import { Bookmark, Bell, Compass, ShieldCheck, FileText, Activity, UserRound, Plus, Trash2, ArrowUpRight, ImagePlus, Search, FolderHeart, Vote } from 'lucide-react'

type Draft = { id: string; body: string; updatedAt: string }
type Props = {
  onNavigate: (page: string) => void
  onUseDraft: (body: string) => void
  stats: { posts: number; likes: number; comments: number; following: number; saved: number }
}

const draftKey = 'dev-connect-drafts-v1'

export default function PersonalSpace({ onNavigate, onUseDraft, stats }: Props) {
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [body, setBody] = useState('')
  const [editing, setEditing] = useState<string | null>(null)

  useEffect(() => {
    try { setDrafts(JSON.parse(localStorage.getItem(draftKey) || '[]') as Draft[]) } catch { setDrafts([]) }
  }, [])

  function persist(next: Draft[]) {
    setDrafts(next)
    localStorage.setItem(draftKey, JSON.stringify(next))
  }
  function saveDraft() {
    const value = body.trim()
    if (!value) return
    const now = new Date().toISOString()
    const next = editing
      ? drafts.map(d => d.id === editing ? { ...d, body: value, updatedAt: now } : d)
      : [{ id: crypto.randomUUID(), body: value, updatedAt: now }, ...drafts]
    persist(next)
    setBody('')
    setEditing(null)
  }
  function editDraft(draft: Draft) { setBody(draft.body); setEditing(draft.id) }

  const shortcuts = [
    { label: 'Mon profil', detail: 'Présentation, bio et personnalisation', icon: UserRound, page: 'Mon profil' },
    { label: 'Découverte', detail: 'Membres et publications à explorer', icon: Compass, page: 'Explorer' },
    { label: 'Publications enregistrées', detail: 'Retrouver les contenus sauvegardés', icon: Bookmark, page: 'Enregistrés' },
    { label: 'Notifications', detail: 'Activité, réponses et annonces', icon: Bell, page: 'Notifications' },
    { label: 'Confidentialité', detail: 'Gérer les options de visibilité', icon: ShieldCheck, page: 'Confidentialité' },
    { label: 'Création', detail: 'Préparer et reprendre tes brouillons', icon: FileText, page: 'Création' },
    { label: 'Profil avancé', detail: 'Centres d’intérêt et galerie personnelle', icon: ImagePlus, page: 'Profil avancé' },
    { label: 'Découverte avancée', detail: 'Explorer les membres et leurs intérêts', icon: Search, page: 'Découverte avancée' },
    { label: 'Collections', detail: 'Organiser les publications enregistrées', icon: FolderHeart, page: 'Collections' },
    { label: 'Notifications avancées', detail: 'Consulter et marquer les alertes comme lues', icon: Bell, page: 'Notifications avancées' },
    { label: 'Confidentialité avancée', detail: 'Préférences et comptes bloqués', icon: ShieldCheck, page: 'Confidentialité avancée' },
    { label: 'Création avancée', detail: 'Créer et consulter des sondages', icon: Vote, page: 'Création avancée' },
    { label: 'Mon activité', detail: 'Consulter ton historique personnel', icon: Activity, page: 'Mon activité' },
  ]

  return <section className="right-card personal-space">
    <header className="personal-space-heading">
      <div className="eyebrow"><Activity size={14}/> TON ESPACE PERSONNEL</div>
      <h1>Mon <span>espace.</span></h1>
      <p>Retrouve tes outils dans des espaces séparés, sans tout regrouper sur le fil d’actualité.</p>
    </header>

    <div className="personal-stats">
      {[['Publications', stats.posts], ['J’aime reçus', stats.likes], ['Commentaires', stats.comments], ['Abonnements', stats.following], ['Enregistrés', stats.saved]].map(([label, value]) =>
        <article className="personal-stat" key={String(label)}><strong>{value}</strong><span>{label}</span></article>
      )}
    </div>

    <div className="personal-section">
      <div className="personal-section-title"><div><h2>Accès rapides</h2><p>Chaque outil ouvre son propre espace.</p></div></div>
      <div className="personal-shortcuts">
        {shortcuts.map(({ label, detail, icon: Icon, page }) => <button className="personal-shortcut" key={page} onClick={() => onNavigate(page)}>
          <span className="personal-shortcut-icon"><Icon size={19}/></span>
          <span className="personal-shortcut-copy"><strong>{label}</strong><small>{detail}</small></span>
          <ArrowUpRight size={17}/>
        </button>)}
      </div>
    </div>

    <div className="personal-section" id="dc-drafts">
      <div className="personal-section-title"><div><h2>Brouillons</h2><p>Ils sont conservés sur cet appareil jusqu’à leur reprise ou suppression.</p></div></div>
      <textarea className="personal-draft-input" value={body} onChange={e => setBody(e.target.value)} rows={4} maxLength={5000} placeholder="Prépare une publication sans la publier tout de suite…"/>
      <div className="personal-draft-actions"><small>{body.length}/5000 caractères</small><button className="publish-button" disabled={!body.trim()} onClick={saveDraft}>{editing ? 'Mettre à jour' : 'Enregistrer le brouillon'}</button></div>
      {drafts.length === 0 ? <p className="personal-empty">Aucun brouillon enregistré.</p> : <div className="personal-draft-list">
        {drafts.map(draft => <article className="personal-draft-card" key={draft.id}>
          <p>{draft.body}</p><small>Modifié le {new Date(draft.updatedAt).toLocaleString('fr-FR')}</small>
          <div><button className="follow-button" onClick={() => editDraft(draft)}>Modifier</button><button className="follow-button" onClick={() => { onUseDraft(draft.body); onNavigate('Accueil') }}>Reprendre dans le fil</button><button className="personal-delete" aria-label="Supprimer le brouillon" onClick={() => persist(drafts.filter(d => d.id !== draft.id))}><Trash2 size={15}/></button></div>
        </article>)}
      </div>}
      {editing && <button className="messages-text-action" onClick={() => { setEditing(null); setBody('') }}>Annuler la modification</button>}
    </div>
  </section>
}
