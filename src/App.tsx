import { useEffect, useRef, useState } from 'react'
import {
  Bell, Bookmark, Compass, Home, ImagePlus, MessageCircle, MoreHorizontal,
  Play, Plus, Search, Send, Settings2, Sparkles, Users, Video,
  X, Heart, Hash, Menu, Radio, Globe2, LogOut, ShieldCheck
} from 'lucide-react'
import { supabase } from './lib/supabase'
import type { User } from '@supabase/supabase-js'

type Profile = { id: string; username: string | null; display_name: string; bio?: string; avatar_path?: string | null }
type Post = {
  id: string; user_id: string; caption: string; media_type: 'text' | 'image' | 'video';
  media_path: string | null; created_at: string; profile?: Profile;
  mediaUrl?: string; likes: number; comments: number; liked: boolean
}

function Avatar({ initials, tone = 'orange', small = false }: { initials: string; tone?: string; small?: boolean }) {
  return <div className={`avatar ${tone} ${small ? 'avatar-small' : ''}`}>{initials}</div>
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [posts, setPosts] = useState<Post[]>([])
  const [draft, setDraft] = useState('')
  const [activeNav, setActiveNav] = useState('Accueil')
  const [query, setQuery] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [notice, setNotice] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [commentsFor, setCommentsFor] = useState<string | null>(null)
  const [comments, setComments] = useState<Record<string, Array<{id:string;body:string;user_id:string}>>>({})
  const [following, setFollowing] = useState<string[]>([])
  const [suggestions, setSuggestions] = useState<Profile[]>([])
  const [adminProfiles, setAdminProfiles] = useState<Array<{id:string;username:string|null;display_name:string;created_at:string}>>([])
  const [adminPosts, setAdminPosts] = useState<Array<{id:string;user_id:string;caption:string;media_type:string;media_path:string|null;created_at:string}>>([])
  const [adminLoading, setAdminLoading] = useState(false)
  const isAdmin = user?.app_metadata?.role === 'admin'
  const fileInput = useRef<HTMLInputElement>(null)

  function notify(message: string) { setNotice(message); window.setTimeout(() => setNotice(''), 3500) }

  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth.getSession().then(({ data }) => { if (alive) setUser(data.session?.user ?? null) })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (alive) setUser(session?.user ?? null)
    })
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    if (!supabase || !user) { setProfile(null); setPosts([]); return }
    let alive = true
    async function load() {
      if (!supabase || !user) return
      const { data: p } = await supabase.from('dc_profiles').select('*').eq('id', user.id).maybeSingle()
      if (!alive) return
      if (p) setProfile(p as Profile)
      else {
        const name = (user.user_metadata?.display_name as string) || user.email?.split('@')[0] || 'Membre'
        const { data: created, error } = await supabase.from('dc_profiles').insert({ id: user.id, display_name: name }).select().single()
        if (created && alive) setProfile(created as Profile)
        if (error) console.error('Profil DEV CONNECT:', error.message)
      }
      const { data: rows, error } = await supabase.from('dc_posts').select('*').order('created_at', { ascending: false }).limit(50)
      if (error) { notify('Impossible de charger le fil : ' + error.message); return }
      const ids = [...new Set((rows ?? []).map(row => row.user_id))]
      const [{ data: profiles }, { data: likes }, { data: allComments }] = await Promise.all([
        supabase.from('dc_profiles').select('*').in('id', ids.length ? ids : [user.id]),
        supabase.from('dc_likes').select('post_id,user_id'),
        supabase.from('dc_comments').select('id,post_id,user_id,body')
      ])
      const built: Post[] = await Promise.all((rows ?? []).map(async row => {
        const owner = (profiles ?? []).find(x => x.id === row.user_id) as Profile | undefined
        let mediaUrl: string | undefined
        if (row.media_path) {
          const bucket = row.media_type === 'video' ? 'dev-connect-videos' : 'dev-connect-photos'
          const { data } = await supabase!.storage.from(bucket).createSignedUrl(row.media_path, 3600)
          mediaUrl = data?.signedUrl
        }
        return { ...row, profile: owner, mediaUrl,
          likes: (likes ?? []).filter(x => x.post_id === row.id).length,
          comments: (allComments ?? []).filter(x => x.post_id === row.id).length,
          liked: (likes ?? []).some(x => x.post_id === row.id && x.user_id === user.id) } as Post
      }))
      if (alive) setPosts(built)
      const { data: follows } = await supabase.from('dc_follows').select('followed_id').eq('follower_id', user.id)
      if (alive) setFollowing((follows ?? []).map(x => x.followed_id))
      const { data: people } = await supabase.from('dc_profiles').select('id,username,display_name,bio,avatar_path').neq('id', user.id).limit(6)
      if (alive) setSuggestions((people ?? []) as Profile[])
    }
    void load()
    return () => { alive = false }
  }, [user])


  useEffect(() => {
    if (!supabase || !user || !isAdmin || activeNav !== 'Administration') return
    let alive = true
    async function loadAdmin() {
      setAdminLoading(true)
      const [membersResult, postsResult] = await Promise.all([
        supabase!.from('dc_profiles').select('id,username,display_name,created_at').order('created_at', { ascending: false }).limit(200),
        supabase!.from('dc_posts').select('id,user_id,caption,media_type,media_path,created_at').order('created_at', { ascending: false }).limit(200)
      ])
      if (!alive) return
      if (membersResult.error || postsResult.error) notify('Chargement admin impossible : ' + (membersResult.error?.message || postsResult.error?.message))
      setAdminProfiles(membersResult.data ?? [])
      setAdminPosts(postsResult.data ?? [])
      setAdminLoading(false)
    }
    void loadAdmin()
    return () => { alive = false }
  }, [user, isAdmin, activeNav])

  async function removeAdminPost(post: {id:string;media_type:string;media_path:string|null}) {
    if (!supabase || !isAdmin || !window.confirm('Supprimer définitivement cette publication et ses commentaires ?')) return
    const commentsResult = await supabase.from('dc_comments').delete().eq('post_id', post.id)
    if (commentsResult.error) { notify('Suppression des commentaires refusée : ' + commentsResult.error.message); return }
    const likesResult = await supabase.from('dc_likes').delete().eq('post_id', post.id)
    if (likesResult.error) { notify('Suppression des réactions refusée : ' + likesResult.error.message); return }
    if (post.media_path) {
      const bucket = post.media_type === 'video' ? 'dev-connect-videos' : 'dev-connect-photos'
      const mediaResult = await supabase.storage.from(bucket).remove([post.media_path])
      if (mediaResult.error) { notify('Média non supprimé : ' + mediaResult.error.message); return }
    }
    const result = await supabase.from('dc_posts').delete().eq('id', post.id)
    if (result.error) { notify('Suppression impossible : ' + result.error.message); return }
    setAdminPosts(items => items.filter(item => item.id !== post.id))
    setPosts(items => items.filter(item => item.id !== post.id))
    notify('Publication supprimée.')
  }

  async function submitAuth() {
    if (!supabase) { notify('La connexion Supabase n’est pas configurée.'); return }
    if (!email.trim() || !password) { notify('Saisissez votre e-mail et votre mot de passe.'); return }
    setAuthBusy(true)
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: displayName.trim() || email.split('@')[0] } } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setAuthBusy(false)
    if (result.error) notify(result.error.message)
    else if (authMode === 'signup' && !result.data.session) notify('Compte créé. Vérifiez votre e-mail pour confirmer votre inscription.')
    else notify(authMode === 'signup' ? 'Compte créé !' : 'Connexion réussie.')
  }

  async function publishPost() {
    if (!supabase || !user) return
    if (!draft.trim() && !selectedFile) return
    let mediaPath: string | null = null
    let mediaType: 'text' | 'image' | 'video' = 'text'
    if (selectedFile) {
      mediaType = selectedFile.type.startsWith('video/') ? 'video' : 'image'
      const bucket = mediaType === 'video' ? 'dev-connect-videos' : 'dev-connect-photos'
      const ext = selectedFile.name.split('.').pop()?.toLowerCase() || (mediaType === 'video' ? 'mp4' : 'jpg')
      mediaPath = `${user.id}/${crypto.randomUUID()}.${ext}`
      const { error: uploadError } = await supabase.storage.from(bucket).upload(mediaPath, selectedFile, { contentType: selectedFile.type, upsert: false })
      if (uploadError) { notify('Échec de l’envoi du média : ' + uploadError.message); return }
    }
    const { error } = await supabase.from('dc_posts').insert({
      user_id: user.id, caption: draft.trim(), media_type: mediaType, media_path: mediaPath
    })
    if (error) { notify('Publication impossible : ' + error.message); return }
    setDraft(''); setSelectedFile(null)
    if (fileInput.current) fileInput.current.value = ''
    await refreshFeed()
    notify('Publication enregistrée sur DEV CONNECT.')
  }

  async function refreshFeed() {
    if (!supabase || !user) return
    const { data: rows } = await supabase.from('dc_posts').select('*').order('created_at', { ascending: false }).limit(50)
    if (!rows) return
    const ids = [...new Set(rows.map(x => x.user_id))]
    const [{ data: profiles }, { data: likes }, { data: allComments }] = await Promise.all([
      supabase.from('dc_profiles').select('*').in('id', ids.length ? ids : [user.id]),
      supabase.from('dc_likes').select('post_id,user_id'),
      supabase.from('dc_comments').select('id,post_id,user_id,body')
    ])
    const next = await Promise.all(rows.map(async row => {
      const bucket = row.media_type === 'video' ? 'dev-connect-videos' : 'dev-connect-photos'
      const { data: signed } = row.media_path ? await supabase!.storage.from(bucket).createSignedUrl(row.media_path, 3600) : { data: null }
      return { ...row, profile: profiles?.find(x => x.id === row.user_id) as Profile | undefined,
        mediaUrl: signed?.signedUrl, likes: likes?.filter(x => x.post_id === row.id).length ?? 0,
        comments: allComments?.filter(x => x.post_id === row.id).length ?? 0,
        liked: likes?.some(x => x.post_id === row.id && x.user_id === user.id) ?? false } as Post
    }))
    setPosts(next)
  }

  async function toggleLike(post: Post) {
    if (!supabase || !user) return
    const result = post.liked
      ? await supabase.from('dc_likes').delete().eq('post_id', post.id).eq('user_id', user.id)
      : await supabase.from('dc_likes').insert({ post_id: post.id, user_id: user.id })
    if (result.error) notify('Action impossible : ' + result.error.message)
    else setPosts(current => current.map(p => p.id === post.id ? { ...p, liked: !post.liked, likes: p.likes + (post.liked ? -1 : 1) } : p))
  }

  async function loadComments(postId: string) {
    if (!supabase) return
    const { data, error } = await supabase.from('dc_comments').select('id,body,user_id').eq('post_id', postId).order('created_at')
    if (error) notify(error.message)
    else setComments(current => ({ ...current, [postId]: data ?? [] }))
    setCommentsFor(postId)
  }

  async function addComment(postId: string) {
    if (!supabase || !user) return
    const body = (commentDrafts[postId] ?? '').trim()
    if (!body) return
    const { error } = await supabase.from('dc_comments').insert({ post_id: postId, user_id: user.id, body })
    if (error) notify('Commentaire impossible : ' + error.message)
    else {
      setCommentDrafts(current => ({ ...current, [postId]: '' }))
      await loadComments(postId)
      setPosts(current => current.map(p => p.id === postId ? { ...p, comments: p.comments + 1 } : p))
    }
  }

  async function toggleFollow(profileId: string) {
    if (!supabase || !user || profileId === user.id) return
    const isFollowing = following.includes(profileId)
    const result = isFollowing
      ? await supabase.from('dc_follows').delete().eq('follower_id', user.id).eq('followed_id', profileId)
      : await supabase.from('dc_follows').insert({ follower_id: user.id, followed_id: profileId })
    if (result.error) notify(result.error.message)
    else setFollowing(current => isFollowing ? current.filter(x => x !== profileId) : [...current, profileId])
  }

  const filteredPosts = posts.filter(post => `${post.profile?.display_name ?? ''} ${post.caption}`.toLowerCase().includes(query.toLowerCase()))
  const navItems = [
    { label: 'Accueil', icon: Home }, { label: 'Explorer', icon: Compass },
    { label: 'Messages', icon: MessageCircle }, { label: 'Communautés', icon: Users },
    { label: 'Vidéos', icon: Play }, { label: 'En direct', icon: Radio }, { label: 'Enregistrés', icon: Bookmark },
  ]

  if (!user) return <div className="app-shell"><header className="topbar"><a className="brand" href="#"><span className="brand-mark"><span/><span/><span/></span><span>DEV<span className="brand-light">CONNECT</span></span></a></header><main style={{maxWidth:460,margin:'8vh auto',padding:24}}><section className="composer-card" style={{padding:28}}><div className="eyebrow"><Sparkles size={14}/> VOTRE ESPACE CRÉATIF</div><h1>{authMode === 'login' ? 'Content de vous revoir.' : 'Rejoignez DEV CONNECT.'}</h1><p style={{color:'#92847b',fontSize:13}}>Connectez-vous pour publier, suivre des créateurs et échanger.</p>{authMode === 'signup' && <input aria-label="Nom affiché" placeholder="Nom affiché" value={displayName} onChange={e=>setDisplayName(e.target.value)} style={fieldStyle}/>}<input aria-label="E-mail" type="email" placeholder="Adresse e-mail" value={email} onChange={e=>setEmail(e.target.value)} style={fieldStyle}/><input aria-label="Mot de passe" type="password" placeholder="Mot de passe" value={password} onChange={e=>setPassword(e.target.value)} style={fieldStyle}/><button className="publish-button" style={{width:'100%',justifyContent:'center',marginTop:12}} disabled={authBusy} onClick={submitAuth}>{authBusy ? 'Patientez…' : authMode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button><p style={{fontSize:12,textAlign:'center',marginTop:18}}>{authMode === 'login' ? 'Pas encore de compte ?' : 'Déjà inscrit ?'} <button style={linkStyle} onClick={()=>setAuthMode(authMode === 'login' ? 'signup' : 'login')}>{authMode === 'login' ? 'Créer un compte' : 'Se connecter'}</button></p></section>{notice && <div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}</main></div>

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="mobile-menu icon-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Ouvrir le menu"><Menu size={21} /></button>
        <a className="brand" href="#" onClick={() => setActiveNav('Accueil')}><span className="brand-mark"><span/><span/><span/></span><span>DEV<span className="brand-light">CONNECT</span></span></a>
        <div className="top-search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher une publication..."/><kbd>⌘ K</kbd></div>
        <div className="top-actions"><button className="icon-button notification-button" aria-label="Notifications" onClick={()=>notify('Aucune nouvelle notification.')}><Bell size={20}/></button><button className="top-create" onClick={()=>document.getElementById('composer')?.focus()}><Plus size={17}/> Créer</button><button className="icon-button" aria-label="Déconnexion" onClick={async()=>{await supabase?.auth.signOut();notify('Déconnexion effectuée.')}}><LogOut size={18}/></button></div>
      </header>
      <div className="layout">
        <aside className={`sidebar ${mobileMenu?'sidebar-open':''}`}>
          <div className="profile-mini"><Avatar initials={(profile?.display_name || user.email || 'DC').slice(0,2).toUpperCase()} tone="violet"/><div><strong>{profile?.display_name || user.email}</strong><span>@{profile?.username || 'membre'}</span></div></div>
          <div className="side-label">MENU PRINCIPAL</div>
          <nav className="main-nav">{navItems.map(({label,icon:Icon})=><button key={label} className={activeNav===label?'nav-item active':'nav-item'} onClick={()=>{setActiveNav(label);setMobileMenu(false);if(label!=='Accueil')notify(label==='Explorer'?'Utilisez la recherche pour trouver des publications.':`${label} sera activé dans une prochaine étape.`)}}><Icon size={19}/><span>{label}</span></button>)}{isAdmin && <button className={activeNav==="Administration"?"nav-item active":"nav-item"} onClick={()=>{setActiveNav("Administration");setMobileMenu(false)}}><ShieldCheck size={19}/><span>Administration</span></button>}</nav>
          <div className="side-label topics-label">VOS SUJETS</div><div className="topic-list"><button onClick={()=>setQuery('design')}><i className="topic-dot dot-orange"/> Design</button><button onClick={()=>setQuery('développement')}><i className="topic-dot dot-blue"/> Développement</button><button onClick={()=>setQuery('entrepreneuriat')}><i className="topic-dot dot-purple"/> Entrepreneuriat</button><button onClick={()=>setQuery('inspiration')}><i className="topic-dot dot-green"/> Inspiration</button></div>
          <div className="sidebar-bottom"><button className="nav-item" onClick={()=>notify('Modification du profil disponible prochainement.')}><Settings2 size={19}/><span>Paramètres</span></button><div className="sidebar-promo"><Sparkles size={18}/><strong>Les idées grandissent ensemble.</strong><p>Un espace pour partager, apprendre et créer.</p><span>DEV CONNECT · 2026</span></div></div>
        </aside>
        <main className="feed-column">
          {activeNav === "Administration" && isAdmin && <section style={{display:"grid",gap:18,marginBottom:24}}>
            <div className="welcome-row"><div><div className="eyebrow"><ShieldCheck size={14}/> ESPACE SÉCURISÉ</div><h1>Administration <span>DEV CONNECT.</span></h1><p>Gestion des membres et modération des publications.</p></div></div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:12}}><div className="right-card" style={{padding:18}}><span className="side-label">MEMBRES</span><h2 style={{fontSize:30,margin:"8px 0"}}>{adminProfiles.length}</h2><span style={{fontSize:12,color:"#92847b"}}>Profils chargés (max. 200)</span></div><div className="right-card" style={{padding:18}}><span className="side-label">PUBLICATIONS</span><h2 style={{fontSize:30,margin:"8px 0"}}>{adminPosts.length}</h2><span style={{fontSize:12,color:"#92847b"}}>Publications chargées (max. 200)</span></div></div>
            <section className="right-card" style={{padding:20}}><div className="section-heading"><div><strong>Membres</strong><span>Comptes DEV CONNECT inscrits</span></div></div>{adminLoading ? <p>Chargement…</p> : adminProfiles.length===0 ? <p style={{fontSize:13}}>Aucun profil pour le moment.</p> : adminProfiles.map(member=><div key={member.id} style={{display:"flex",alignItems:"center",gap:10,padding:"12px 0",borderBottom:"1px solid #f0e8e1"}}><Avatar initials={(member.display_name||"DC").slice(0,2).toUpperCase()} tone="mint" small/><div style={{minWidth:0,flex:1}}><strong style={{fontSize:13}}>{member.display_name||"Membre"}</strong><div style={{fontSize:11,color:"#92847b"}}>{member.username?"@"+member.username:"Sans identifiant"} · Inscrit le {new Date(member.created_at).toLocaleDateString("fr-FR")}</div></div><span style={{fontSize:10,color:"#92847b"}}>Membre</span></div>)}</section>
            <section className="right-card" style={{padding:20}}><div className="section-heading"><div><strong>Modération des publications</strong><span>Suppression des publications et de leurs médias associés</span></div></div>{adminLoading ? <p>Chargement…</p> : adminPosts.length===0 ? <p style={{fontSize:13}}>Aucune publication à modérer.</p> : adminPosts.map(post=><div key={post.id} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 0",borderBottom:"1px solid #f0e8e1"}}><div style={{minWidth:0,flex:1}}><strong style={{fontSize:12}}>{post.caption||"Publication avec média"}</strong><div style={{fontSize:11,color:"#92847b"}}>Auteur : {post.user_id.slice(0,8)} · {new Date(post.created_at).toLocaleString("fr-FR")}</div></div><button className="follow-button" onClick={()=>removeAdminPost(post)} style={{width:"auto",padding:"0 12px",color:"#b33"}}>Supprimer</button></div>)}</section>
            <p style={{fontSize:11,color:"#92847b"}}>Les actions sont protégées par les règles d’accès Supabase. Les adresses e-mail et mots de passe ne sont pas exposés ici.</p>
          </section>}

          <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> VOTRE ESPACE CRÉATIF</div><h1>Le fil des <span>idées.</span></h1><p>Les publications enregistrées dans DEV CONNECT.</p></div><button className="filter-button"><Globe2 size={16}/> Pour vous <span>⌄</span></button></div>
          <section className="composer-card">
            <div className="composer-top"><Avatar initials={(profile?.display_name || 'DC').slice(0,2).toUpperCase()} tone="violet"/><textarea id="composer" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Une idée à partager avec la communauté ?" rows={2}/></div>
            {selectedFile && <p style={{fontSize:11,paddingLeft:54}}>Fichier : {selectedFile.name} <button style={linkStyle} onClick={()=>{setSelectedFile(null);if(fileInput.current)fileInput.current.value=''}}>Retirer</button></p>}
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" hidden onChange={e=>setSelectedFile(e.target.files?.[0] ?? null)}/>
            <div className="composer-bottom"><div className="composer-tools"><button onClick={()=>{if(fileInput.current){fileInput.current.accept='image/*';fileInput.current.click()}}}><ImagePlus size={17}/> Photo</button><button onClick={()=>{if(fileInput.current){fileInput.current.accept='video/mp4,video/webm,video/quicktime';fileInput.current.click()}}}><Video size={17}/> Vidéo</button><button onClick={()=>setDraft(v=>v+' #') }><Hash size={17}/> Sujet</button></div><button className="publish-button" onClick={publishPost} disabled={!draft.trim()&&!selectedFile}><Send size={15}/> Publier</button></div>
          </section>
          <div className="feed-tabs"><button className="selected">Publications récentes <i/></button></div>
          <div className="posts-list">{filteredPosts.length===0?<div className="empty-state">Aucune publication pour le moment. Soyez le premier à partager une idée.</div>:filteredPosts.map(post=><article className="post-card" key={post.id}>
            <div className="post-head"><Avatar initials={(post.profile?.display_name || 'DC').slice(0,2).toUpperCase()} tone="blue"/><div className="post-author"><strong>{post.profile?.display_name || 'Membre DEV CONNECT'}</strong><span>{post.profile?.username ? '@'+post.profile.username+' · ' : ''}{new Date(post.created_at).toLocaleString('fr-FR')}</span></div><button className="icon-button subtle more-button" onClick={()=>notify('Options de modération à venir.')}><MoreHorizontal size={20}/></button></div>
            {post.caption && <p className="post-copy">{post.caption}</p>}
            {post.mediaUrl && (post.media_type==='video'?<video className="post-image" src={post.mediaUrl} controls playsInline/>:<img className="post-image" src={post.mediaUrl} alt="Média publié"/> )}
            <div className="post-actions"><button className={post.liked?'liked':''} onClick={()=>toggleLike(post)}><Heart size={18} fill={post.liked?'currentColor':'none'}/> {post.likes}</button><button onClick={()=>commentsFor===post.id?setCommentsFor(null):loadComments(post.id)}><MessageCircle size={18}/> {post.comments}</button><button onClick={()=>notify('Le partage externe sera ajouté ensuite.')}><Send size={17}/> Partager</button><button className="save-action" onClick={()=>notify('Les favoris seront ajoutés ensuite.')}><Bookmark size={18}/></button></div>
            {commentsFor===post.id && <div style={{padding:'0 18px 16px'}}>{(comments[post.id]??[]).map(c=><p key={c.id} style={{fontSize:12,margin:'8px 0'}}>{c.body}</p>)}<div style={{display:'flex',gap:8}}><input value={commentDrafts[post.id]??''} onChange={e=>setCommentDrafts(v=>({...v,[post.id]:e.target.value}))} placeholder="Écrire un commentaire…" style={{...fieldStyle,margin:0,flex:1}}/><button className="publish-button" onClick={()=>addComment(post.id)}>Envoyer</button></div></div>}
          </article>)}</div>
          <div className="feed-end"><Sparkles size={16}/> Fin des publications chargées.</div>
        </main>
        <aside className="right-column">
          <section className="right-card welcome-card"><div className="welcome-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><span>dc.</span><Sparkles className="art-spark" size={20}/></div><div className="welcome-copy"><span className="eyebrow">BIENVENUE DANS LE MOUVEMENT</span><h2>Les idées n’ont pas de limites.</h2><p>Connectez-vous aux personnes qui vous inspirent et faites grandir vos projets.</p><button onClick={()=>notify('Votre compte est connecté à DEV CONNECT.')}>Mon espace <span>→</span></button></div></section>
          <section className="right-card suggestions-card"><div className="section-heading"><div><strong>À découvrir</strong><span>Des membres de DEV CONNECT</span></div></div>{suggestions.length===0?<p style={{fontSize:11,color:'#92847b'}}>Les nouveaux profils apparaîtront ici.</p>:suggestions.map(person=><div className="suggestion" key={person.id}><Avatar initials={(person.display_name||'DC').slice(0,2).toUpperCase()} tone="mint" small/><div className="suggestion-info"><strong>{person.display_name||'Membre'}</strong><span>{person.username?'@'+person.username:'Nouveau membre'}</span></div><button className={following.includes(person.id)?'follow-button following':'follow-button'} onClick={()=>toggleFollow(person.id)}>{following.includes(person.id)?'✓':<Plus size={16}/>}</button></div>)}</section>
          <section className="right-card trending-card"><div className="section-heading"><div><strong>À découvrir</strong><span>Recherchez des sujets</span></div><Sparkles size={17}/></div>{['design','développement','créativité'].map((tag,i)=><button className="trend" key={tag} onClick={()=>setQuery(tag)}><span className="trend-number">0{i+1}</span><span><strong>#{tag}</strong><small>Voir les publications</small></span><MoreHorizontal size={18}/></button>)}</section>
          <footer className="right-footer"><span>À propos</span><span>Confidentialité</span><span>Règles</span><span>Aide</span><p>© 2026 DEV CONNECT · Fait pour créer ensemble.</p></footer>
        </aside>
      </div>
      {notice&&<div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Fermer"><X size={16}/></button></div>}
      <nav className="mobile-bottom-nav">{[{icon:Home,label:'Accueil'},{icon:Compass,label:'Explorer'},{icon:Plus,label:'Créer'},{icon:MessageCircle,label:'Messages'},{icon:Users,label:'Communauté'}].map(({icon:Icon,label})=><button key={label} className={activeNav===label?'active':''} onClick={()=>{if(label==='Créer')document.getElementById('composer')?.focus();else setActiveNav(label)}}><Icon size={20}/><span>{label}</span></button>)}</nav>
    </div>
  )
}

const fieldStyle: React.CSSProperties = { width:'100%', padding:'12px 13px', marginTop:10, border:'1px solid #f0e5dc', borderRadius:10, background:'#fffdfa', color:'#30251f', fontSize:13 }
const linkStyle: React.CSSProperties = { border:0, background:'transparent', color:'#e77935', fontWeight:700, cursor:'pointer' }
