import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Search, Plus, Trash2, ImagePlus, Shield, Bookmark, Compass, Bell, Activity, Vote, X } from 'lucide-react'

type Props = { page:string; userId:string; onNavigate:(page:string)=>void }
type Person = { id:string; username:string|null; display_name:string; bio:string|null }
type Collection = { id:string; name:string; created_at:string }
type GalleryItem = { id:string; media_path:string; caption:string; signedUrl?:string }
type Poll = { id:string; question:string; options:string[]; post_id:string; ends_at:string|null }

const card:React.CSSProperties={background:'#fff',border:'1px solid #f0e5dc',borderRadius:16,padding:22,marginBottom:18}
const field:React.CSSProperties={width:'100%',padding:'12px 14px',border:'1px solid #eadfd6',borderRadius:10,background:'#fff',font:'inherit',fontSize:13,marginTop:8,boxSizing:'border-box'}
const action:React.CSSProperties={border:0,borderRadius:10,padding:'10px 14px',background:'#f47b2b',color:'#fff',fontWeight:700,cursor:'pointer'}
const soft:React.CSSProperties={border:'1px solid #eadfd6',borderRadius:9,padding:'8px 11px',background:'#fff',cursor:'pointer',fontSize:12}
const muted:React.CSSProperties={color:'#887d75',fontSize:12}
const heading:Record<string,[string,string]> = {
  'Profil avancé':['Mon profil','Centres d’intérêt et galerie personnelle'],
  'Découverte avancée':['Découvrir','Trouver des membres par centres d’intérêt'],
  'Collections':['Mes collections','Organiser les publications enregistrées'],
  'Notifications avancées':['Notifications','Suivre les nouveautés et les réponses'],
  'Confidentialité avancée':['Confidentialité','Choisir tes préférences et gérer les comptes bloqués'],
  'Création avancée':['Créer du contenu','Préparer un sondage ou reprendre tes brouillons'],
  'Mon activité':['Mon activité','Consulter ton historique personnel']
}

