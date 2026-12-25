import { useEffect, useMemo, useState } from 'react'
import { Award, Cake, Eye, Gift, Globe, Link2, Plus, Users, X } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Props = { userId:string; onlineUserIds:string[]; isAdmin:boolean; onNavigate:(page:string)=>void; onNotice:(message:string)=>void }
type Person = { id:string; username:string|null; display_name:string }
type Circle = { id:string; owner_id:string; name:string; description:string }
type Badge = { id:string; name:string; description:string; icon:string }
type MiniPage = { id:string; slug:string; title:string; bio:string; theme:string; links:Array<{label:string;url:string}>; published:boolean }

const card:React.CSSProperties={background:'#fffdfa',border:'1px solid #f0e5dc',borderRadius:15,padding:18,marginTop:14}
const field:React.CSSProperties={width:'100%',padding:'11px 12px',border:'1px solid #eadfd6',borderRadius:9,background:'#fff',font:'inherit',fontSize:12,marginTop:7,boxSizing:'border-box'}
const primary:React.CSSProperties={border:0,borderRadius:9,padding:'10px 13px',background:'#ff812e',color:'#fff',fontWeight:700,fontSize:12,cursor:'pointer'}
const soft:React.CSSProperties={border:'1px solid #eadfd6',borderRadius:9,padding:'9px 12px',background:'#fff',fontSize:12,cursor:'pointer'}
const muted:React.CSSProperties={fontSize:12,color:'#92847b'}

