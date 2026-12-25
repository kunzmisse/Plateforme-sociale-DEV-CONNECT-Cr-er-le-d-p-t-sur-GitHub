import { useEffect, useMemo, useState } from 'react'
import { Bookmark, Grid3X3, Heart, Image as ImageIcon, Play, UserPlus, Users, ArrowLeft, Settings2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Profile = { id:string; username:string|null; display_name:string; bio?:string|null; avatar_path?:string|null }
type Post = { id:string; user_id:string; caption:string; media_type:'text'|'image'|'video'; media_path:string|null; created_at:string; mediaUrl?:string; likes:number; comments:number; saved?:boolean }
type Gallery = { id:string; media_path:string; caption:string|null; url?:string }
type Props = { userId:string; profileId:string; ownProfile:Profile|null; verified:boolean; onNavigate:(page:string)=>void; onEdit:()=>void; onNotice:(message:string)=>void }

const tabs = [
  {id:'posts',label:'Publications',icon:Grid3X3},
  {id:'reels',label:'Reels',icon:Play},
  {id:'reposts',label:'Reposts',icon:Users},
  {id:'liked',label:'J’aime',icon:Heart},
  {id:'saved',label:'Enregistrés',icon:Bookmark},
  {id:'gallery',label:'Galerie',icon:ImageIcon},
] as const

export default function ProfileDashboard({userId,profileId,ownProfile,verified,onNavigate,onEdit,onNotice}:Props){
  const [profile,setProfile]=useState<Profile|null>(null)
  const [posts,setPosts]=useState<Post[]>([])
  const [gallery,setGallery]=useState<Gallery[]>([])
  const [likedPosts,setLikedPosts]=useState<Post[]>([])
  const [savedPosts,setSavedPosts]=useState<Post[]>([])
  const [repostPosts,setRepostPosts]=useState<Post[]>([])
  const [tab,setTab]=useState<(typeof tabs)[number]['id']>('posts')
  const [counts,setCounts]=useState({posts:0,followers:0,following:0,likes:0})
  const [isFollowing,setIsFollowing]=useState(false)
  const [busy,setBusy]=useState(true)
  const [profileStyle,setProfileStyle]=useState({banner_url:'',accent_color:'#ff812e',profile_link:''})
  const [styleBusy,setStyleBusy]=useState(false)
  const isOwn=profileId===userId

  useEffect(()=>{
    if(!supabase||!profileId||isOwn)return
    void supabase.from('dc_profile_visits').insert({profile_id:profileId,viewer_id:userId}).then(({error})=>{
      if(error&&error.code!=='23505')console.warn('Visite de profil DEV CONNECT non enregistrée:',error.message)
    })
  },[profileId,userId,isOwn])

  useEffect(()=>{
    let alive=true
    async function load(){
      if(!supabase||!profileId){setBusy(false);return}
      setBusy(true)
      const [p,postCount,followers,following,postRows,followState,galleryRows]=await Promise.all([
        supabase.from('dc_profiles').select('id,username,display_name,bio,avatar_path').eq('id',profileId).maybeSingle(),
        supabase.from('dc_posts').select('id',{count:'exact',head:true}).eq('user_id',profileId),
        supabase.from('dc_follows').select('follower_id',{count:'exact',head:true}).eq('followed_id',profileId),
        supabase.from('dc_follows').select('followed_id',{count:'exact',head:true}).eq('follower_id',profileId),
        supabase.from('dc_posts').select('id,user_id,caption,media_type,media_path,created_at').eq('user_id',profileId).order('created_at',{ascending:false}).limit(100),
        !isOwn?supabase.from('dc_follows').select('follower_id').eq('follower_id',userId).eq('followed_id',profileId).maybeSingle():Promise.resolve({data:null,error:null}),
        supabase.from('dc_profile_gallery').select('id,media_path,caption').eq('user_id',profileId).order('position').order('created_at',{ascending:false}).limit(30)
      ])
      if(!alive)return
      const currentProfile=(p.data as Profile|null)??(isOwn?ownProfile:null)
      setProfile(currentProfile)
      const {data:style}=await supabase.from('dc_profile_customizations').select('banner_url,accent_color,profile_link').eq('user_id',profileId).maybeSingle();if(alive)setProfileStyle({banner_url:style?.banner_url??'',accent_color:style?.accent_color??'#ff812e',profile_link:style?.profile_link??''})
      setIsFollowing(!!followState.data)
      const rows=postRows.data??[]
      const ids=rows.map(x=>x.id)
      const [likes,comments,saved]=await Promise.all([
        ids.length?supabase.from('dc_likes').select('post_id').in('post_id',ids):Promise.resolve({data:[]}),
        ids.length?supabase.from('dc_comments').select('post_id').in('post_id',ids):Promise.resolve({data:[]}),
        isOwn?supabase.from('dc_saved_posts').select('post_id').eq('user_id',userId):Promise.resolve({data:[]})
      ])
      const savedIds=new Set((saved.data??[]).map(x=>x.post_id))
      const built=await Promise.all(rows.map(async row=>{
        let mediaUrl:string|undefined
        if(row.media_path){
          const bucket=row.media_type==='video'?'dev-connect-videos':'dev-connect-photos'
          const {data}=await supabase!.storage.from(bucket).createSignedUrl(row.media_path,3600)
          mediaUrl=data?.signedUrl
        }
        return {...row,mediaUrl,likes:(likes.data??[]).filter(x=>x.post_id===row.id).length,comments:(comments.data??[]).filter(x=>x.post_id===row.id).length,saved:savedIds.has(row.id)} as Post
      }))
      const galleryBuilt=await Promise.all((galleryRows.data??[]).map(async item=>{
        const {data}=await supabase!.storage.from('dev-connect-photos').createSignedUrl(item.media_path,3600)
        return {...item,url:data?.signedUrl} as Gallery
      }))
      const ownLikes=ids.length?await supabase.from('dc_likes').select('post_id',{count:'exact',head:true}).in('post_id',ids):{count:0}
      if(!alive)return
      setPosts(built);setGallery(galleryBuilt)
      setCounts({posts:postCount.count??0,followers:followers.count??0,following:following.count??0,likes:ownLikes.count??0})
      setBusy(false)
    }
    void load()
    return()=>{alive=false}
  },[profileId,userId,ownProfile?.id])

  const displayed=useMemo(()=>{
    if(tab==='reels')return posts.filter(p=>p.media_type==='video')
    if(tab==='liked')return likedPosts
    if(tab==='saved')return savedPosts
    if(tab==='reposts')return repostPosts
    if(tab==='gallery')return []
    return posts
  },[posts,likedPosts,savedPosts,repostPosts,tab])

  async function saveProfileStyle(){
    if(!supabase||!isOwn||styleBusy)return
    const banner=profileStyle.banner_url.trim(),link=profileStyle.profile_link.trim()
    if(banner&&!(banner.startsWith('https://')||banner.startsWith('http://'))){onNotice('La bannière doit être une URL http(s).');return}
    if(link&&!(link.startsWith('https://')||link.startsWith('http://'))){onNotice('Le lien du profil doit être une URL http(s).');return}
    setStyleBusy(true)
    const {error}=await supabase.from('dc_profile_customizations').upsert({user_id:userId,banner_url:banner||null,accent_color:profileStyle.accent_color,profile_link:link||null,updated_at:new Date().toISOString()},{onConflict:'user_id'})
    setStyleBusy(false)
    if(error){onNotice('Personnalisation non enregistrée : '+error.message);return}
    onNotice('Personnalisation du profil enregistrée.')
  }

  async function toggleFollow(){
    if(!supabase||isOwn)return
    const result=isFollowing
      ? await supabase.from('dc_follows').delete().eq('follower_id',userId).eq('followed_id',profileId)
      : await supabase.from('dc_follows').insert({follower_id:userId,followed_id:profileId})
    if(result.error){onNotice('Impossible de modifier l’abonnement : '+result.error.message);return}
    setIsFollowing(!isFollowing)
    setCounts(v=>({...v,followers:Math.max(0,v.followers+(isFollowing?-1:1))}))
  }

  async function loadLiked(){
    if(!supabase)return
    const {data,error}=await supabase.from('dc_likes').select('post_id').eq('user_id',profileId).order('created_at',{ascending:false}).limit(100)
    if(error){onNotice('Impossible de charger les J’aime : '+error.message);return}
    const ids=(data??[]).map(x=>x.post_id)
    if(!ids.length){setPosts(v=>v);return}
    const {data:rows}=await supabase.from('dc_posts').select('id,user_id,caption,media_type,media_path,created_at').in('id',ids).order('created_at',{ascending:false})
    const {data:likes}=await supabase.from('dc_likes').select('post_id').in('post_id',ids)
    const {data:comments}=await supabase.from('dc_comments').select('post_id').in('post_id',ids)
    const built=await Promise.all((rows??[]).map(async row=>{
      let mediaUrl:string|undefined
      if(row.media_path){const {data}=await supabase!.storage.from(row.media_type==='video'?'dev-connect-videos':'dev-connect-photos').createSignedUrl(row.media_path,3600);mediaUrl=data?.signedUrl}
      return {...row,mediaUrl,likes:(likes??[]).filter(x=>x.post_id===row.id).length,comments:(comments??[]).filter(x=>x.post_id===row.id).length} as Post
    }))
    setLikedPosts(built)
  }

  async function loadSaved(){
    if(!supabase||!isOwn)return
    const {data,error}=await supabase.from('dc_saved_posts').select('post_id').eq('user_id',userId).order('created_at',{ascending:false}).limit(100)
    if(error){onNotice('Impossible de charger les enregistrements : '+error.message);return}
    const ids=(data??[]).map(x=>x.post_id)
    if(!ids.length){setSavedPosts([]);return}
    const [{data:rows},{data:likes},{data:comments}]=await Promise.all([
      supabase.from('dc_posts').select('id,user_id,caption,media_type,media_path,created_at').in('id',ids),
      supabase.from('dc_likes').select('post_id').in('post_id',ids),
      supabase.from('dc_comments').select('post_id').in('post_id',ids)
    ])
    const ordered=(rows??[]).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))
    const built=await Promise.all(ordered.map(async row=>{
      let mediaUrl:string|undefined
      if(row.media_path){const {data}=await supabase!.storage.from(row.media_type==='video'?'dev-connect-videos':'dev-connect-photos').createSignedUrl(row.media_path,3600);mediaUrl=data?.signedUrl}
      return {...row,mediaUrl,likes:(likes??[]).filter(x=>x.post_id===row.id).length,comments:(comments??[]).filter(x=>x.post_id===row.id).length,saved:true} as Post
    }))
    setSavedPosts(built)
  }

  async function loadReposts(){
    if(!supabase)return
    const {data,error}=await supabase.from('dc_post_reposts').select('post_id,created_at').eq('user_id',profileId).order('created_at',{ascending:false}).limit(100)
    if(error){onNotice('Impossible de charger les reposts : '+error.message);return}
    const ids=(data??[]).map(x=>x.post_id)
    if(!ids.length){setRepostPosts([]);return}
    const [{data:rows},{data:likes},{data:comments}]=await Promise.all([
      supabase.from('dc_posts').select('id,user_id,caption,media_type,media_path,created_at').in('id',ids),
      supabase.from('dc_likes').select('post_id').in('post_id',ids),
      supabase.from('dc_comments').select('post_id').in('post_id',ids)
    ])
    const ordered=(rows??[]).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))
    const built=await Promise.all(ordered.map(async row=>{
      let mediaUrl:string|undefined
      if(row.media_path){const {data}=await supabase!.storage.from(row.media_type==='video'?'dev-connect-videos':'dev-connect-photos').createSignedUrl(row.media_path,3600);mediaUrl=data?.signedUrl}
      return {...row,mediaUrl,likes:(likes??[]).filter(x=>x.post_id===row.id).length,comments:(comments??[]).filter(x=>x.post_id===row.id).length} as Post
    }))
    setRepostPosts(built)
  }

  useEffect(()=>{if(tab==='liked'&&!isOwn){onNotice('Les J’aime des autres membres ne sont pas affichés.');setTab('posts')}else if(tab==='liked')void loadLiked();else if(tab==='saved')void loadSaved();else if(tab==='reposts')void loadReposts()},[tab,profileId])

  return <section className="right-card dc-profile-dashboard">
    <div className="dc-profile-toolbar"><button className="follow-button" onClick={()=>onNavigate('Accueil')}><ArrowLeft size={16}/> Retour</button><span>PROFIL DEV CONNECT</span>{isOwn&&<button className="follow-button" onClick={onEdit}><Settings2 size={15}/> Modifier</button>}</div>
    <header className="dc-profile-hero" style={{borderRadius:14,background:profileStyle.banner_url?`linear-gradient(90deg,#ffffffed,#ffffffc9),url(${profileStyle.banner_url}) center/cover`:undefined}}>
      <div className="dc-profile-avatar">{(profile?.display_name||'DC').slice(0,2).toUpperCase()}</div>
      <div className="dc-profile-identity"><h1 style={{color:profileStyle.accent_color}}>{profile?.display_name||'Profil membre'} {verified&&<span className="verified-badge">✓</span>}</h1><p>@{profile?.username||'membre'}</p>{profile?.bio&&<div className="dc-profile-bio">{profile.bio}</div>}{profileStyle.profile_link&&/^https?:\/\//i.test(profileStyle.profile_link)&&<a className="dc-profile-public-link" href={profileStyle.profile_link} target="_blank" rel="noreferrer">Lien public ↗</a>}
        <div className="dc-profile-stats">
          <div><strong>{counts.posts}</strong><span>Publications</span></div>
          <div><strong>{counts.followers}</strong><span>Abonnés</span></div>
          <div><strong>{counts.following}</strong><span>Abonnements</span></div>
          <div><strong>{counts.likes}</strong><span>J’aime reçus</span></div>
        </div>
        {!isOwn&&<button className={isFollowing?'follow-button':'publish-button'} onClick={()=>void toggleFollow()}>{isFollowing?'Abonné':'Suivre'}</button>}
      </div>
    </header>
    {isOwn&&<section className="dc-profile-customize"><div><strong>Personnaliser mon profil</strong><p>Choisis une bannière, une couleur d’accent et un lien public.</p></div><label>Bannière (URL d’image)<input value={profileStyle.banner_url} onChange={e=>setProfileStyle(v=>({...v,banner_url:e.target.value}))} placeholder="https://…"/></label><div className="dc-profile-customize-row"><label>Couleur d’accent<input type="color" value={profileStyle.accent_color} onChange={e=>setProfileStyle(v=>({...v,accent_color:e.target.value}))}/></label><label>Lien public<input value={profileStyle.profile_link} onChange={e=>setProfileStyle(v=>({...v,profile_link:e.target.value}))} placeholder="https://…"/></label></div><button className="publish-button" disabled={styleBusy} onClick={()=>void saveProfileStyle()}>{styleBusy?'Enregistrement…':'Enregistrer la personnalisation'}</button>{profileStyle.profile_link&&/^https?:\/\//i.test(profileStyle.profile_link)&&<a href={profileStyle.profile_link} target="_blank" rel="noreferrer">Ouvrir mon lien public ↗</a>}</section>}
    <nav className="dc-profile-tabs" aria-label="Contenu du profil">{tabs.filter(t=>(t.id!=='liked'||isOwn)&&(t.id!=='saved'||isOwn)).map(({id,label,icon:Icon})=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><Icon size={17}/><span>{label}</span></button>)}</nav>
    {busy?<div className="dc-profile-empty">Chargement du profil…</div>:tab==='gallery'?<div className="dc-profile-grid">{gallery.map(item=><a key={item.id} href={item.url} target="_blank" rel="noreferrer"><img src={item.url} alt={item.caption||'Image de galerie'}/></a>)}{gallery.length===0&&<div className="dc-profile-empty">Aucune image dans la galerie.</div>}</div>:<div className="dc-profile-grid">{displayed.map(post=><button className="dc-profile-post" key={post.id} onClick={()=>onNotice('Publication du '+new Date(post.created_at).toLocaleDateString('fr-FR')+' · '+post.likes+' J’aime · '+post.comments+' commentaires')} title={post.caption||'Publication'}>{post.mediaUrl?(post.media_type==='video'?<><video src={post.mediaUrl} muted playsInline/><span className="dc-profile-post-play"><Play size={19}/></span></>:<img src={post.mediaUrl} alt={post.caption||'Publication'}/>):<span className="dc-profile-text-post">{post.caption||'Publication'}</span>}<span className="dc-profile-post-overlay"><Heart size={14}/> {post.likes} <Users size={14}/> {post.comments}</span></button>)}{displayed.length===0&&<div className="dc-profile-empty">{tab==='reels'?'Aucun Reel pour le moment.':tab==='saved'?'Aucune publication enregistrée.':tab==='reposts'?'Aucun repost pour le moment.':'Aucune publication pour le moment.'}</div>}</div>}
    <div className="dc-profile-bottom">{isOwn?'Ton profil et tes contenus sont synchronisés avec DEV CONNECT.':'Profil public DEV CONNECT.'}</div>
  </section>
}
