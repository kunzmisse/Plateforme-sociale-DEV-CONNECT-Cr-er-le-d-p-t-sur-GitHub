import { useMemo, useState } from 'react'
import {
  Bell, Bookmark, Compass, Home, ImagePlus, MessageCircle, MoreHorizontal,
  Play, Plus, Search, Send, Settings2, Sparkles, ThumbsUp, Users, Video,
  X, Heart, Hash, Menu, Radio, Smile, Globe2
} from 'lucide-react'

type Post = {
  id: number
  name: string
  handle: string
  avatar: string
  time: string
  text: string
  tags: string[]
  image?: string
  likes: number
  comments: number
  accent: string
  liked?: boolean
}

const initialPosts: Post[] = [
  {
    id: 1, name: 'Lina Moreau', handle: '@linacreates', avatar: 'LM', time: '12 min',
    text: 'Je travaille sur une nouvelle identité visuelle pour un projet qui me tient à cœur. Le défi : mélanger une direction très minimaliste avec des couleurs qui ont du caractère. Vous partiriez sur quelle piste ? ✨',
    tags: ['design', 'creativecoding'], image: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=1200&q=85',
    likes: 128, comments: 24, accent: 'coral'
  },
  {
    id: 2, name: 'Adam Chen', handle: '@adam.builds', avatar: 'AC', time: '38 min',
    text: 'Petit rappel : les meilleurs projets commencent souvent par une version imparfaite. Publiez, échangez, améliorez. C’est comme ça qu’on progresse ensemble. 🚀',
    tags: ['buildinpublic', 'community'], likes: 86, comments: 13, accent: 'blue'
  },
  {
    id: 3, name: 'Maya Diallo', handle: '@mayamakes', avatar: 'MD', time: '1 h',
    text: 'Moodboard du jour : lumière douce, formes organiques et beaucoup de textures. Je vous partage bientôt les coulisses du processus.',
    tags: ['inspiration', 'visualdesign'], image: 'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1200&q=85',
    likes: 204, comments: 31, accent: 'violet'
  },
]

const suggestions = [
  { name: 'Studio Pixel', handle: '@studiopixel', initials: 'SP', color: 'lavender', note: 'Design & création' },
  { name: 'Noah Martin', handle: '@noah.codes', initials: 'NM', color: 'mint', note: 'Développeur frontend' },
  { name: 'Collectif Créatif', handle: '@collectif.creatif', initials: 'CC', color: 'peach', note: 'Communauté' },
]

const stories = [
  { name: 'Votre story', initials: '+', tone: 'add' },
  { name: 'Lina', initials: 'LM', tone: 'pink' },
  { name: 'Noah', initials: 'NM', tone: 'blue' },
  { name: 'Maya', initials: 'MD', tone: 'purple' },
  { name: 'Studio', initials: 'SP', tone: 'orange' },
  { name: 'Adam', initials: 'AC', tone: 'green' },
]

function Avatar({ initials, tone = 'orange', small = false }: { initials: string; tone?: string; small?: boolean }) {
  return <div className={`avatar ${tone} ${small ? 'avatar-small' : ''}`}>{initials}</div>
}