export default function MemberFeatures({userId,onlineUserIds,isAdmin,onNavigate,onNotice}:Props){
  const [tab,setTab]=useState<'visits'|'circles'|'badges'|'birthday'|'mini'>('visits')
  const [visits,setVisits]=useState<Array<{viewer_id:string;visited_at:string;person?:Person}>>([])
  const [circles,setCircles]=useState<Circle[]>([])
  const [activeCircle,setActiveCircle]=useState('')
  const [circleMembers,setCircleMembers]=useState<Array<{user_id:string;person?:Person}>>([])
  const [circlePosts,setCirclePosts]=useState<Array<{id:string;post_id:string;user_id:string;caption?:string}>>([])
  const [circleName,setCircleName]=useState('')
  const [circleDescription,setCircleDescription]=useState('')
  const [memberSearch,setMemberSearch]=useState('')
  const [memberResults,setMemberResults]=useState<Person[]>([])
  const [myPosts,setMyPosts]=useState<Array<{id:string;caption:string}>>([])
  const [sharePostId,setSharePostId]=useState('')
  const [badges,setBadges]=useState<Badge[]>([])
  const [earned,setEarned]=useState<Array<{badge_id:string;awarded_at:string;note:string}>>([])
  const [awardUsername,setAwardUsername]=useState('')
  const [awardBadgeId,setAwardBadgeId]=useState('')
  const [birthdayMonth,setBirthdayMonth]=useState('')
  const [birthdayDay,setBirthdayDay]=useState('')
  const [birthdayVisibility,setBirthdayVisibility]=useState('private')
  const [birthdayRows,setBirthdayRows]=useState<Array<{user_id:string;birthday_month:number;birthday_day:number;show_year:boolean;person?:Person}>>([])
  const [mini,setMini]=useState<MiniPage|null>(null)
  const [miniTitle,setMiniTitle]=useState('')
  const [miniSlug,setMiniSlug]=useState('')
  const [miniBio,setMiniBio]=useState('')
  const [miniTheme,setMiniTheme]=useState('orange')
  const [miniLinks,setMiniLinks]=useState<Array<{label:string;url:string}>>([{label:'Mon site',url:''}])
  const [miniPublished,setMiniPublished]=useState(false)
  const [busy,setBusy]=useState(false)
  const [publicMini,setPublicMini]=useState<MiniPage|null>(null)
  const [publicMiniOwner,setPublicMiniOwner]=useState<Person|null>(null)

  async function loadVisits(){
    if(!supabase)return
    const {data,error}=await supabase.from('dc_profile_visits').select('viewer_id,visited_at').eq('profile_id',userId).order('visited_at',{ascending:false}).limit(100)
    if(error){onNotice('Visites de profil indisponibles : '+error.message);return}
    const ids=[...new Set((data??[]).map(x=>x.viewer_id))]
    const {data:people}=ids.length?await supabase.from('dc_profiles').select('id,username,display_name').in('id',ids):{data:[] as Person[]}
    setVisits((data??[]).map(v=>({...v,person:(people??[]).find(p=>p.id===v.viewer_id) as Person|undefined})))
  }
  async function loadCircles(){
    if(!supabase)return
    const {data,error}=await supabase.from('dc_private_circles').select('id,owner_id,name,description').order('created_at',{ascending:false})
    if(error){onNotice('Cercles privés indisponibles : '+error.message);return}
    setCircles(data??[])
    if(!activeCircle&&data?.[0])setActiveCircle(data[0].id)
  }
  async function loadCircleDetails(id:string){
    if(!supabase||!id)return
    const [m,p]=await Promise.all([
      supabase.from('dc_private_circle_members').select('user_id').eq('circle_id',id),
      supabase.from('dc_private_circle_posts').select('id,post_id,user_id').eq('circle_id',id).order('created_at',{ascending:false})
    ])
    const ids=[...new Set((m.data??[]).map(x=>x.user_id))]
    const postIds=(p.data??[]).map(x=>x.post_id)
    const [{data:people},{data:posts}]=await Promise.all([
      ids.length?supabase.from('dc_profiles').select('id,username,display_name').in('id',ids):Promise.resolve({data:[] as Person[]}),
      postIds.length?supabase.from('dc_posts').select('id,caption').in('id',postIds):Promise.resolve({data:[] as Array<{id:string;caption:string}>})
    ])
    setCircleMembers((m.data??[]).map(x=>({user_id:x.user_id,person:(people??[]).find(v=>v.id===x.user_id) as Person|undefined})))
    setCirclePosts((p.data??[]).map(x=>({...x,caption:posts?.find(v=>v.id===x.post_id)?.caption??'Publication partagée'})))
  }
  async function loadBadges(){
    if(!supabase)return
    const [b,e]=await Promise.all([
      supabase.from('dc_badges').select('id,name,description,icon').order('name'),
      supabase.from('dc_user_badges').select('badge_id,awarded_at,note').eq('user_id',userId).order('awarded_at',{ascending:false})
    ])
    setBadges(b.data??[]);setEarned(e.data??[])
  }
  async function loadBirthday(){
    if(!supabase)return
    const [mine,all]=await Promise.all([
      supabase.from('dc_profile_birthdays').select('birthday_month,birthday_day,visibility').eq('user_id',userId).maybeSingle(),
      supabase.from('dc_profile_birthdays').select('user_id,birthday_month,birthday_day,show_year').neq('user_id',userId)
    ])
    if(mine.data){setBirthdayMonth(String(mine.data.birthday_month));setBirthdayDay(String(mine.data.birthday_day));setBirthdayVisibility(mine.data.visibility)}
    const ids=(all.data??[]).map(x=>x.user_id)
    const {data:people}=ids.length?await supabase.from('dc_profiles').select('id,username,display_name').in('id',ids):{data:[] as Person[]}
    setBirthdayRows((all.data??[]).map(x=>({...x,person:(people??[]).find(p=>p.id===x.user_id) as Person|undefined})))
  }
  async function loadMini(){
    if(!supabase)return
    const {data,error}=await supabase.from('dc_mini_pages').select('*').eq('user_id',userId).maybeSingle()
    if(error){onNotice('Mini-page indisponible : '+error.message);return}
    if(data){const links=Array.isArray(data.links)?data.links:[];setMini({...data,links});setMiniTitle(data.title);setMiniSlug(data.slug);setMiniBio(data.bio);setMiniTheme(data.theme);setMiniLinks(links.length?links:[{label:'Mon site',url:''}]);setMiniPublished(data.published)}
  }
  useEffect(()=>{
    if(tab==='visits')void loadVisits()
    if(tab==='circles'){void loadCircles();void loadMyPosts()}
    if(tab==='badges')void loadBadges()
    if(tab==='birthday')void loadBirthday()
    if(tab==='mini')void loadMini()
  },[tab,userId])
  useEffect(()=>{if(activeCircle)void loadCircleDetails(activeCircle)},[activeCircle])

  async function loadMyPosts(){
    if(!supabase)return
    const {data}=await supabase.from('dc_posts').select('id,caption').eq('user_id',userId).order('created_at',{ascending:false}).limit(50)
    setMyPosts(data??[])
  }
  async function createCircle(){
    if(!supabase||circleName.trim().length<2)return
    setBusy(true)
    const {data,error}=await supabase.from('dc_private_circles').insert({owner_id:userId,name:circleName.trim(),description:circleDescription.trim()}).select('id,owner_id,name,description').single()
    if(!error&&data){
      const membership=await supabase.from('dc_private_circle_members').insert({circle_id:data.id,user_id:userId,added_by:userId})
      if(membership.error){await supabase.from('dc_private_circles').delete().eq('id',data.id);onNotice('Création du cercle impossible : '+membership.error.message)}
      else{setCircles(v=>[data,...v]);setActiveCircle(data.id);setCircleName('');setCircleDescription('');onNotice('Cercle privé créé.')}
    }else onNotice('Création du cercle impossible : '+error?.message)
    setBusy(false)
  }
  async function searchMembers(){
    if(!supabase||memberSearch.trim().length<2)return
    const term=memberSearch.trim().replace(/^@/,'')
    const {data,error}=await supabase.from('dc_profiles').select('id,username,display_name').neq('id',userId).or('username.ilike.%'+term+'%,display_name.ilike.%'+term+'%').limit(8)
    if(error){onNotice(error.message);return}
    setMemberResults(data??[])
  }
  async function addMember(person:Person){
    if(!supabase||!activeCircle)return
    const circle=circles.find(c=>c.id===activeCircle)
    if(circle?.owner_id!==userId){onNotice('Seul le propriétaire peut inviter des membres.');return}
    const {error}=await supabase.from('dc_private_circle_members').insert({circle_id:activeCircle,user_id:person.id,added_by:userId})
    if(error){onNotice(error.code==='23505'?'Cette personne est déjà membre.':'Invitation impossible : '+error.message);return}
    setMemberResults([]);setMemberSearch('');await loadCircleDetails(activeCircle);onNotice('Membre ajouté au cercle.')
  }
  async function shareToCircle(){
    if(!supabase||!activeCircle||!sharePostId)return
    const {error}=await supabase.from('dc_private_circle_posts').insert({circle_id:activeCircle,post_id:sharePostId,user_id:userId})
    if(error){onNotice('Partage impossible : '+error.message);return}
    setSharePostId('');await loadCircleDetails(activeCircle);onNotice('Publication partagée dans le cercle.')
  }
  async function removeMember(id:string){
    if(!supabase||!activeCircle)return
    const {error}=await supabase.from('dc_private_circle_members').delete().eq('circle_id',activeCircle).eq('user_id',id)
    if(error){onNotice('Retrait impossible : '+error.message);return}
    await loadCircleDetails(activeCircle)
  }
  async function awardBadge(){
    if(!supabase||!awardUsername.trim()||!awardBadgeId)return
    const {data:person}=await supabase.from('dc_profiles').select('id,username,display_name').eq('username',awardUsername.trim().replace(/^@/,'')).maybeSingle()
    if(!person){onNotice('Membre introuvable.');return}
    const {error}=await supabase.from('dc_user_badges').insert({user_id:person.id,badge_id:awardBadgeId,awarded_by:userId,note:'Récompense attribuée par la modération'})
    if(error){onNotice(error.code==='23505'?'Ce membre possède déjà ce badge.':'Attribution impossible : '+error.message);return}
    setAwardUsername('');setAwardBadgeId('');onNotice('Badge attribué.')
  }
  async function saveBirthday(){
    if(!supabase||!birthdayMonth||!birthdayDay)return
    const month=Number(birthdayMonth),day=Number(birthdayDay)
    if(day>new Date(2000,month,0).getDate()){onNotice('Choisis un jour valide pour ce mois.');return}
    const {error}=await supabase.from('dc_profile_birthdays').upsert({user_id:userId,birthday_month:month,birthday_day:day,visibility:birthdayVisibility,show_year:false,updated_at:new Date().toISOString()},{onConflict:'user_id'})
    if(error){onNotice('Enregistrement impossible : '+error.message);return}
    onNotice('Préférences d’anniversaire enregistrées.')
  }
  async function saveMini(){
    if(!supabase||miniTitle.trim().length<2||miniSlug.trim().length<3)return
    const slug=miniSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'')
    const links=miniLinks.filter(x=>x.label.trim()&&/^https?:\/\//i.test(x.url.trim())).slice(0,8).map(x=>({label:x.label.trim().slice(0,40),url:x.url.trim()}))
    setBusy(true)
    const payload={user_id:userId,slug,title:miniTitle.trim(),bio:miniBio.trim(),theme:miniTheme,links,published:miniPublished,updated_at:new Date().toISOString()}
    const {data,error}=await supabase.from('dc_mini_pages').upsert(payload,{onConflict:'user_id'}).select('*').single()
    setBusy(false)
    if(error){onNotice('Mini-page non enregistrée : '+error.message);return}
    setMini({...data,links:Array.isArray(data.links)?data.links:[]});onNotice('Mini-page enregistrée.')
  }
  const earnedIds=useMemo(()=>new Set(earned.map(x=>x.badge_id)),[earned])
  const nextBirthdays=useMemo(()=>birthdayRows.map(x=>{const now=new Date();const next=new Date(now.getFullYear(),x.birthday_month-1,x.birthday_day,12);if(next<new Date(now.getFullYear(),now.getMonth(),now.getDate()))next.setFullYear(now.getFullYear()+1);return {...x,next}}).filter(x=>x.next.getTime()-Date.now()<30*86400000).sort((a,b)=>a.next.getTime()-b.next.getTime()),[birthdayRows])
  const sharedUrl=mini?window.location.origin+'/?mini='+encodeURIComponent(mini.slug):''

  useEffect(()=>{
    const slug=new URLSearchParams(window.location.search).get('mini')
    if(!slug||!supabase)return
    let alive=true
    async function loadPublic(){
      const {data}=await supabase!.from('dc_mini_pages').select('*').eq('slug',slug).eq('published',true).maybeSingle()
      if(!alive||!data)return
      setPublicMini({...data,links:Array.isArray(data.links)?data.links:[]})
      const {data:owner}=await supabase!.from('dc_profiles').select('id,username,display_name').eq('id',data.user_id).maybeSingle()
      if(alive)setPublicMiniOwner(owner as Person|null)
    }
    void loadPublic();return()=>{alive=false}
  },[])

  if(publicMini)return <section className={'dc-mini-public dc-mini-'+publicMini.theme}><div className="dc-mini-public-card"><span className="eyebrow">DEV CONNECT · MINI-PAGE</span><h1>{publicMini.title}</h1><p>{publicMini.bio}</p><small>Par {publicMiniOwner?.display_name||'Membre DEV CONNECT'} · @{publicMiniOwner?.username||'membre'}</small><div className="dc-mini-links">{publicMini.links.map((link,i)=><a key={i} href={link.url} target="_blank" rel="noreferrer"><Link2 size={15}/>{link.label}</a>)}</div><button style={soft} onClick={()=>{window.history.replaceState({},'',window.location.pathname);setPublicMini(null)}}>Retour à DEV CONNECT</button></div></section>

  return <section className="right-card dc-member-features">
    <div className="eyebrow">DEV CONNECT · FONCTIONNALITÉS MEMBRES</div>
    <h1>Plus de <span>connexions.</span></h1>
    <p style={muted}>Des outils pour découvrir, partager et valoriser la communauté. <strong>{onlineUserIds.length} membre(s) en ligne</strong></p>
    <div className="dc-feature-tabs">
      {([{id:'visits',label:'Visites',icon:Eye},{id:'circles',label:'Cercles',icon:Users},{id:'badges',label:'Badges',icon:Award},{id:'birthday',label:'Anniversaires',icon:Cake},{id:'mini',label:'Mini-page',icon:Globe}] as const).map(item=><button key={item.id} className={tab===item.id?'active':''} onClick={()=>setTab(item.id)}><item.icon size={15}/>{item.label}</button>)}
      <button onClick={()=>onNavigate('Collections')}>Collections</button><button onClick={()=>onNavigate('Création avancée')}>Sondages</button><button onClick={()=>onNavigate('Mon activité')}>Activité</button>
    </div>

    {tab==='visits'&&<section style={card}><div className="dc-row-between"><div><h2>Qui a consulté ton profil ?</h2><p style={muted}>Une seule visite par personne et par jour est conservée.</p></div><button style={soft} onClick={()=>void loadVisits()}>Actualiser</button></div>{visits.length===0?<p style={muted}>Aucune visite enregistrée pour le moment.</p>:visits.map(v=><div key={v.viewer_id} className="dc-feature-row"><span className="dc-feature-avatar">{(v.person?.display_name||'M').slice(0,1).toUpperCase()}</span><div><strong>{v.person?.display_name||'Membre'}</strong><small>@{v.person?.username||'membre'} · {new Date(v.visited_at).toLocaleString('fr-FR')}</small></div></div>)}</section>}

    {tab==='circles'&&<section style={card}><h2>Cercles privés</h2><p style={muted}>Crée un cercle et partage des publications uniquement avec ses membres.</p><div className="dc-feature-create"><input value={circleName} onChange={e=>setCircleName(e.target.value)} placeholder="Nom du cercle" style={field}/><input value={circleDescription} onChange={e=>setCircleDescription(e.target.value)} placeholder="Description (facultatif)" style={field}/><button style={primary} disabled={busy||circleName.trim().length<2} onClick={()=>void createCircle()}><Plus size={14}/> Créer le cercle</button></div>
      {circles.length>0&&<><select value={activeCircle} onChange={e=>setActiveCircle(e.target.value)} style={field}>{circles.map(c=><option key={c.id} value={c.id}>{c.name}{c.owner_id===userId?' · propriétaire':''}</option>)}</select>{(()=>{const circle=circles.find(c=>c.id===activeCircle);const isOwner=circle?.owner_id===userId;return <><div className="dc-row-between"><strong>{circle?.name}</strong><span style={muted}>{circleMembers.length} membre(s)</span></div>{isOwner&&<><div className="dc-feature-create"><input value={memberSearch} onChange={e=>setMemberSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&void searchMembers()} placeholder="Rechercher un membre par nom ou @identifiant" style={field}/><button style={soft} onClick={()=>void searchMembers()}>Rechercher</button></div>{memberResults.map(p=><div className="dc-feature-row" key={p.id}><div><strong>{p.display_name}</strong><small>@{p.username||'membre'}</small></div><button style={soft} onClick={()=>void addMember(p)}>Inviter</button></div>)}</>}{circleMembers.map(m=><div className="dc-feature-row" key={m.user_id}><div><strong>{m.person?.display_name||'Membre'}</strong><small>{m.user_id===circle?.owner_id?'Propriétaire':'Membre'}</small></div>{isOwner&&m.user_id!==userId&&<button style={soft} onClick={()=>void removeMember(m.user_id)}>Retirer</button>}</div>)}<div className="dc-feature-create"><select value={sharePostId} onChange={e=>setSharePostId(e.target.value)} style={field}><option value="">Choisir une de tes publications</option>{myPosts.map(p=><option key={p.id} value={p.id}>{p.caption.slice(0,65)||'Publication sans texte'}</option>)}</select><button style={primary} disabled={!sharePostId} onClick={()=>void shareToCircle()}>Partager au cercle</button></div>{circlePosts.map(p=><div className="dc-feature-row" key={p.id}><div><strong>{p.caption||'Publication partagée'}</strong><small>Partagée par {p.user_id===userId?'toi':'un membre'}</small></div></div>)}</>})()}</>}
    </section>}

    {tab==='badges'&&<section style={card}><div className="dc-row-between"><div><h2>Badges et récompenses</h2><p style={muted}>Les récompenses attribuées par l’équipe apparaissent ici.</p></div><span className="dc-feature-count">{earned.length}/{badges.length}</span></div><div className="dc-badge-grid">{badges.map(b=><div key={b.id} className={earnedIds.has(b.id)?'dc-badge-card earned':'dc-badge-card'}><span>{b.icon}</span><strong>{b.name}</strong><small>{b.description}</small><em>{earnedIds.has(b.id)?'Obtenu':'À obtenir'}</em></div>)}</div>{earned.length>0&&<div style={{marginTop:14}}>{earned.map(e=><p key={e.badge_id} style={muted}>✓ {badges.find(b=>b.id===e.badge_id)?.name} · {new Date(e.awarded_at).toLocaleDateString('fr-FR')}</p>)}</div>}{/* Admin award controls are rendered by the admin-only panel below. */}</section>}

    {tab==='birthday'&&<section style={card}><h2>Anniversaires</h2><p style={muted}>Ta date reste privée par défaut. L’année de naissance n’est jamais affichée aux autres membres.</p><div className="dc-feature-create"><label style={{flex:1,fontSize:12}}>Mois<select value={birthdayMonth} onChange={e=>setBirthdayMonth(e.target.value)} style={field}><option value="">Choisir</option>{['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'].map((m,i)=><option key={m} value={i+1}>{m}</option>)}</select></label><label style={{flex:1,fontSize:12}}>Jour<select value={birthdayDay} onChange={e=>setBirthdayDay(e.target.value)} style={field}><option value="">Choisir</option>{Array.from({length:birthdayMonth?new Date(2000,Number(birthdayMonth),0).getDate():31},(_,i)=>i+1).map(d=><option key={d} value={d}>{d}</option>)}</select></label></div><label style={{display:'block',fontSize:12,marginTop:12}}>Qui peut la voir ?<select value={birthdayVisibility} onChange={e=>setBirthdayVisibility(e.target.value)} style={field}><option value="private">Moi uniquement</option><option value="followers">Mes abonnés</option><option value="public">Tous les membres</option></select></label><button style={{...primary,marginTop:12}} onClick={()=>void saveBirthday()}>Enregistrer mes préférences</button><h3 style={{marginTop:24}}>Anniversaires à venir</h3>{nextBirthdays.length===0?<p style={muted}>Aucun anniversaire visible dans les 30 prochains jours.</p>:nextBirthdays.map(b=><div className="dc-feature-row" key={b.user_id}><span className="dc-feature-avatar">🎂</span><div><strong>{b.person?.display_name||'Membre'}</strong><small>{new Date(2000,b.birthday_month-1,b.birthday_day,12).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}</small></div></div>)}</section>}

    {tab==='mini'&&<section style={card}><div className="dc-row-between"><div><h2>Ta mini-page publique</h2><p style={muted}>Un petit espace partageable pour présenter tes liens et tes projets.</p></div><Globe size={20}/></div><label style={{display:'block',fontSize:12}}>Titre<input value={miniTitle} onChange={e=>setMiniTitle(e.target.value)} maxLength={80} style={field} placeholder="Mon univers"/></label><label style={{display:'block',fontSize:12}}>Adresse personnalisée<input value={miniSlug} onChange={e=>setMiniSlug(e.target.value)} maxLength={31} style={field} placeholder="mon-espace"/></label><label style={{display:'block',fontSize:12}}>Présentation<textarea value={miniBio} onChange={e=>setMiniBio(e.target.value)} maxLength={500} rows={3} style={field}/></label><label style={{display:'block',fontSize:12}}>Thème<select value={miniTheme} onChange={e=>setMiniTheme(e.target.value)} style={field}><option value="orange">Orange</option><option value="violet">Violet</option><option value="blue">Bleu</option><option value="mint">Menthe</option><option value="dark">Sombre</option></select></label><h3 style={{marginTop:18}}>Liens</h3>{miniLinks.map((link,i)=><div className="dc-feature-create" key={i}><input value={link.label} onChange={e=>setMiniLinks(v=>v.map((x,j)=>j===i?{...x,label:e.target.value}:x))} placeholder="Nom du lien" style={field}/><input value={link.url} onChange={e=>setMiniLinks(v=>v.map((x,j)=>j===i?{...x,url:e.target.value}:x))} placeholder="https://…" style={field}/><button style={soft} onClick={()=>setMiniLinks(v=>v.filter((_,j)=>j!==i))}><X size={14}/></button></div>)}{miniLinks.length<8&&<button style={soft} onClick={()=>setMiniLinks(v=>[...v,{label:'',url:''}])}><Plus size={14}/> Ajouter un lien</button>}<label style={{display:'flex',gap:9,alignItems:'center',fontSize:12,marginTop:16}}><input type="checkbox" checked={miniPublished} onChange={e=>setMiniPublished(e.target.checked)}/> Publier ma mini-page</label><button style={{...primary,marginTop:12}} disabled={busy} onClick={()=>void saveMini()}>{busy?'Enregistrement…':'Enregistrer la mini-page'}</button>{mini&&<div style={{marginTop:14,padding:12,background:'#fff7f0',borderRadius:10}}><div style={{fontSize:11,color:'#92847b'}}>Lien de partage</div><a href={sharedUrl} target="_blank" rel="noreferrer">{sharedUrl}</a><button style={{...soft,marginLeft:8}} onClick={()=>{void navigator.clipboard?.writeText(sharedUrl);onNotice('Lien copié.')}}><Link2 size={13}/> Copier</button></div>}</section>}

    {tab==='badges'&&<section style={card}><div className="dc-row-between"><strong>Outils de récompense</strong><Gift size={18}/></div><p style={muted}>L’attribution est réservée à l’équipe de modération.</p><AdminAwardForm isAdmin={isAdmin} awardUsername={awardUsername} setAwardUsername={setAwardUsername} awardBadge={awardBadgeId} setAwardBadge={setAwardBadgeId} badges={badges} onAward={awardBadge}/></section>}
  </section>
}

function AdminAwardForm({isAdmin,awardUsername,setAwardUsername,awardBadge,setAwardBadge,badges,onAward}:{isAdmin:boolean;awardUsername:string;setAwardUsername:(v:string)=>void;awardBadge:string;setAwardBadge:(v:string)=>void;badges:Badge[];onAward:()=>void}){
  if(!isAdmin)return null
  return <div className="dc-feature-create"><input value={awardUsername} onChange={e=>setAwardUsername(e.target.value)} placeholder="@identifiant du membre" style={field}/><select value={awardBadge} onChange={e=>setAwardBadge(e.target.value)} style={field}><option value="">Choisir un badge</option>{badges.map(b=><option key={b.id} value={b.id}>{b.icon} {b.name}</option>)}</select><button style={primary} onClick={onAward}>Attribuer</button></div>
}
