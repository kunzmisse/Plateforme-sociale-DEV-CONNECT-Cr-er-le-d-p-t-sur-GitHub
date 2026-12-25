import { useEffect, useMemo, useState } from 'react'
import { BarChart3, Eye, Heart, MessageCircle, Users, TrendingUp } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Props={userId:string;onNotice:(message:string)=>void}
type Day={label:string;views:number;likes:number}
type TopPost={id:string;caption:string;views:number;likes:number;comments:number;created_at:string}

export default function CreatorStudio({userId,onNotice}:Props){
 const [busy,setBusy]=useState(true)
 const [stats,setStats]=useState({posts:0,views:0,likes:0,comments:0,followers:0})
 const [days,setDays]=useState<Day[]>([])
 const [top,setTop]=useState<TopPost[]>([])
 const [period,setPeriod]=useState<7|14|30>(14)
 useEffect(()=>{
  let alive=true
  async function load(){
   if(!supabase)return
   setBusy(true)
   const since=new Date(Date.now()-30*86400000).toISOString()
   const [postsResult,followersResult]=await Promise.all([
    supabase.from('dc_posts').select('id,caption,created_at').eq('user_id',userId).order('created_at',{ascending:false}).limit(300),
    supabase.from('dc_follows').select('follower_id',{count:'exact',head:true}).eq('followed_id',userId)
   ])
   if(postsResult.error){if(alive)onNotice('Statistiques indisponibles : '+postsResult.error.message);if(alive)setBusy(false);return}
   const posts=postsResult.data??[],ids=posts.map(p=>p.id)
   const [viewsResult,likesResult,commentsResult]=ids.length?await Promise.all([
    supabase.from('dc_post_views').select('post_id,viewer_id,viewed_at').in('post_id',ids).gte('viewed_at',since),
    supabase.from('dc_likes').select('post_id,user_id,created_at').in('post_id',ids).gte('created_at',since),
    supabase.from('dc_comments').select('post_id,user_id,created_at').in('post_id',ids).gte('created_at',since)
   ]):[{data:[],error:null},{data:[],error:null},{data:[],error:null}]
   if(!alive)return
   const views=viewsResult.data??[],likes=likesResult.data??[],comments=commentsResult.data??[]
   const uniqueViews=new Set(views.map(v=>v.viewer_id+'|'+v.post_id)).size
   setStats({posts:posts.length,views:uniqueViews,likes:likes.length,comments:comments.length,followers:followersResult.count??0})
   const built:Day[]=Array.from({length:30},(_,i)=>{
    const date=new Date();date.setDate(date.getDate()-(29-i));const key=date.toISOString().slice(0,10)
    return {label:date.toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'}),views:views.filter(v=>v.viewed_at.slice(0,10)===key).length,likes:likes.filter(v=>v.created_at.slice(0,10)===key).length}
   })
   setDays(built)
   setTop(posts.slice(0,100).map(p=>({id:p.id,caption:p.caption,created_at:p.created_at,views:views.filter(v=>v.post_id===p.id).length,likes:likes.filter(v=>v.post_id===p.id).length,comments:comments.filter(v=>v.post_id===p.id).length})).sort((a,b)=>b.views-a.views).slice(0,5))
   setBusy(false)
  }
  void load()
  return()=>{alive=false}
 },[userId])
 const chart=useMemo(()=>days.slice(-period),[days,period])
 const max=Math.max(1,...chart.map(d=>d.views),...chart.map(d=>d.likes))
 return <section className="right-card dc-studio-page">
  <header className="dc-studio-heading"><div className="eyebrow"><BarChart3 size={14}/> ESPACE CRÉATEUR</div><h1>Statistiques <span>du créateur.</span></h1><p>Un aperçu de l’activité de tes publications, calculé à partir des interactions enregistrées dans DEV CONNECT.</p></header>
  {busy?<p className="dc-studio-empty">Chargement des statistiques…</p>:<>
   <div className="dc-studio-metrics">
    {[{label:'Publications',value:stats.posts,icon:BarChart3},{label:'Vues enregistrées',value:stats.views,icon:Eye},{label:'J’aime',value:stats.likes,icon:Heart},{label:'Commentaires',value:stats.comments,icon:MessageCircle},{label:'Abonnés',value:stats.followers,icon:Users}].map(item=><article key={item.label}><item.icon size={18}/><strong>{item.value.toLocaleString('fr-FR')}</strong><span>{item.label}</span></article>)}
   </div>
   <section className="dc-studio-panel"><div className="dc-studio-panel-head"><div><h2>Activité sur 30 jours</h2><p>Vues et J’aime comptabilisés par jour</p></div><select value={period} onChange={e=>setPeriod(Number(e.target.value) as 7|14|30)}><option value={7}>7 jours</option><option value={14}>14 jours</option><option value={30}>30 jours</option></select></div>
    <div className="dc-studio-chart" role="img" aria-label="Graphique des vues et des J’aime sur la période choisie">{chart.map((d,i)=><div className="dc-studio-day" key={d.label+i}><div className="dc-studio-bars"><span title={d.views+' vues'} style={{height:(d.views/max*100)+'%'}}/><span title={d.likes+' J’aime'} style={{height:(d.likes/max*100)+'%'}}/></div><small>{i%Math.max(1,Math.ceil(chart.length/7))===0||i===chart.length-1?d.label:''}</small></div>)}</div>
    <div className="dc-studio-legend"><span><i/> Vues</span><span><i/> J’aime</span></div>
   </section>
   <section className="dc-studio-panel"><div className="dc-studio-panel-head"><div><h2>Publications les plus vues</h2><p>Classement selon les vues enregistrées</p></div><TrendingUp size={19}/></div>
    {top.length?top.map((p,i)=><article className="dc-studio-top-post" key={p.id}><b>{i+1}</b><div><strong>{p.caption||'Publication sans texte'}</strong><small>{new Date(p.created_at).toLocaleDateString('fr-FR')}</small></div><span><Eye size={14}/> {p.views}</span><span><Heart size={14}/> {p.likes}</span></article>):<div className="dc-studio-empty">Publie du contenu pour commencer à voir tes statistiques.</div>}
   </section>
   <p className="dc-studio-footnote">Les vues correspondent aux ouvertures comptabilisées par DEV CONNECT. Ce ne sont pas des données d’audience externes.</p>
  </>}
 </section>
}