export default function App() {
  const [posts, setPosts] = useState(initialPosts)
  const [draft, setDraft] = useState('')
  const [activeNav, setActiveNav] = useState('Accueil')
  const [following, setFollowing] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [notice, setNotice] = useState('')

  const filteredPosts = useMemo(() => posts.filter(post =>
    `${post.name} ${post.text} ${post.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase())
  ), [posts, query])

  function publishPost() {
    if (!draft.trim()) return
    setPosts([{ id: Date.now(), name: 'Vous', handle: '@vous', avatar: 'VO', time: 'à l’instant', text: draft.trim(), tags: [], likes: 0, comments: 0, accent: 'coral' }, ...posts])
    setDraft('')
    setNotice('Votre publication a été ajoutée au fil.')
    window.setTimeout(() => setNotice(''), 2800)
  }

  function toggleLike(id: number) {
    setPosts(current => current.map(post => post.id === id
      ? { ...post, liked: !post.liked, likes: post.likes + (post.liked ? -1 : 1) }
      : post))
  }

  const navItems = [
    { label: 'Accueil', icon: Home },
    { label: 'Explorer', icon: Compass },
    { label: 'Messages', icon: MessageCircle, count: '3' },
    { label: 'Communautés', icon: Users },
    { label: 'Vidéos', icon: Play },
    { label: 'En direct', icon: Radio },
    { label: 'Enregistrés', icon: Bookmark },
  ]

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="mobile-menu icon-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Ouvrir le menu"><Menu size={21} /></button>
        <a className="brand" href="#" onClick={() => setActiveNav('Accueil')}>
          <span className="brand-mark"><span /><span /><span /></span>
          <span>DEV<span className="brand-light">CONNECT</span></span>
        </a>
        <div className="top-search"><Search size={18} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher une idée, un créateur, un sujet..." /><kbd>⌘ K</kbd></div>
        <div className="top-actions">
          <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotice('Vous êtes à jour !')}><Bell size={20} /><i /></button>
          <button className="top-create" onClick={() => document.getElementById('composer')?.focus()}><Plus size={17} /> Créer</button>
          <Avatar initials="VO" tone="violet" small />
        </div>
      </header>

      <div className="layout">
        <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
          <div className="profile-mini">
            <Avatar initials="VO" tone="violet" />
            <div><strong>Votre espace</strong><span>@votre.profil</span></div>
            <button className="icon-button subtle"><MoreHorizontal size={19} /></button>
          </div>
          <div className="side-label">MENU PRINCIPAL</div>
          <nav className="main-nav">
            {navItems.map(({ label, icon: Icon, count }) => <button key={label} className={activeNav === label ? 'nav-item active' : 'nav-item'} onClick={() => { setActiveNav(label); setMobileMenu(false); if (label !== 'Accueil') setNotice(`${label} arrive dans les prochaines étapes.`) }}><Icon size={19} /><span>{label}</span>{count && <b>{count}</b>}</button>)}
          </nav>
          <div className="side-label topics-label">VOS SUJETS</div>
          <div className="topic-list"><button><i className="topic-dot dot-orange" /> Design</button><button><i className="topic-dot dot-blue" /> Développement</button><button><i className="topic-dot dot-purple" /> Entrepreneuriat</button><button><i className="topic-dot dot-green" /> Inspiration</button></div>
          <div className="sidebar-bottom"><button className="nav-item"><Settings2 size={19} /><span>Paramètres</span></button><div className="sidebar-promo"><Sparkles size={18} /><strong>Les idées grandissent ensemble.</strong><p>Un espace pour partager, apprendre et créer.</p><span>DEV CONNECT · 2026</span></div></div>
        </aside>

        <main className="feed-column">
          <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14} /> VOTRE ESPACE CRÉATIF</div><h1>Le fil des <span>idées.</span></h1><p>Découvrez ce que la communauté imagine aujourd’hui.</p></div><button className="filter-button"><Globe2 size={16} /> Pour vous <span>⌄</span></button></div>

          <section className="stories-card">
            <div className="section-heading"><div><strong>Les stories</strong><span>Les instants de la communauté</span></div><button onClick={() => setNotice('La création de stories sera activée avec les comptes et le stockage média.')}>Voir tout <span>→</span></button></div>
            <div className="stories-row">{stories.map((story, i) => <button className="story" key={story.name} onClick={() => setNotice(i === 0 ? 'La création de stories arrive avec le module média.' : `Story de ${story.name} bientôt disponible.`)}><div className={`story-ring ${story.tone}`}><div>{story.initials}</div></div><span>{story.name}</span></button>)}</div>
          </section>

          <section className="composer-card">
            <div className="composer-top"><Avatar initials="VO" tone="violet" /><textarea id="composer" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Une idée à partager avec la communauté ?" rows={2} /></div>
            <div className="composer-bottom"><div className="composer-tools"><button onClick={() => setNotice('L’ajout de photos sera connecté au stockage média.')}><ImagePlus size={17} /> Photo</button><button onClick={() => setNotice('La publication vidéo arrive dans le module média.')}><Video size={17} /> Vidéo</button><button onClick={() => setNotice('Les sujets peuvent être ajoutés à vos publications.')}><Hash size={17} /> Sujet</button></div><button className="publish-button" onClick={publishPost} disabled={!draft.trim()}><Send size={15} /> Publier</button></div>
          </section>

          <div className="feed-tabs"><button className="selected">Pour vous <i /></button><button onClick={() => setNotice('Le fil Abonnements sera personnalisé après connexion.')}>Abonnements</button><button onClick={() => setNotice('Les tendances arrivent bientôt.')}>Tendances <Sparkles size={13} /></button></div>

          <div className="posts-list">{filteredPosts.length === 0 ? <div className="empty-state">Aucune publication ne correspond à cette recherche.</div> : filteredPosts.map(post => <article className="post-card" key={post.id}>
            <div className="post-head"><Avatar initials={post.avatar} tone={post.accent === 'blue' ? 'blue' : post.accent === 'violet' ? 'violet' : 'orange'} /><div className="post-author"><strong>{post.name} <span className="verified">✦</span></strong><span>{post.handle} · {post.time}</span></div><button className="icon-button subtle more-button" aria-label="Plus d'options" onClick={() => setNotice('Les options de publication seront bientôt disponibles.')}><MoreHorizontal size={20} /></button></div>
            <p className="post-copy">{post.text}</p>
            {post.tags.length > 0 && <div className="post-tags">{post.tags.map(tag => <button key={tag} onClick={() => setQuery(tag)}>#{tag}</button>)}</div>}
            {post.image && <img className="post-image" src={post.image} alt="Visuel partagé par la communauté" />}
            <div className="post-actions"><button className={post.liked ? 'liked' : ''} onClick={() => toggleLike(post.id)}><Heart size={18} fill={post.liked ? 'currentColor' : 'none'} /> {post.likes}</button><button onClick={() => setNotice('Les commentaires seront reliés à votre compte lors de la mise en place du backend.')}><MessageCircle size={18} /> {post.comments}</button><button onClick={() => setNotice('Partage bientôt disponible.')}><Send size={17} /> Partager</button><button className="save-action" onClick={() => setNotice('Publication enregistrée dans vos favoris (aperçu local).')}><Bookmark size={18} /></button></div>
          </article>)}</div>
          <div className="feed-end"><Sparkles size={16} /> Vous êtes au début de votre découverte.</div>
        </main>

        <aside className="right-column">
          <section className="right-card welcome-card"><div className="welcome-art"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><span>dc.</span><Sparkles className="art-spark" size={20} /></div><div className="welcome-copy"><span className="eyebrow">BIENVENUE DANS LE MOUVEMENT</span><h2>Les idées n’ont pas de limites.</h2><p>Connectez-vous aux personnes qui vous inspirent et faites grandir vos projets.</p><button onClick={() => setNotice('La création de compte sera activée avec Supabase Auth.')}>Découvrir DEV CONNECT <span>→</span></button></div></section>
          <section className="right-card suggestions-card"><div className="section-heading"><div><strong>À découvrir</strong><span>Des profils à rencontrer</span></div><button onClick={() => setNotice('La découverte de profils sera bientôt personnalisée.')}>Tout voir</button></div>{suggestions.map(person => <div className="suggestion" key={person.handle}><Avatar initials={person.initials} tone={person.color} small /><div className="suggestion-info"><strong>{person.name}</strong><span>{person.note}</span></div><button className={following.includes(person.handle) ? 'follow-button following' : 'follow-button'} onClick={() => setFollowing(current => current.includes(person.handle) ? current.filter(x => x !== person.handle) : [...current, person.handle])}>{following.includes(person.handle) ? '✓' : <Plus size={16} />}</button></div>)}</section>
          <section className="right-card trending-card"><div className="section-heading"><div><strong>Sujets du moment</strong><span>Ce qui anime la communauté</span></div><Sparkles size={17} /></div>{[['#BuildInPublic','2,4 k publications'],['#DesignInspiration','1,8 k publications'],['#DevLife','986 publications']].map(([tag, count], i) => <button className="trend" key={tag} onClick={() => setQuery(tag.slice(1))}><span className="trend-number">0{i + 1}</span><span><strong>{tag}</strong><small>{count}</small></span><MoreHorizontal size={18} /></button>)}</section>
          <footer className="right-footer"><span>À propos</span><span>Confidentialité</span><span>Règles</span><span>Aide</span><p>© 2026 DEV CONNECT · Fait pour créer ensemble.</p></footer>
        </aside>
      </div>
      {notice && <div className="toast"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Fermer"><X size={16} /></button></div>}
      <nav className="mobile-bottom-nav">{[{ icon: Home, label: 'Accueil' }, { icon: Compass, label: 'Explorer' }, { icon: Plus, label: 'Créer' }, { icon: MessageCircle, label: 'Messages' }, { icon: Users, label: 'Communauté' }].map(({ icon: Icon, label }) => <button key={label} className={activeNav === label ? 'active' : ''} onClick={() => { if (label === 'Créer') document.getElementById('composer')?.focus(); else setActiveNav(label) }}><Icon size={20} /><span>{label}</span></button>)}</nav>
    </div>
  )
}