export default function AdvancedSpaces({page,userId,onNavigate}:Props){
  const [interests,setInterests]=useState<string[]>([])
  const [interest,setInterest]=useState('')
  const [gallery,setGallery]=useState<GalleryItem[]>([])
  const [people,setPeople]=useState<Person[]>([])
  const [search,setSearch]=useState('')
  const [collections,setCollections]=useState<Collection[]>([])
  const [collectionName,setCollectionName]=useState('')
  const [selectedCollection,setSelectedCollection]=useState('')
  const [savedIds,setSavedIds]=useState<string[]>([])
  const [selectedPost,setSelectedPost]=useState('')
  const [blocks,setBlocks]=useState<Array<{blocked_id:string;person?:Person}>>([])
  const [blockTarget,setBlockTarget]=useState('')
  const [privacy,setPrivacy]=useState({profile_visibility:'public',allow_messages_from:'everyone',allow_comments:true})
  const [notifications,setNotifications]=useState<Array<{id:string;body:string;created_at:string;read_at:string|null;kind:string}>>([])
  const [activity,setActivity]=useState<Array<{id:string;action:string;created_at:string;details:Record<string,unknown>}>>([])
  const [pollQuestion,setPollQuestion]=useState('')
  const [pollOptions,setPollOptions]=useState(['',''])
  const [polls,setPolls]=useState<Poll[]>([])
  const [votes,setVotes]=useState<Record<string,number>>({})
  const [busy,setBusy]=useState(false)
  const galleryInput=useRef<HTMLInputElement>(null)

  async function load(){
    if(!supabase)return
    if(page==='Profil avancé'){
      const [i,g]=await Promise.all([
        supabase.from('dc_profile_interests').select('id,interest').eq('user_id',userId).order('created_at'),
        supabase.from('dc_profile_gallery').select('id,media_path,caption').eq('user_id',userId).order('position').order('created_at')
      ])
      setInterests((i.data??[]).map(x=>x.interest))
      const signed=await Promise.all((g.data??[]).map(async x=>{const {data}=await supabase!.storage.from('dev-connect-photos').createSignedUrl(x.media_path,3600);return {...x,signedUrl:data?.signedUrl}}))
      setGallery(signed)
    }
    if(page==='Découverte avancée'){
      const [p,i]=await Promise.all([
        supabase.from('dc_profiles').select('id,username,display_name,bio').neq('id',userId).limit(150),
        supabase.from('dc_profile_interests').select('user_id,interest')
      ])
      const interestMap=new Map<string,string[]>()
      ;(i.data??[]).forEach(x=>interestMap.set(x.user_id,[...(interestMap.get(x.user_id)??[]),x.interest]))
      setPeople((p.data??[]).map(x=>({...x,bio:[x.bio,interestMap.has(x.id)?'Centres d’intérêt : '+interestMap.get(x.id)!.join(', '):''].filter(Boolean).join(' · ')})))
    }
    if(page==='Collections'){
      const [c,s]=await Promise.all([
        supabase.from('dc_post_collections').select('id,name,created_at').eq('user_id',userId).order('created_at',{ascending:false}),
        supabase.from('dc_saved_posts').select('post_id').eq('user_id',userId)
      ])
      setCollections(c.data??[]);setSavedIds((s.data??[]).map(x=>x.post_id))
    }
    if(page==='Confidentialité avancée'){
      const [p,b,peopleRows]=await Promise.all([
        supabase.from('dc_profile_privacy').select('*').eq('user_id',userId).maybeSingle(),
        supabase.from('dc_user_blocks').select('blocked_id').eq('blocker_id',userId),
        supabase.from('dc_profiles').select('id,username,display_name,bio').neq('id',userId).limit(200)
      ])
      if(p.data)setPrivacy({profile_visibility:p.data.profile_visibility,allow_messages_from:p.data.allow_messages_from,allow_comments:p.data.allow_comments})
      const ids=(b.data??[]).map(x=>x.blocked_id)
      setBlocks(ids.map(id=>({blocked_id:id,person:(peopleRows.data??[]).find(x=>x.id===id) as Person|undefined})))
      setPeople((peopleRows.data??[]) as Person[])
    }
    if(page==='Notifications avancées'){
      const {data}=await supabase.from('dc_notifications').select('id,body,created_at,read_at,kind').eq('user_id',userId).order('created_at',{ascending:false}).limit(100)
      setNotifications(data??[])
    }
    if(page==='Mon activité'){
      const {data}=await supabase.from('dc_user_activity').select('id,action,created_at,details').eq('user_id',userId).order('created_at',{ascending:false}).limit(100)
      setActivity(data??[])
    }
    if(page==='Création avancée'){
      const {data}=await supabase.from('dc_post_polls').select('id,question,options,post_id,ends_at').order('created_at',{ascending:false}).limit(50)
      setPolls((data??[]).map(x=>({...x,options:Array.isArray(x.options)?x.options:[]})))
      const {data:myVotes}=await supabase.from('dc_post_poll_votes').select('poll_id,option_index').eq('user_id',userId)
      setVotes(Object.fromEntries((myVotes??[]).map(x=>[x.poll_id,x.option_index])))
    }
  }
  useEffect(()=>{void load()},[page,userId])

  async function log(actionName:string,details:Record<string,unknown>={}){
    if(!supabase)return
    await supabase.from('dc_user_activity').insert({user_id:userId,action:actionName,details})
  }
  async function addInterest(){
    const value=interest.trim().replace(/^#/,'').slice(0,40)
    if(!value||!supabase)return
    const {error}=await supabase.from('dc_profile_interests').insert({user_id:userId,interest:value})
    if(error){window.alert(error.message);return}
    setInterests(v=>[...v,value]);setInterest('');await log('Centre d’intérêt ajouté',{interest:value})
  }
  async function removeInterest(value:string){
    if(!supabase)return
    await supabase.from('dc_profile_interests').delete().eq('user_id',userId).eq('interest',value)
    setInterests(v=>v.filter(x=>x!==value))
  }
  async function uploadGallery(file?:File){
    if(!file||!supabase)return
    if(!file.type.startsWith('image/')||file.size>8*1024*1024){window.alert('Choisis une image de 8 Mo maximum.');return}
    setBusy(true)
    const path=userId+'/gallery/'+crypto.randomUUID()+'.'+(file.name.split('.').pop()||'jpg')
    const up=await supabase.storage.from('dev-connect-photos').upload(path,file,{contentType:file.type})
    if(up.error){setBusy(false);window.alert(up.error.message);return}
    const ins=await supabase.from('dc_profile_gallery').insert({user_id:userId,media_path:path,caption:''}).select('id,media_path,caption').single()
    setBusy(false)
    if(ins.error){await supabase.storage.from('dev-connect-photos').remove([path]);window.alert(ins.error.message);return}
    const {data}=await supabase.storage.from('dev-connect-photos').createSignedUrl(path,3600)
    setGallery(v=>[...v,{...ins.data,signedUrl:data?.signedUrl}]);await log('Image ajoutée à la galerie')
  }
  async function removeGallery(item:GalleryItem){
    if(!supabase)return
    await supabase.from('dc_profile_gallery').delete().eq('id',item.id).eq('user_id',userId)
    await supabase.storage.from('dev-connect-photos').remove([item.media_path])
    setGallery(v=>v.filter(x=>x.id!==item.id))
  }
  async function createCollection(){
    const name=collectionName.trim()
    if(!supabase){window.alert('Connexion à la base de données indisponible.');return}
    if(name.length<2){window.alert('Le nom de la collection doit contenir au moins 2 caractères.');return}
    if(name.length>60){window.alert('Le nom de la collection ne peut pas dépasser 60 caractères.');return}
    if(collections.some(c=>c.name.toLocaleLowerCase()===name.toLocaleLowerCase())){window.alert('Tu as déjà une collection avec ce nom.');return}
    setBusy(true)
    try{
      const {data,error}=await supabase.from('dc_post_collections').insert({user_id:userId,name}).select('id,name,created_at').single()
      if(error){window.alert('Collection non créée : '+error.message);return}
      if(!data){window.alert('La base de données n’a pas confirmé la création. Réessaie.');return}
      setCollections(v=>[data,...v])
      setCollectionName('')
      setSelectedCollection(data.id)
      await log('Collection créée',{name:data.name})
      window.alert('Collection créée avec succès.')
    }catch(error){
      window.alert('Impossible de créer la collection. Vérifie ta connexion puis réessaie.')
    }finally{
      setBusy(false)
    }
  }
  async function addToCollection(){
    if(!supabase||!selectedCollection||!selectedPost)return
    const {error}=await supabase.from('dc_post_collection_items').insert({collection_id:selectedCollection,user_id:userId,post_id:selectedPost})
    if(error){window.alert(error.message);return}
    setSelectedPost('');await log('Publication classée dans une collection')
  }
  async function deleteCollection(id:string){
    if(!supabase)return
    await supabase.from('dc_post_collections').delete().eq('id',id).eq('user_id',userId)
    setCollections(v=>v.filter(x=>x.id!==id))
  }
  async function savePrivacy(){
    if(!supabase)return
    const {error}=await supabase.from('dc_profile_privacy').upsert({user_id:userId,...privacy,updated_at:new Date().toISOString()},{onConflict:'user_id'})
    if(error)window.alert(error.message);else{await log('Paramètres de confidentialité modifiés');window.alert('Préférences enregistrées.')}
  }
  async function blockPerson(){
    if(!supabase||!blockTarget)return
    const {error}=await supabase.from('dc_user_blocks').insert({blocker_id:userId,blocked_id:blockTarget})
    if(error){window.alert(error.message);return}
    const person=people.find(p=>p.id===blockTarget)
    setBlocks(v=>[...v,{blocked_id:blockTarget,person}]);setBlockTarget('');await log('Compte bloqué')
  }
  async function unblock(id:string){
    if(!supabase)return
    await supabase.from('dc_user_blocks').delete().eq('blocker_id',userId).eq('blocked_id',id)
    setBlocks(v=>v.filter(x=>x.blocked_id!==id));await log('Compte débloqué')
  }
  async function markRead(id:string){
    if(!supabase)return
    const now=new Date().toISOString()
    await supabase.from('dc_notifications').update({read_at:now}).eq('id',id).eq('user_id',userId)
    setNotifications(v=>v.map(n=>n.id===id?{...n,read_at:now}:n))
  }
  async function createPoll(){
    if(!supabase||pollQuestion.trim().length<3)return
    const options=pollOptions.map(x=>x.trim()).filter(Boolean)
    if(options.length<2||options.length>6){window.alert('Un sondage doit avoir entre 2 et 6 choix.');return}
    setBusy(true)
    const post=await supabase.from('dc_posts').insert({user_id:userId,caption:'Sondage : '+pollQuestion.trim(),media_type:'text',media_path:null}).select('id').single()
    if(post.error||!post.data){setBusy(false);window.alert(post.error?.message||'Création impossible.');return}
    const poll=await supabase.from('dc_post_polls').insert({post_id:post.data.id,user_id:userId,question:pollQuestion.trim(),options})
    setBusy(false)
    if(poll.error){await supabase.from('dc_posts').delete().eq('id',post.data.id);window.alert(poll.error.message);return}
    setPollQuestion('');setPollOptions(['','']);await load();await log('Sondage créé')
  }
  async function vote(poll:Poll,index:number){
    if(!supabase||votes[poll.id]!==undefined)return
    const {error}=await supabase.from('dc_post_poll_votes').insert({poll_id:poll.id,user_id:userId,option_index:index})
    if(error){window.alert(error.message);return}
    setVotes(v=>({...v,[poll.id]:index}))
  }
  const filteredPeople=useMemo(()=>people.filter(p=>(p.display_name+' '+(p.username??'')+' '+(p.bio??'')).toLowerCase().includes(search.toLowerCase())),[people,search])
  const [title,subtitle]=heading[page]??['Espace','Outils DEV CONNECT']

  return <section className="right-card dc-advanced-page">
    <header className="dc-advanced-heading">
      <div className="eyebrow">DEV CONNECT · ESPACE DÉDIÉ</div>
      <h1>{title}</h1><p>{subtitle}</p>
    </header>
    {page==='Profil avancé'&&<>
      <section style={card}><h2>Centres d’intérêt</h2><p style={muted}>Ajoute des sujets pour présenter ce que tu aimes explorer.</p><div style={{display:'flex',gap:9,flexWrap:'wrap'}}><input value={interest} onChange={e=>setInterest(e.target.value)} onKeyDown={e=>e.key==='Enter'&&void addInterest()} placeholder="Ex. photographie, design…" style={{...field,flex:1,minWidth:180,margin:0}}/><button style={action} onClick={addInterest}><Plus size={15}/> Ajouter</button></div><div className="dc-chip-list">{interests.map(x=><span className="dc-chip" key={x}>#{x}<button onClick={()=>void removeInterest(x)} aria-label={'Supprimer '+x}><X size={13}/></button></span>)}</div></section>
      <section style={card}><div className="dc-row-between"><div><h2>Galerie personnelle</h2><p style={muted}>Images que tu choisis de présenter sur ton profil.</p></div><button style={action} disabled={busy} onClick={()=>galleryInput.current?.click()}><ImagePlus size={16}/> Ajouter une image</button></div><input ref={galleryInput} hidden type="file" accept="image/*" onChange={e=>void uploadGallery(e.target.files?.[0])}/><div className="dc-gallery-grid">{gallery.map(item=><article key={item.id}><img src={item.signedUrl} alt="Image de galerie"/><button onClick={()=>void removeGallery(item)} aria-label="Supprimer"><Trash2 size={15}/></button></article>)}</div>{gallery.length===0&&<p style={muted}>Ta galerie est vide pour le moment.</p>}</section>
    </>}
    {page==='Découverte avancée'&&<section style={card}><div className="dc-row-between"><div><h2>Membres à découvrir</h2><p style={muted}>Recherche par nom, identifiant ou centres d’intérêt.</p></div><Compass size={22}/></div><div className="dc-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher un sujet ou un membre…"/></div><div className="dc-person-list">{filteredPeople.map(p=><article key={p.id}><div className="dc-avatar">{p.display_name.slice(0,2).toUpperCase()}</div><div><strong>{p.display_name}</strong><small>@{p.username??'membre'}</small><p>{p.bio}</p></div></article>)}</div></section>}
    {page==='Collections'&&<><section style={card}><h2>Créer une collection</h2><p style={muted}>Donne un nom de 2 à 60 caractères à ta collection.</p><div className="dc-row-between"><input value={collectionName} onChange={e=>setCollectionName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!busy)void createCollection()}} maxLength={60} placeholder="Ex. Inspirations, À lire…" style={{...field,flex:1,margin:0}}/><button type="button" style={{...action,opacity:busy||collectionName.trim().length<2?.55:1}} disabled={busy||collectionName.trim().length<2} onClick={()=>void createCollection()}>{busy?'Création…':<><Plus size={15}/> Créer</>}</button></div></section><section style={card}><h2>Classer une publication enregistrée</h2><p style={muted}>Choisis une publication déjà sauvegardée et une collection.</p><select style={field} value={selectedPost} onChange={e=>setSelectedPost(e.target.value)}><option value="">Choisir une publication enregistrée</option>{savedIds.map(id=><option key={id} value={id}>Publication · {id.slice(0,8)}</option>)}</select><select style={field} value={selectedCollection} onChange={e=>setSelectedCollection(e.target.value)}><option value="">Choisir une collection</option>{collections.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button style={{...action,marginTop:12}} onClick={addToCollection} disabled={!selectedPost||!selectedCollection}>Ajouter à la collection</button></section><section style={card}><h2>Mes collections</h2>{collections.map(c=><article className="dc-collection-row" key={c.id}><div><strong>{c.name}</strong><small>Créée le {new Date(c.created_at).toLocaleDateString('fr-FR')}</small></div><button style={soft} onClick={()=>void deleteCollection(c.id)}><Trash2 size={14}/> Supprimer</button></article>)}{collections.length===0&&<p style={muted}>Aucune collection pour l’instant.</p>}</section></>}
    {page==='Notifications avancées'&&<section style={card}><div className="dc-row-between"><div><h2>Centre de notifications</h2><p style={muted}>Messages, mentions et activité de ton compte.</p></div><Bell size={22}/></div>{notifications.map(n=><article className={n.read_at?'dc-notice':'dc-notice unread'} key={n.id} onClick={()=>void markRead(n.id)}><p>{n.body}</p><small>{new Date(n.created_at).toLocaleString('fr-FR')} · {n.read_at?'Lu':'Non lu'}</small></article>)}{notifications.length===0&&<p style={muted}>Aucune notification.</p>}</section>}
    {page==='Confidentialité avancée'&&<><section style={card}><div className="dc-row-between"><div><h2>Préférences du compte</h2><p style={muted}>Ces choix sont enregistrés dans ton espace personnel.</p></div><Shield size={22}/></div><label className="dc-setting">Visibilité du profil<select value={privacy.profile_visibility} onChange={e=>setPrivacy(v=>({...v,profile_visibility:e.target.value}))}><option value="public">Visible par les membres</option><option value="followers">Abonnés uniquement (préférence)</option></select></label><label className="dc-setting">Qui peut envoyer une demande de message ?<select value={privacy.allow_messages_from} onChange={e=>setPrivacy(v=>({...v,allow_messages_from:e.target.value}))}><option value="everyone">Tout le monde</option><option value="following">Les comptes suivis</option><option value="nobody">Personne</option></select></label><label className="dc-setting dc-check"><input type="checkbox" checked={privacy.allow_comments} onChange={e=>setPrivacy(v=>({...v,allow_comments:e.target.checked}))}/> Autoriser les commentaires sur mes publications</label><button style={action} onClick={savePrivacy}>Enregistrer mes préférences</button><p style={muted}>Les préférences sont stockées côté serveur. Les contrôles d’accès doivent aussi être appliqués aux opérations concernées pour constituer une protection effective.</p></section><section style={card}><h2>Comptes bloqués</h2><div className="dc-row-between"><select style={{...field,flex:1,margin:0}} value={blockTarget} onChange={e=>setBlockTarget(e.target.value)}><option value="">Choisir un membre</option>{people.filter(p=>!blocks.some(b=>b.blocked_id===p.id)).map(p=><option key={p.id} value={p.id}>{p.display_name}</option>)}</select><button style={action} disabled={!blockTarget} onClick={blockPerson}>Bloquer</button></div>{blocks.map(b=><article className="dc-collection-row" key={b.blocked_id}><strong>{b.person?.display_name??'Membre'}</strong><button style={soft} onClick={()=>void unblock(b.blocked_id)}>Débloquer</button></article>)}</section></>}
    {page==='Création avancée'&&<><section style={card}><div className="dc-row-between"><div><h2>Créer un sondage</h2><p style={muted}>Publie une question avec 2 à 6 choix.</p></div><Vote size={22}/></div><input value={pollQuestion} onChange={e=>setPollQuestion(e.target.value)} maxLength={180} placeholder="Ta question…" style={field}/>{pollOptions.map((v,i)=><div key={i} className="dc-row-between"><input value={v} onChange={e=>setPollOptions(old=>old.map((x,j)=>j===i?e.target.value:x))} maxLength={80} placeholder={'Choix '+(i+1)} style={{...field,flex:1}}/>{pollOptions.length>2&&<button style={soft} onClick={()=>setPollOptions(old=>old.filter((_,j)=>j!==i))}><X size={14}/></button>}</div>)}{pollOptions.length<6&&<button style={soft} onClick={()=>setPollOptions(v=>[...v,''])}><Plus size={14}/> Ajouter un choix</button>}<div style={{marginTop:14}}><button style={action} disabled={busy} onClick={createPoll}>{busy?'Publication…':'Publier le sondage'}</button></div></section><section style={card}><h2>Sondages récents</h2>{polls.map(p=><article className="dc-poll-card" key={p.id}><strong>{p.question}</strong>{p.options.map((o,i)=><button key={i} className={votes[p.id]===i?'dc-poll-option selected':'dc-poll-option'} disabled={votes[p.id]!==undefined} onClick={()=>void vote(p,i)}>{o}{votes[p.id]===i?' · Ton vote':''}</button>)}</article>)}{polls.length===0&&<p style={muted}>Aucun sondage disponible.</p>}</section></>}
    {page==='Mon activité'&&<section style={card}><div className="dc-row-between"><div><h2>Historique personnel</h2><p style={muted}>Actions enregistrées depuis l’ajout de cet espace.</p></div><Activity size={22}/></div>{activity.map(a=><article className="dc-activity-row" key={a.id}><strong>{a.action}</strong><small>{new Date(a.created_at).toLocaleString('fr-FR')}</small></article>)}{activity.length===0&&<p style={muted}>Aucune activité enregistrée pour le moment.</p>}</section>}
    <div className="dc-page-footer"><button style={soft} onClick={()=>onNavigate('Mon espace')}>← Retour à mon espace</button></div>
  </section>
}
