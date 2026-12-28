import { useEffect, useRef, useState } from 'react'
import {
  Bell, Bookmark, Compass, Home, ImagePlus, MessageCircle, MoreHorizontal, BarChart3,
  Play, Plus, Search, Send, Settings2, Sparkles, Users, Video,
  X, Heart, Hash, Menu, Radio, Globe2, LogOut, ShieldCheck, UserRound, Moon, Sun, Code2, Activity, Cloud
} from 'lucide-react'
import { supabase } from './lib/supabase'
import type { User } from '@supabase/supabase-js'
import PersonalSpace from './features/PersonalSpace'
import AdvancedSpaces from './features/AdvancedSpaces'
import ProfileDashboard from './features/ProfileDashboard'
import CreatorStudio from './features/CreatorStudio'
import ApiExplorer from './features/developer-tools/components/ApiExplorer'
import CodePlayground from './features/developer-tools/components/CodePlayground'
import EndpointMonitor from './features/developer-tools/components/EndpointMonitor'
import HostingGuide from './features/developer-tools/components/HostingGuide'
import SnippetLibrary from './features/developer-tools/components/SnippetLibrary'
import './features/developer-tools/developer-tools.css'
import CommunityRoles from './features/CommunityRoles'
import MemberFeatures from './features/MemberFeatures'
import CommunitySuite from './features/CommunitySuite'
import AdminControlCenter from './features/AdminControlCenter'
import PublicLanding from './features/PublicLanding'
import { translateDocument } from './lib/i18n'

type Profile = { id: string; username: string | null; display_name: string; bio?: string; avatar_path?: string | null }
type Post = {
  id: string; user_id: string; caption: string; media_type: 'text' | 'image' | 'video';
  media_path: string | null; created_at: string; profile?: Profile;
  mediaUrl?: string; likes: number; comments: number; liked: boolean; saved: boolean
}
type Story = { id:string; user_id:string; media_path:string; caption:string; created_at:string; expires_at:string; profile?:Profile; mediaUrl?:string }
type StoryGroup = { userId:string; profile?:Profile; items:Story[] }

function Avatar({ initials, tone = 'orange', small = false }: { initials: string; tone?: string; small?: boolean }) {
  return <div className={`avatar ${tone} ${small ? 'avatar-small' : ''}`}>{initials}</div>
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [viewedProfileId, setViewedProfileId] = useState<string>('')
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [showAuth, setShowAuth] = useState(false)
  const [language,setLanguage]=useState<'fr'|'en'|'ar'>(()=>{try{const v=localStorage.getItem('dc-language');return v==='en'||v==='ar'?v:'fr'}catch{return 'fr'}})
  const [darkMode,setDarkMode]=useState<boolean>(()=>{try{return localStorage.getItem('dc-theme')==='dark'}catch{return false}})
  const [languageReady,setLanguageReady]=useState(false)
  const languageHydrating=useRef(false)
  const isRtl=language==='ar'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [posts, setPosts] = useState<Post[]>([])
  const [stories, setStories] = useState<Story[]>([])
  const [storyCaption, setStoryCaption] = useState('')
  const [storyBusy, setStoryBusy] = useState(false)
  const [activeStoryUser, setActiveStoryUser] = useState<string|null>(null)
  const [activeStoryIndex, setActiveStoryIndex] = useState(0)
  const [savedPostIds, setSavedPostIds] = useState<string[]>([])
  const [profileName,setProfileName]=useState('')
  const [profileUsername,setProfileUsername]=useState('')
  const [profileBio,setProfileBio]=useState('')
  const [profileBusy,setProfileBusy]=useState(false)
  const [feedMode,setFeedMode]=useState<'recent'|'following'|'popular'>('recent')
  const [openPostMenu,setOpenPostMenu]=useState<string|null>(null)
  const [showNotifications,setShowNotifications]=useState(false)
  const [activityItems,setActivityItems]=useState<Array<{id:string;text:string;created_at:string}>>([])
  const [notificationsBusy,setNotificationsBusy]=useState(false)
  const [announcementItems,setAnnouncementItems]=useState<Array<{id:string;title:string;message:string;created_at:string;author_id:string}>>([])
  const [readAnnouncementIds,setReadAnnouncementIds]=useState<string[]>([])
  const [announcementTitle,setAnnouncementTitle]=useState('')
  const [announcementMessage,setAnnouncementMessage]=useState('')
  const [announcementBusy,setAnnouncementBusy]=useState(false)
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
  const [adminSearch, setAdminSearch] = useState('')
  const [verifiedUserIds, setVerifiedUserIds] = useState<string[]>([])
  const [myVerificationRequests, setMyVerificationRequests] = useState<Array<{id:string;reason:string;status:string;submitted_at:string;admin_note:string}>>([])
  const [verificationReason, setVerificationReason] = useState('')
  const [verificationBusy, setVerificationBusy] = useState(false)
  const [adminVerificationRequests, setAdminVerificationRequests] = useState<Array<{id:string;user_id:string;reason:string;status:string;submitted_at:string;admin_note:string}>>([])
  const [adminStats, setAdminStats] = useState({ messages: 0, communities: 0, liveRooms: 0 })
  const [adminLiveRooms, setAdminLiveRooms] = useState<Array<{id:string;title:string;host_id:string;created_at:string;status:string}>>([])
  const [adminReports, setAdminReports] = useState<Array<{id:string;reporter_id:string;reported_user_id:string;reason:string;details:string;status:string;created_at:string}>>([])
  const [adminTickets, setAdminTickets] = useState<Array<{id:string;user_id:string;category:string;subject:string;message:string;status:string;admin_reply:string;created_at:string}>>([])
  const [reportTarget, setReportTarget] = useState<{id:string;name:string}|null>(null)
  const [reportReason, setReportReason] = useState('harassment')
  const [reportDetails, setReportDetails] = useState('')
  const [reportBusy, setReportBusy] = useState(false)
  const [supportCategory, setSupportCategory] = useState('bug')
  const [supportSubject, setSupportSubject] = useState('')
  const [supportMessage, setSupportMessage] = useState('')
  const [supportBusy, setSupportBusy] = useState(false)
  const [myTickets, setMyTickets] = useState<Array<{id:string;category:string;subject:string;message:string;status:string;admin_reply:string;created_at:string}>>([])
  const [pinnedPostIds,setPinnedPostIds]=useState<string[]>([])
  const [creatorStats,setCreatorStats]=useState({posts:0,likes:0,comments:0,views:0,followers:0})
  const [bannerUrl,setBannerUrl]=useState('')
  const [accentColor,setAccentColor]=useState('#ff812e')
  const [profileLink,setProfileLink]=useState('')
  const [allowComments,setAllowComments]=useState(true)
  const [messagesFrom,setMessagesFrom]=useState<'everyone'|'following'|'nobody'>('everyone')
  const [creatorToolsBusy,setCreatorToolsBusy]=useState(false)
  const [liveChatEnabled,setLiveChatEnabled]=useState(true)
  const [liveSlowMode,setLiveSlowMode]=useState(0)
  const [liveSettingsBusy,setLiveSettingsBusy]=useState(false)
  const [communityEvents,setCommunityEvents]=useState<Array<{id:string;community_id:string;organizer_id:string;title:string;description:string;starts_at:string;location:string}>>([])
  const [eventRsvps,setEventRsvps]=useState<string[]>([])
  const [eventTitle,setEventTitle]=useState('')
  const [eventDescription,setEventDescription]=useState('')
  const [eventLocation,setEventLocation]=useState('')
  const [eventStartsAt,setEventStartsAt]=useState('')
  const [messageReadIds,setMessageReadIds]=useState<string[]>([])
  const [messageReadAt,setMessageReadAt]=useState<Record<string,string>>({})
  const [chatSettings,setChatSettings]=useState({read_receipts:true,muted:false,media_preview:true,theme:'clair' as 'clair'|'sombre'|'orange',font_size:'normal' as 'petit'|'normal'|'grand',archived:false,pinned:false})
  const [showArchivedChats,setShowArchivedChats]=useState(false)
  const [onlineUserIds,setOnlineUserIds]=useState<string[]>([])
  const [smartNotifications,setSmartNotifications]=useState<Array<{id:string;body:string;created_at:string;read_at:string|null;kind:string}>>([])
  const [adminAuditRows,setAdminAuditRows]=useState<Array<{id:string;action:string;target_type:string;target_id:string|null;created_at:string}>>([])
  const [adminPermissions,setAdminPermissions]=useState<string[]>([])
  const [maintenanceState,setMaintenanceState]=useState<{enabled:boolean;message:string;progress:number;status:string;eta:string;improvements:Array<{title:string;status:string}>}>({enabled:false,message:'DEV CONNECT est temporairement en maintenance.',progress:0,status:'Travaux en cours',eta:'',improvements:[]})
  const [featureFlags,setFeatureFlags]=useState<Record<string,boolean>>({})
  const isAdmin = user?.app_metadata?.role === 'admin'
  const canAccessAdmin = isAdmin || adminPermissions.includes('panel.access')
  const isVerified = !!user && verifiedUserIds.includes(user.id)
  const fileInput = useRef<HTMLInputElement>(null)
  const storyInput = useRef<HTMLInputElement>(null)

  const [peopleDirectory, setPeopleDirectory] = useState<Profile[]>([])
  const [conversations, setConversations] = useState<Array<{id:string;title:string|null;created_at:string;request_status:'pending'|'accepted'|'rejected';requested_by:string|null;other?:Profile}>>([])
  const [activeConversation, setActiveConversation] = useState<string | null>(null)
  const [directMessages, setDirectMessages] = useState<Array<{id:string;sender_id:string;body:string;created_at:string;reply_to_message_id?:string|null;mediaUrl?:string;mediaKind?:string}>>([])
  const [privateCall,setPrivateCall]=useState<{id:string;conversationId:string;remoteUserId:string;remoteName:string;kind:'audio'|'video';status:'calling'|'ringing'|'connecting'|'active';incoming:boolean}|null>(null)
  const [privateRemoteStream,setPrivateRemoteStream]=useState<MediaStream|null>(null)
  const [privateLocalStream,setPrivateLocalStream]=useState<MediaStream|null>(null)
  const [privateMicMuted,setPrivateMicMuted]=useState(false)
  const [privateCameraOff,setPrivateCameraOff]=useState(false)
  const [messageDraft, setMessageDraft] = useState('')
  const [replyingTo,setReplyingTo]=useState<{id:string;body:string}|null>(null)
  const [messageReactions,setMessageReactions]=useState<Record<string,Array<{user_id:string;reaction:string}>>>({})
  const [reelDraftCaption,setReelDraftCaption]=useState('')
  const [reelDrafts,setReelDrafts]=useState<Array<{id:string;caption:string;updated_at:string}>>([])
  const [reelDraftBusy,setReelDraftBusy]=useState(false)
  const [notificationFilter,setNotificationFilter]=useState<'all'|'unread'>('all')
  const [reelMode,setReelMode]=useState<'for-you'|'following'|'popular'>('for-you')
  const [activeCommunityRole,setActiveCommunityRole]=useState<'owner'|'moderator'|'member'>('member')
  const [communities, setCommunities] = useState<Array<{id:string;name:string;description:string;owner_id:string;members:number;joined:boolean}>>([])
  const [activeCommunity, setActiveCommunity] = useState<string | null>(null)
  const [communityPosts, setCommunityPosts] = useState<Array<{id:string;user_id:string;body:string;created_at:string}>>([])
  const [communityDraft, setCommunityDraft] = useState('')
  const [newCommunityName, setNewCommunityName] = useState('')
  const [newCommunityDescription, setNewCommunityDescription] = useState('')
  const [liveRooms, setLiveRooms] = useState<Array<{id:string;host_id:string;title:string;description:string;created_at:string;status:string}>>([])
  const [activeLiveRoom, setActiveLiveRoom] = useState<string | null>(null)
  const [liveMessages, setLiveMessages] = useState<Array<{id:string;user_id:string;body:string;created_at:string}>>([])
  const [liveDraft, setLiveDraft] = useState('')
  const [liveTitle, setLiveTitle] = useState('')
  const [liveDescription, setLiveDescription] = useState('')
  const [liveParticipants, setLiveParticipants] = useState<Array<{room_id:string;user_id:string;joined_at:string}>>([])
  const [liveParticipantProfiles, setLiveParticipantProfiles] = useState<Record<string,Profile>>({})
  const [localLiveStream, setLocalLiveStream] = useState<MediaStream | null>(null)
  const [remoteLiveStreams, setRemoteLiveStreams] = useState<Record<string,MediaStream>>({})
  const [liveMediaError, setLiveMediaError] = useState('')
  const [liveMuted, setLiveMuted] = useState(false)
  const [liveCameraOn, setLiveCameraOn] = useState(true)
  const peerConnections = useRef<Map<string,RTCPeerConnection>>(new Map())
  const liveIceServersRef = useRef<RTCIceServer[]>([{ urls: 'stun:stun.turnix.io:3478' }])
  const privatePeerRef=useRef<RTCPeerConnection|null>(null)
  const privateLocalStreamRef=useRef<MediaStream|null>(null)
  const privateCallRef=useRef<typeof privateCall>(null)
  const privateCallOfferRef=useRef<any>(null)
  const privateCallProcessedRef=useRef<Set<string>>(new Set())
  const privateCallIceQueueRef=useRef<RTCIceCandidateInit[]>([])
  const privateCallPendingIceRef=useRef<Map<string,RTCIceCandidateInit[]>>(new Map())
  const pendingLiveIce = useRef<Map<string,RTCIceCandidateInit[]>>(new Map())
  const localLiveStreamRef = useRef<MediaStream | null>(null)
  const liveChannel = useRef<any>(null)
  const conversationStarts = useRef<Set<string>>(new Set())
  const messageFileInput = useRef<HTMLInputElement>(null)
  const voiceRecorder = useRef<MediaRecorder|null>(null)
  const voiceChunks = useRef<Blob[]>([])
  const voicePressHeld = useRef(false)
  const [isRecordingVoice,setIsRecordingVoice]=useState(false)

  function notify(message: string) { setNotice(message); window.setTimeout(() => setNotice(''), 3500) }

  async function loadLiveIceServers() {
    if (!supabase) throw new Error('Service de connexion indisponible.')
    const { data, error } = await supabase.auth.getSession()
    if (error || !data.session?.access_token) throw new Error('Reconnecte-toi pour activer le relais audio.')
    const response = await fetch('/api/turn-credentials', {
      headers: { Authorization: 'Bearer ' + data.session.access_token }
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || !Array.isArray(payload.iceServers) || payload.iceServers.length === 0) {
      throw new Error(payload.error || 'Impossible de récupérer les paramètres du relais audio.')
    }
    liveIceServersRef.current = payload.iceServers as RTCIceServer[]
  }

  useEffect(()=>{
    document.documentElement.dataset.theme=darkMode?'dark':'light'
    try{localStorage.setItem('dc-theme',darkMode?'dark':'light')}catch{}
  },[darkMode])

  useEffect(()=>{
    if(user){const saved=user.user_metadata?.language;if(saved==='fr'||saved==='en'||saved==='ar'){languageHydrating.current=true;setLanguage(saved)}}
    setLanguageReady(true)
  },[user?.id])

  useEffect(()=>{
    if(!languageReady)return
    translateDocument(language)
    const root=document.querySelector('#root')
    if(!root)return
    const observer=new MutationObserver(()=>translateDocument(language))
    observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label','data-tooltip']})
    return()=>observer.disconnect()
  },[language,languageReady])

  useEffect(()=>{
    if(!languageReady)return
    try{localStorage.setItem('dc-language',language)}catch{}
    if(languageHydrating.current){languageHydrating.current=false;return}
    if(user&&user.user_metadata?.language!==language)void supabase?.auth.updateUser({data:{language}})
  },[language,languageReady,user?.id])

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
    if (!supabase || !user) { setAnnouncementItems([]); setReadAnnouncementIds([]); return }
    void refreshAnnouncements();void loadNotifications()
    const timer=window.setInterval(()=>{void refreshAnnouncements();void loadNotifications()},30000)
    return ()=>window.clearInterval(timer)
  }, [user?.id])

  useEffect(() => {
    if (!supabase || !user) { setStories([]); setActiveStoryUser(null); return }
    void loadStories()
    const timer=window.setInterval(()=>{void loadStories()},60000)
    return ()=>window.clearInterval(timer)
  }, [user?.id])

  useEffect(() => {
    if (!supabase || !user) { setProfile(null); setPosts([]); return }
    let alive = true
    async function load() {
      if (!supabase || !user) return
      const { data: p } = await supabase.from('dc_profiles').select('*').eq('id', user.id).maybeSingle()
      if (!alive) return
      if (p) { setProfile(p as Profile); setProfileName(p.display_name ?? ''); setProfileUsername(p.username ?? ''); setProfileBio(p.bio ?? '') }
      else {
        const name = (user.user_metadata?.display_name as string) || user.email?.split('@')[0] || 'Membre'
        const { data: created, error } = await supabase.from('dc_profiles').insert({ id: user.id, display_name: name }).select().single()
        if (created && alive) setProfile(created as Profile)
        if (error) console.error('Profil DEV CONNECT:', error.message)
      }
      const { data: rows, error } = await supabase.from('dc_posts').select('*').order('created_at', { ascending: false }).limit(50)
      if (error) { notify('Impossible de charger le fil : ' + error.message); return }
      const ids = [...new Set((rows ?? []).map(row => row.user_id))]
      const [{ data: profiles }, { data: likes }, { data: allComments }, { data: savedRows, error: savedError }] = await Promise.all([
        supabase.from('dc_profiles').select('*').in('id', ids.length ? ids : [user.id]),
        supabase.from('dc_likes').select('post_id,user_id'),
        supabase.from('dc_comments').select('id,post_id,user_id,body'),
        supabase.from('dc_saved_posts').select('post_id').eq('user_id', user.id)
      ])
      if (savedError) notify('Chargement des favoris impossible : ' + savedError.message)
      const savedIds = (savedRows ?? []).map(x => x.post_id)
      if (alive) setSavedPostIds(savedIds)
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
          liked: (likes ?? []).some(x => x.post_id === row.id && x.user_id === user.id), saved: savedIds.includes(row.id) } as Post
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
    if (!supabase || !user) { setMaintenanceState({enabled:false,message:'DEV CONNECT est temporairement en maintenance.',progress:0,status:'Travaux en cours',eta:'',improvements:[]}); return }
    let alive=true
    const loadMaintenance=async()=>{
      const {data}=await supabase!.from('dc_admin_settings').select('value').eq('setting_key','maintenance_mode').maybeSingle()
      if(alive&&data?.value){const v=data.value;setMaintenanceState({enabled:!!v.enabled,message:v.message||'DEV CONNECT est temporairement en maintenance.',progress:Math.max(0,Math.min(100,Number(v.progress)||0)),status:v.status||'Travaux en cours',eta:v.eta||'',improvements:Array.isArray(v.improvements)?v.improvements.filter((x:any)=>x&&typeof x.title==='string'):[]})}
    }
    void loadMaintenance()
    const channel=supabase.channel('dc-maintenance-public-state').on('postgres_changes',{event:'*',schema:'public',table:'dc_admin_settings',filter:'setting_key=eq.maintenance_mode'},()=>{void loadMaintenance()}).subscribe()
    return()=>{alive=false;void supabase!.removeChannel(channel)}
  },[user?.id])

  useEffect(() => {
    if (!supabase || !user) { setFeatureFlags({}); return }
    let alive=true
    const loadFlags=async()=>{
      const {data}=await supabase!.from('dc_admin_feature_flags').select('flag_key,enabled')
      if(alive&&data)setFeatureFlags(Object.fromEntries(data.map(row=>[row.flag_key,!!row.enabled])))
    }
    void loadFlags()
    const channel=supabase.channel('dc-public-feature-flags').on('postgres_changes',{event:'*',schema:'public',table:'dc_admin_feature_flags'},()=>{void loadFlags()}).subscribe()
    return()=>{alive=false;void supabase!.removeChannel(channel)}
  },[user?.id])

  useEffect(() => {
    if (!supabase || !user) { setAdminPermissions([]); return }
    if (user.app_metadata?.role === 'admin') { setAdminPermissions([]); return }
    let alive = true
    async function loadAdminPermissions() {
      const {data:assignment,error}=await supabase!.from('dc_admin_role_assignments').select('role_key').eq('user_id',user!.id).maybeSingle()
      if(!alive)return
      if(error||!assignment){setAdminPermissions([]);return}
      const {data:role}=await supabase!.from('dc_admin_role_definitions').select('permissions').eq('role_key',assignment.role_key).maybeSingle()
      if(alive)setAdminPermissions(role?.permissions??[])
    }
    void loadAdminPermissions()
    const channel=supabase.channel('dc-admin-role-assignment-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'dc_admin_role_assignments',filter:'user_id=eq.'+user.id},()=>{void loadAdminPermissions()}).subscribe()
    return ()=>{alive=false;void supabase!.removeChannel(channel)}
  }, [user?.id,user?.app_metadata?.role])

  useEffect(() => {
    if (!supabase || !user || !isAdmin || activeNav !== 'Administration') return
    let alive = true
    async function loadAdmin() {
      setAdminLoading(true)
      const [membersResult, postsResult, dashboardResult, liveRowsResult, reportsResult, ticketsResult] = await Promise.all([
        supabase!.from('dc_profiles').select('id,username,display_name,created_at').order('created_at', { ascending: false }).limit(200),
        supabase!.from('dc_posts').select('id,user_id,caption,media_type,media_path,created_at').order('created_at', { ascending: false }).limit(200),
        supabase!.rpc('dc_admin_dashboard_counts'),
        supabase!.from('dc_live_rooms').select('id,title,host_id,created_at,status').eq('status','live').order('created_at',{ascending:false}).limit(50),
        supabase!.from('dc_account_reports').select('id,reporter_id,reported_user_id,reason,details,status,created_at').order('created_at',{ascending:false}).limit(100),
        supabase!.from('dc_support_tickets').select('id,user_id,category,subject,message,status,admin_reply,created_at').order('created_at',{ascending:false}).limit(100)
      ])
      if (!alive) return
      if (membersResult.error || postsResult.error) notify('Chargement admin impossible : ' + (membersResult.error?.message || postsResult.error?.message))
      setAdminProfiles(membersResult.data ?? [])
      setAdminPosts(postsResult.data ?? [])
      const dashboard = dashboardResult.data?.[0]
      if (dashboardResult.error) notify('Statistiques admin indisponibles : ' + dashboardResult.error.message)
      setAdminStats({ messages: Number(dashboard?.message_count ?? 0), communities: Number(dashboard?.community_count ?? 0), liveRooms: Number(dashboard?.live_room_count ?? 0) })
      setAdminLiveRooms(liveRowsResult.data ?? [])
      setAdminReports(reportsResult.data ?? [])
      setAdminTickets(ticketsResult.data ?? [])
      const {data:auditRows,error:auditError}=await supabase!.from('dc_admin_audit_log').select('id,action,target_type,target_id,created_at').order('created_at',{ascending:false}).limit(50)
      if(!auditError)setAdminAuditRows(auditRows??[])
      setAdminLoading(false)
    }
    void loadAdmin()
    return () => { alive = false }
  }, [user, isAdmin, activeNav])

  useEffect(() => {
    if (!supabase || !user) { setVerifiedUserIds([]); setMyVerificationRequests([]); return }
    let alive = true
    async function loadVerification() {
      const [verified, requests] = await Promise.all([
        supabase!.from('dc_verified_profiles').select('user_id'),
        supabase!.from('dc_verification_requests').select('id,reason,status,submitted_at,admin_note').eq('user_id', user!.id).order('submitted_at',{ascending:false}).limit(10)
      ])
      if (!alive) return
      if (!verified.error) setVerifiedUserIds((verified.data ?? []).map(row=>row.user_id))
      else notify('Statut de vérification indisponible : '+verified.error.message)
      if (!requests.error) setMyVerificationRequests(requests.data ?? [])
      else notify('Demandes de vérification indisponibles : '+requests.error.message)
    }
    void loadVerification()
    return ()=>{alive=false}
  }, [user?.id])

  useEffect(() => {
    if (!supabase || !user || !isAdmin || activeNav !== 'Administration') return
    let alive = true
    async function loadVerificationAdmin() {
      const [requests, verified] = await Promise.all([
        supabase!.from('dc_verification_requests').select('id,user_id,reason,status,submitted_at,admin_note').order('submitted_at',{ascending:false}).limit(100),
        supabase!.from('dc_verified_profiles').select('user_id')
      ])
      if (!alive) return
      if (requests.error) notify('Demandes de vérification : '+requests.error.message)
      else setAdminVerificationRequests(requests.data ?? [])
      if (!verified.error) setVerifiedUserIds((verified.data ?? []).map(row=>row.user_id))
    }
    void loadVerificationAdmin()
    return ()=>{alive=false}
  }, [user?.id,isAdmin,activeNav])

  async function submitVerificationRequest() {
    if (!supabase || !user || verificationBusy) return
    const reason=verificationReason.trim()
    if(reason.length<10){notify('Explique ta demande en au moins 10 caractères.');return}
    if(verifiedUserIds.includes(user.id)){notify('Ton compte est déjà vérifié.');return}
    if(myVerificationRequests.some(r=>r.status==='pending')){notify('Tu as déjà une demande en attente.');return}
    setVerificationBusy(true)
    const {error}=await supabase.from('dc_verification_requests').insert({user_id:user.id,reason})
    setVerificationBusy(false)
    if(error){notify(error.code==='23505'?'Une demande est déjà en attente.':'Envoi impossible : '+error.message);return}
    setVerificationReason('')
    const {data}=await supabase.from('dc_verification_requests').select('id,reason,status,submitted_at,admin_note').eq('user_id',user.id).order('submitted_at',{ascending:false}).limit(10)
    setMyVerificationRequests(data??[])
    notify('Demande envoyée à l’administration.')
  }

  async function toggleVerifiedMember(targetUserId:string) {
    if(!supabase||!user||!isAdmin)return
    if(verifiedUserIds.includes(targetUserId)){
      const {error}=await supabase.from('dc_verified_profiles').delete().eq('user_id',targetUserId)
      if(error){notify('Retrait du badge impossible : '+error.message);return}
      setVerifiedUserIds(ids=>ids.filter(id=>id!==targetUserId));await refreshAdminAudit();notify('Badge orange retiré.')
    }else{
      const {error}=await supabase.from('dc_verified_profiles').insert({user_id:targetUserId,granted_by:user.id})
      if(error){notify('Attribution du badge impossible : '+error.message);return}
      setVerifiedUserIds(ids=>[...ids,targetUserId]);await refreshAdminAudit();notify('Badge orange attribué. Options avancées débloquées.')
    }
  }

  async function reviewVerificationRequest(requestId:string,targetUserId:string,decision:'approved'|'rejected') {
    if(!supabase||!user||!isAdmin)return
    if(decision==='approved'&&!verifiedUserIds.includes(targetUserId)){
      const grant=await supabase.from('dc_verified_profiles').insert({user_id:targetUserId,granted_by:user.id})
      if(grant.error){notify('Validation impossible : '+grant.error.message);return}
    }
    const {error}=await supabase.from('dc_verification_requests').update({status:decision,reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq('id',requestId)
    if(error){notify('Mise à jour impossible : '+error.message);return}
    setAdminVerificationRequests(rows=>rows.map(r=>r.id===requestId?{...r,status:decision}:r))
    if(decision==='approved')setVerifiedUserIds(ids=>ids.includes(targetUserId)?ids:[...ids,targetUserId])
    await refreshAdminAudit()
    notify(decision==='approved'?'Demande acceptée : badge attribué.':'Demande refusée.')
  }

  async function submitAccountReport() {
    if (!supabase || !user || !reportTarget || reportBusy) return
    setReportBusy(true)
    const { error } = await supabase.from('dc_account_reports').insert({ reporter_id:user.id, reported_user_id:reportTarget.id, reason:reportReason, details:reportDetails.trim() })
    setReportBusy(false)
    if (error) { notify('Signalement impossible : ' + error.message); return }
    setReportTarget(null); setReportDetails(''); setReportReason('harassment')
    notify('Signalement envoyé à la modération.')
  }

  async function loadMySupportTickets() {
    if (!supabase || !user) return
    const { data, error } = await supabase.from('dc_support_tickets').select('id,category,subject,message,status,admin_reply,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(30)
    if (error) notify('Chargement du support impossible : ' + error.message)
    else setMyTickets(data ?? [])
  }

  async function submitSupportTicket() {
    if (!supabase || !user || supportBusy) return
    if (supportSubject.trim().length < 4 || supportMessage.trim().length < 10) { notify('Ajoute un sujet (4 caractères minimum) et une description (10 minimum).'); return }
    setSupportBusy(true)
    const { error } = await supabase.from('dc_support_tickets').insert({ user_id:user.id, category:supportCategory, subject:supportSubject.trim(), message:supportMessage.trim() })
    setSupportBusy(false)
    if (error) { notify('Envoi impossible : ' + error.message); return }
    setSupportSubject(''); setSupportMessage('')
    await loadMySupportTickets()
    notify('Demande envoyée au support.')
  }

  async function refreshAdminAudit() {
    if(!supabase||!isAdmin)return
    const {data,error}=await supabase.from('dc_admin_audit_log').select('id,action,target_type,target_id,created_at').order('created_at',{ascending:false}).limit(50)
    if(error){notify('Historique indisponible : '+error.message);return}
    setAdminAuditRows(data??[])
  }

  async function updateReportStatus(id:string,status:string) {
    if (!supabase || !isAdmin) return
    const {error}=await supabase.from('dc_account_reports').update({status,updated_at:new Date().toISOString()}).eq('id',id)
    if(error){notify('Mise à jour impossible : '+error.message);return}
    setAdminReports(rows=>rows.map(r=>r.id===id?{...r,status}:r))
    await refreshAdminAudit()
  }

  async function updateTicketStatus(id:string,status:string) {
    if (!supabase || !isAdmin) return
    const {error}=await supabase.from('dc_support_tickets').update({status,updated_at:new Date().toISOString()}).eq('id',id)
    if(error){notify('Mise à jour impossible : '+error.message);return}
    setAdminTickets(rows=>rows.map(t=>t.id===id?{...t,status}:t))
    await refreshAdminAudit()
  }

  async function endAdminLive(roomId: string) {
    if (!supabase || !isAdmin || !window.confirm('Terminer ce direct ?')) return
    const { error } = await supabase.from('dc_live_rooms').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', roomId)
    if (error) { notify('Impossible de terminer le direct : ' + error.message); return }
    setAdminLiveRooms(items => items.filter(room => room.id !== roomId))
    await refreshAdminAudit()
    notify('Direct terminé par la modération.')
  }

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
    await refreshAdminAudit()
    notify('Publication supprimée.')
  }

  async function submitAuth() {
    if (!supabase) { notify('La connexion Supabase n’est pas configurée.'); return }
    if (!email.trim() || !password) { notify('Saisissez votre e-mail et votre mot de passe.'); return }
    setAuthBusy(true)
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: displayName.trim() || email.split('@')[0], language } } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setAuthBusy(false)
    if (result.error) notify(result.error.message)
    else if (authMode === 'signup' && !result.data.session) notify('Compte créé. Vérifiez votre e-mail pour confirmer votre inscription.')
    else notify(authMode === 'signup' ? 'Compte créé !' : 'Connexion réussie.')
  }

  async function loadCreatorTools() {
    if(!supabase||!user||!isVerified)return
    const [pins,custom,privacy,ownPosts,followers]=await Promise.all([
      supabase.from('dc_post_pins').select('post_id,position').eq('user_id',user.id).order('position'),
      supabase.from('dc_profile_customizations').select('banner_url,accent_color,profile_link').eq('user_id',user.id).maybeSingle(),
      supabase.from('dc_privacy_settings').select('allow_comments,allow_messages_from').eq('user_id',user.id).maybeSingle(),
      supabase.from('dc_posts').select('id').eq('user_id',user.id),
      supabase.from('dc_follows').select('follower_id',{count:'exact',head:true}).eq('followed_id',user.id)
    ])
    if(!pins.error)setPinnedPostIds((pins.data??[]).map(x=>x.post_id))
    if(custom.data){setBannerUrl(custom.data.banner_url??'');setAccentColor(custom.data.accent_color??'#ff812e');setProfileLink(custom.data.profile_link??'')}
    if(privacy.data){setAllowComments(privacy.data.allow_comments);setMessagesFrom(privacy.data.allow_messages_from)}
    const ids=(ownPosts.data??[]).map(p=>p.id)
    const [likes,comments,views]=ids.length?await Promise.all([
      supabase.from('dc_likes').select('post_id').in('post_id',ids),
      supabase.from('dc_comments').select('post_id').in('post_id',ids),
      supabase.from('dc_post_views').select('post_id').in('post_id',ids)
    ]):[{data:[]},{data:[]},{data:[]}]
    setCreatorStats({posts:ids.length,likes:likes.data?.length??0,comments:comments.data?.length??0,views:views.data?.length??0,followers:followers.count??0})
  }

  async function saveCreatorTools() {
    if(!supabase||!user||!isVerified||creatorToolsBusy)return
    const cleanBanner=bannerUrl.trim(),cleanLink=profileLink.trim()
    if(cleanBanner&&!/^https?:\/\//i.test(cleanBanner)){notify('Le lien de bannière doit commencer par https:// ou http://');return}
    if(cleanLink&&!/^https?:\/\//i.test(cleanLink)){notify('Le lien du profil doit commencer par https:// ou http://');return}
    setCreatorToolsBusy(true)
    const [customResult,privacyResult]=await Promise.all([
      supabase.from('dc_profile_customizations').upsert({user_id:user.id,banner_url:cleanBanner||null,accent_color:accentColor,profile_link:cleanLink||null,updated_at:new Date().toISOString()},{onConflict:'user_id'}),
      supabase.from('dc_privacy_settings').upsert({user_id:user.id,allow_comments:allowComments,allow_messages_from:messagesFrom,updated_at:new Date().toISOString()},{onConflict:'user_id'})
    ])
    setCreatorToolsBusy(false)
    if(customResult.error||privacyResult.error){notify('Enregistrement incomplet : '+(customResult.error?.message||privacyResult.error?.message));return}
    notify('Options avancées enregistrées.')
  }

  async function togglePinnedPost(post:Post) {
    if(!supabase||!user||!isVerified||post.user_id!==user.id)return
    if(pinnedPostIds.includes(post.id)){
      const {error}=await supabase.from('dc_post_pins').delete().eq('user_id',user.id).eq('post_id',post.id)
      if(error){notify('Impossible de désépingler : '+error.message);return}
      setPinnedPostIds(ids=>ids.filter(id=>id!==post.id));notify('Publication désépinglée.');return
    }
    if(pinnedPostIds.length>=3){notify('Tu peux épingler au maximum 3 publications.');return}
    const {data:existing}=await supabase.from('dc_post_pins').select('position').eq('user_id',user.id)
    const used=(existing??[]).map(x=>x.position)
    const position=[1,2,3].find(n=>!used.includes(n))??1
    const {error}=await supabase.from('dc_post_pins').insert({user_id:user.id,post_id:post.id,position})
    if(error){notify('Épinglage impossible : '+error.message);return}
    setPinnedPostIds(ids=>[...ids,post.id]);notify('Publication épinglée sur ton profil.')
  }

  async function saveProfile() {
    if(!supabase||!user)return
    const username=profileUsername.trim().replace(/^@/,'').toLowerCase()
    if(username&&!/^[a-z0-9_]{3,24}$/.test(username)){notify("Identifiant invalide : 3 à 24 caractères, lettres, chiffres ou _.");return}
    setProfileBusy(true)
    const {data,error}=await supabase.from('dc_profiles').update({display_name:profileName.trim()||'Membre DEV CONNECT',username:username||null,bio:profileBio.trim()}).eq('id',user.id).select().single()
    setProfileBusy(false)
    if(error){notify('Enregistrement impossible : '+error.message);return}
    setProfile(data as Profile);notify('Profil mis à jour.')
  }
  async function refreshAnnouncements() {
    if(!supabase||!user)return
    const [announcements,reads]=await Promise.all([
      supabase.from('dc_announcements').select('id,title,message,created_at,author_id').order('created_at',{ascending:false}).limit(50),
      supabase.from('dc_announcement_reads').select('announcement_id').eq('user_id',user.id)
    ])
    if(!announcements.error){setAnnouncementItems(announcements.data??[]);setReadAnnouncementIds((reads.data??[]).map(row=>row.announcement_id))}
  }
  async function loadNotifications() {
    if(!supabase||!user)return
    setNotificationsBusy(true)
    const [announcementResult, readResult, ownPostsResult, smartResult] = await Promise.all([
      supabase.from('dc_announcements').select('id,title,message,created_at,author_id').order('created_at',{ascending:false}).limit(50),
      supabase.from('dc_announcement_reads').select('announcement_id').eq('user_id',user.id),
      supabase.from('dc_posts').select('id').eq('user_id',user.id).limit(100),
      supabase.from('dc_notifications').select('id,body,created_at,read_at,kind').eq('user_id',user.id).order('created_at',{ascending:false}).limit(40)
    ])
    if(announcementResult.error) notify('Notifications indisponibles : '+announcementResult.error.message)
    const announcements=announcementResult.data??[]
    const readIds=(readResult.data??[]).map(row=>row.announcement_id)
    setAnnouncementItems(announcements);setReadAnnouncementIds(readIds)
    const {data:ownPosts}=ownPostsResult
    const ids=(ownPosts??[]).map(p=>p.id)
    const [likes,comments,follows]=await Promise.all([
      ids.length?supabase.from('dc_likes').select('post_id,user_id,created_at').in('post_id',ids).neq('user_id',user.id).order('created_at',{ascending:false}).limit(20):Promise.resolve({data:[]}),
      ids.length?supabase.from('dc_comments').select('post_id,user_id,body,created_at').in('post_id',ids).neq('user_id',user.id).order('created_at',{ascending:false}).limit(20):Promise.resolve({data:[]}),
      supabase.from('dc_follows').select('follower_id,created_at').eq('followed_id',user.id).order('created_at',{ascending:false}).limit(20)
    ])
    const items=[
      ...(likes.data??[]).map(x=>({id:'l'+x.post_id+x.user_id,text:'Un membre a aimé une de tes publications.',created_at:x.created_at})),
      ...(comments.data??[]).map(x=>({id:'c'+x.post_id+x.user_id+x.created_at,text:'Nouveau commentaire : '+x.body,created_at:x.created_at})),
      ...(follows.data??[]).map(x=>({id:'f'+x.follower_id,text:'Un membre a commencé à te suivre.',created_at:x.created_at}))
    ].sort((a,b)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime()).slice(0,30)
    setSmartNotifications(smartResult.data??[])
    setActivityItems(items);setNotificationsBusy(false)
  }
  async function markAllNotificationsRead() {
    if(!supabase||!user)return
    const now=new Date().toISOString()
    const {error}=await supabase.from('dc_notifications').update({read_at:now}).eq('user_id',user.id).is('read_at',null)
    if(error){notify('Mise à jour des notifications impossible : '+error.message);return}
    const unreadAnnouncements=announcementItems.filter(item=>!readAnnouncementIds.includes(item.id)).map(item=>({announcement_id:item.id,user_id:user.id}))
    if(unreadAnnouncements.length){const {error:announcementError}=await supabase.from('dc_announcement_reads').insert(unreadAnnouncements);if(announcementError){notify('Certaines annonces restent non lues : '+announcementError.message);return}}
    setReadAnnouncementIds(ids=>Array.from(new Set([...ids,...unreadAnnouncements.map(x=>x.announcement_id)])))
    setSmartNotifications(rows=>rows.map(row=>({...row,read_at:row.read_at||now})))
  }
  async function markSmartNotificationRead(id:string) {
    if(!supabase||!user)return
    const {error}=await supabase.from('dc_notifications').update({read_at:new Date().toISOString()}).eq('id',id).eq('user_id',user.id)
    if(!error)setSmartNotifications(rows=>rows.map(row=>row.id===id?{...row,read_at:new Date().toISOString()}:row))
  }
  async function markAnnouncementRead(id:string) {
    if(!supabase||!user||readAnnouncementIds.includes(id))return
    const {error}=await supabase.from('dc_announcement_reads').insert({announcement_id:id,user_id:user.id})
    if(!error)setReadAnnouncementIds(ids=>[...ids,id])
  }
  async function sendAnnouncement() {
    if(!supabase||!user||!isAdmin||announcementBusy)return
    const title=announcementTitle.trim(), message=announcementMessage.trim()
    if(title.length<3||!message){notify('Ajoute un titre et un message.');return}
    setAnnouncementBusy(true)
    const {error}=await supabase.from('dc_announcements').insert({author_id:user.id,title,message})
    setAnnouncementBusy(false)
    if(error){notify('Envoi impossible : '+error.message);return}
    setAnnouncementTitle('');setAnnouncementMessage('');notify('Notification envoyée à tous les membres.');await loadNotifications();await refreshAdminAudit()
  }
  async function deleteOwnPost(post:Post) {
    if(!supabase||!user||(post.user_id!==user.id&&!isAdmin))return
    if(!window.confirm('Supprimer définitivement cette publication ?'))return
    const [cr,lr,sr]=await Promise.all([
      supabase.from('dc_comments').delete().eq('post_id',post.id),
      supabase.from('dc_likes').delete().eq('post_id',post.id),
      supabase.from('dc_saved_posts').delete().eq('post_id',post.id)
    ])
    if(cr.error||lr.error||sr.error){notify('Nettoyage impossible : '+(cr.error?.message||lr.error?.message||sr.error?.message));return}
    if(post.media_path){const bucket=post.media_type==='video'?'dev-connect-videos':'dev-connect-photos';const rm=await supabase.storage.from(bucket).remove([post.media_path]);if(rm.error){notify(rm.error.message);return}}
    const {error}=await supabase.from('dc_posts').delete().eq('id',post.id)
    if(error){notify(error.message);return}
    setPosts(v=>v.filter(p=>p.id!==post.id));setSavedPostIds(v=>v.filter(id=>id!==post.id));setOpenPostMenu(null);notify('Publication supprimée.')
  }
  async function loadStories() {
    if (!supabase || !user) return
    const { data, error } = await supabase.from('dc_stories')
      .select('id,user_id,media_path,caption,created_at,expires_at')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: true })
      .limit(300)
    if (error) { notify('Chargement des stories impossible : ' + error.message); return }
    const rows = data ?? []
    const ids = [...new Set(rows.map(row => row.user_id))]
    const { data: profiles } = ids.length
      ? await supabase.from('dc_profiles').select('id,username,display_name,avatar_path').in('id', ids)
      : { data: [] as Profile[] }
    const built: Story[] = await Promise.all(rows.map(async row => {
      const { data: signed } = await supabase!.storage.from('dev-connect-stories').createSignedUrl(row.media_path, 3600)
      return { ...row, profile: (profiles ?? []).find(p => p.id === row.user_id) as Profile | undefined, mediaUrl: signed?.signedUrl }
    }))
    setStories(built.filter(story => !!story.mediaUrl))
  }

  async function publishStory() {
    if (!supabase || !user || storyBusy) return
    const file = storyInput.current?.files?.[0]
    if (!file) { notify('Choisis une photo pour ta story.'); return }
    if (!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)) { notify('Format accepté : JPG, PNG, WebP ou GIF.'); return }
    if (file.size > 10 * 1024 * 1024) { notify('La photo doit faire 10 Mo maximum.'); return }
    setStoryBusy(true)
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = user.id + '/' + crypto.randomUUID() + '.' + ext
    const { error: uploadError } = await supabase.storage.from('dev-connect-stories').upload(path, file, { contentType:file.type, upsert:false })
    if (uploadError) { setStoryBusy(false); notify('Envoi de la story impossible : ' + uploadError.message); return }
    const { error } = await supabase.from('dc_stories').insert({ user_id:user.id, media_path:path, caption:storyCaption.trim() })
    if (error) {
      await supabase.storage.from('dev-connect-stories').remove([path])
      setStoryBusy(false)
      notify('Enregistrement impossible : ' + error.message)
      return
    }
    setStoryCaption('')
    if (storyInput.current) storyInput.current.value = ''
    setStoryBusy(false)
    await loadStories()
    notify('Story publiée. Elle sera visible pendant 24 heures.')
  }

  async function deleteStory(story: Story) {
    if (!supabase || !user || story.user_id !== user.id) return
    if (!window.confirm('Supprimer cette story ?')) return
    const { error } = await supabase.from('dc_stories').delete().eq('id', story.id).eq('user_id', user.id)
    if (error) { notify('Suppression impossible : ' + error.message); return }
    const { error: storageError } = await supabase.storage.from('dev-connect-stories').remove([story.media_path])
    if (storageError) notify('Story supprimée, mais le fichier média reste à nettoyer : ' + storageError.message)
    setActiveStoryUser(null)
    await loadStories()
    notify('Story supprimée.')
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
    const [{ data: profiles }, { data: likes }, { data: allComments }, { data: savedRows }] = await Promise.all([
      supabase.from('dc_profiles').select('*').in('id', ids.length ? ids : [user.id]),
      supabase.from('dc_likes').select('post_id,user_id'),
      supabase.from('dc_comments').select('id,post_id,user_id,body'),
      supabase.from('dc_saved_posts').select('post_id').eq('user_id', user.id)
    ])
    const savedIds = (savedRows ?? []).map(x => x.post_id)
    setSavedPostIds(savedIds)
    const next = await Promise.all(rows.map(async row => {
      const bucket = row.media_type === 'video' ? 'dev-connect-videos' : 'dev-connect-photos'
      const { data: signed } = row.media_path ? await supabase!.storage.from(bucket).createSignedUrl(row.media_path, 3600) : { data: null }
      return { ...row, profile: profiles?.find(x => x.id === row.user_id) as Profile | undefined,
        mediaUrl: signed?.signedUrl, likes: likes?.filter(x => x.post_id === row.id).length ?? 0,
        comments: allComments?.filter(x => x.post_id === row.id).length ?? 0,
        liked: likes?.some(x => x.post_id === row.id && x.user_id === user.id) ?? false, saved: savedIds.includes(row.id) } as Post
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

  async function toggleSaved(post: Post) {
    if (!supabase || !user) return
    const result = post.saved
      ? await supabase.from('dc_saved_posts').delete().eq('post_id', post.id).eq('user_id', user.id)
      : await supabase.from('dc_saved_posts').insert({ post_id: post.id, user_id: user.id })
    if (result.error) { notify('Impossible de modifier les favoris : ' + result.error.message); return }
    setSavedPostIds(current => post.saved ? current.filter(id => id !== post.id) : [...current, post.id])
    setPosts(current => current.map(p => p.id === post.id ? { ...p, saved: !post.saved } : p))
    notify(post.saved ? 'Publication retirée des favoris.' : 'Publication ajoutée aux favoris.')
  }

  async function loadReelDrafts() {
    if(!supabase||!user)return
    const {data,error}=await supabase.from('dc_reel_drafts').select('id,caption,updated_at').eq('user_id',user.id).order('updated_at',{ascending:false}).limit(30)
    if(error){notify('Brouillons Reels indisponibles : '+error.message);return}
    setReelDrafts(data??[])
  }
  async function saveReelDraft() {
    if(!supabase||!user||reelDraftBusy||!reelDraftCaption.trim())return
    setReelDraftBusy(true)
    const {error}=await supabase.from('dc_reel_drafts').insert({user_id:user.id,caption:reelDraftCaption.trim()})
    setReelDraftBusy(false)
    if(error){notify('Enregistrement du brouillon impossible : '+error.message);return}
    setReelDraftCaption('');await loadReelDrafts();notify('Brouillon enregistré dans tes Reels.')
  }
  async function deleteReelDraft(id:string) {
    if(!supabase||!user)return
    const {error}=await supabase.from('dc_reel_drafts').delete().eq('id',id).eq('user_id',user.id)
    if(error){notify('Suppression impossible : '+error.message);return}
    setReelDrafts(rows=>rows.filter(row=>row.id!==id))
  }
  function useReelDraft(caption:string) {
    setDraft(caption)
    setActiveNav('Accueil')
    window.setTimeout(()=>document.getElementById('composer')?.focus(),80)
    notify('Texte du brouillon repris dans le créateur de publication. Ajoute une vidéo avant de publier en Reel.')
  }

  async function toggleRepost(post: Post) {
    if(!supabase||!user)return
    const {data:existing,error:lookupError}=await supabase.from('dc_post_reposts').select('post_id').eq('user_id',user.id).eq('post_id',post.id).maybeSingle()
    if(lookupError){notify('Repost indisponible : '+lookupError.message);return}
    const result=existing
      ? await supabase.from('dc_post_reposts').delete().eq('user_id',user.id).eq('post_id',post.id)
      : await supabase.from('dc_post_reposts').insert({user_id:user.id,post_id:post.id})
    if(result.error){notify('Impossible de modifier le repost : '+result.error.message);return}
    notify(existing?'Repost retiré de ton profil.':'Publication repostée sur ton profil.')
  }

  async function sharePost(post: Post) {
    const shareUrl = new URL(window.location.href)
    shareUrl.searchParams.set('post', post.id)
    const shareData = { title: 'DEV CONNECT', text: post.caption || 'Découvre cette publication sur DEV CONNECT.', url: shareUrl.toString() }
    try {
      if (navigator.share) {
        await navigator.share(shareData)
        notify('Partage prêt.')
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareData.text + ' ' + shareData.url)
        notify('Lien de partage copié.')
      } else {
        window.prompt('Copie ce lien pour le partager :', shareUrl.toString())
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') notify('Partage impossible : ' + error.message)
    }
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


  async function loadDirectory() {
    if (!supabase || !user) return
    const { data, error } = await supabase.from('dc_profiles').select('id,username,display_name,bio,avatar_path').neq('id', user.id).order('created_at', { ascending: false }).limit(100)
    if (error) notify(error.message); else setPeopleDirectory((data ?? []) as Profile[])
  }

  async function loadConversations(archiveView=showArchivedChats) {
    if (!supabase || !user) return
    const { data: mine, error } = await supabase.from('dc_conversation_members').select('conversation_id').eq('user_id', user.id)
    if (error) { notify(error.message); return }
    const ids = (mine ?? []).map(x => x.conversation_id)
    if (!ids.length) { setConversations([]); return }
    const [{ data: convs }, { data: members }, { data: messages }, {data:preferences}] = await Promise.all([
      supabase.from('dc_conversations').select('id,title,created_at,request_status,requested_by').in('id', ids).order('created_at', { ascending: false }),
      supabase.from('dc_conversation_members').select('conversation_id,user_id').in('conversation_id', ids),
      supabase.from('dc_messages').select('conversation_id').in('conversation_id', ids),
      supabase.from('dc_conversation_settings').select('conversation_id,archived,pinned').eq('user_id',user.id).in('conversation_id',ids)
    ])
    const otherIds = [...new Set((members ?? []).filter(x => x.user_id !== user.id).map(x => x.user_id))]
    const { data: profiles } = otherIds.length ? await supabase.from('dc_profiles').select('id,username,display_name,bio,avatar_path').in('id', otherIds) : { data: [] as Profile[] }
    const withPeople=(convs ?? []).map(c => ({ ...c, other: (profiles ?? []).find(p => p.id === (members ?? []).find(m => m.conversation_id === c.id && m.user_id !== user.id)?.user_id) as Profile | undefined }));
    const conversationsWithMessages=new Set((messages??[]).map(m=>m.conversation_id));
    const preferenceMap=new Map((preferences??[]).map(p=>[p.conversation_id,p]));
    const visible=withPeople.filter(c=>c.request_status!=='pending'||c.requested_by===user.id||conversationsWithMessages.has(c.id)).filter(c=>archiveView?!!preferenceMap.get(c.id)?.archived:!preferenceMap.get(c.id)?.archived).sort((a,b)=>Number(!!preferenceMap.get(b.id)?.pinned)-Number(!!preferenceMap.get(a.id)?.pinned));
    setConversations(visible)
  }

  async function startConversation(person: Profile) {
    if (!supabase || !user) return
    const {data:authData,error:authError}=await supabase.auth.getUser()
    const authUser=authData.user
    if(authError||!authUser){notify('Ta session a expiré. Reconnecte-toi puis réessaie.');return}
    const authUserId=authUser.id
    if(person.id===authUserId)return
    if (conversationStarts.current.has(person.id)) return
    conversationStarts.current.add(person.id)
    try {
      const existing = conversations.find(c => c.other?.id === person.id)
      if (existing) { setActiveConversation(existing.id); await loadDirectMessages(existing.id); return }
      // Recheck Supabase instead of relying only on the currently loaded UI state.
      const { data: mine, error: mineError } = await supabase.from('dc_conversation_members').select('conversation_id').eq('user_id', authUserId)
      if (mineError) { notify(mineError.message); return }
      const ids = (mine ?? []).map(row => row.conversation_id)
      if (ids.length) {
        const { data: members, error: membersError } = await supabase.from('dc_conversation_members').select('conversation_id,user_id').in('conversation_id', ids)
        if (membersError) { notify(membersError.message); return }
        const matching = (members ?? []).filter(row => row.user_id === authUserId || row.user_id === person.id)
        const grouped = new Map<string, string[]>()
        matching.forEach(row => grouped.set(row.conversation_id, [...(grouped.get(row.conversation_id) ?? []), row.user_id]))
        const foundId = [...grouped.entries()].find(([, membersForRoom]) => membersForRoom.length === 2 && membersForRoom.includes(authUserId) && membersForRoom.includes(person.id))?.[0]
        if (foundId) {
          const { data: found } = await supabase.from('dc_conversations').select('id,title,created_at,request_status,requested_by').eq('id', foundId).single()
          if (found) {
            setConversations(current => current.some(c => c.id === found.id) ? current : [{ ...found, other: person }, ...current])
            setActiveConversation(found.id)
            await loadDirectMessages(found.id)
            return
          }
        }
      }
      const {data:conversationId,error:requestError}=await supabase.rpc('dc_start_conversation_request',{p_other_user_id:person.id})
      if(requestError||!conversationId){notify(requestError?.message||'Impossible de créer la demande.');return}
      const {data:conv,error:conversationError}=await supabase.from('dc_conversations').select('id,title,created_at,request_status,requested_by').eq('id',conversationId).single()
      if(conversationError||!conv){notify(conversationError?.message||'Demande créée, mais impossible de charger la conversation.');return}
      setConversations(current=>current.some(c=>c.id===conv.id)?current:[{...conv,other:person},...current])
      setActiveConversation(conv.id)
      setDirectMessages([])
    } finally { conversationStarts.current.delete(person.id) }
  }

  async function respondToConversation(conversationId:string, decision:'accepted'|'rejected') {
    if(!supabase||!user)return
    const {data,error}=await supabase.from('dc_conversations').update({request_status:decision,responded_at:new Date().toISOString()}).eq('id',conversationId).eq('request_status','pending').select('id').maybeSingle()
    if(error||!data){notify('Réponse à la demande impossible : '+(error?.message||'La demande a déjà été traitée.'));return}
    await loadConversations()
    if(decision==='accepted'){setActiveConversation(conversationId);await loadDirectMessages(conversationId);notify('Demande acceptée. Vous pouvez maintenant discuter.')}
    else {setActiveConversation(null);setDirectMessages([]);notify('Demande de conversation refusée.')}
  }

  async function loadDirectMessages(conversationId: string) {
    if (!supabase || !user) return
    const { data, error } = await supabase.from('dc_messages').select('id,sender_id,body,created_at,reply_to_message_id').eq('conversation_id', conversationId).order('created_at', { ascending: true }).limit(200)
    if(error){notify(error.message);return}
    const rawRows=(data??[]).filter(m=>!m.body?.startsWith('[[dc-call:'))
    const {data:preferences}=await supabase.from('dc_conversation_settings').select('*').eq('conversation_id',conversationId).eq('user_id',user.id).maybeSingle()
    const settings={read_receipts:preferences?.read_receipts??true,muted:preferences?.muted??false,media_preview:preferences?.media_preview??true,theme:(preferences?.theme??'clair') as 'clair'|'sombre'|'orange',font_size:(preferences?.font_size??'normal') as 'petit'|'normal'|'grand',archived:preferences?.archived??false,pinned:preferences?.pinned??false}
    setChatSettings(settings)
    const rows=await Promise.all(rawRows.map(async m=>{
      const match=m.body.match(/^\[\[dc-(image|audio):(.+)\]\]$/)
      if(!match)return m
      const {data:signed}=await supabase!.storage.from('dev-connect-message-media').createSignedUrl(match[2],3600)
      return {...m,mediaUrl:signed?.signedUrl,mediaKind:match[1]}
    }))
    setDirectMessages(rows)
    const messageIds=rawRows.map(m=>m.id)
    if(messageIds.length){const {data:reactionRows}=await supabase.from('dc_message_reactions').select('message_id,user_id,reaction').in('message_id',messageIds);const grouped:Record<string,Array<{user_id:string;reaction:string}>>={};(reactionRows??[]).forEach(r=>{grouped[r.message_id]??=[];grouped[r.message_id].push({user_id:r.user_id,reaction:r.reaction})});setMessageReactions(grouped)}else setMessageReactions({})
    const incoming=rows.filter(m=>m.sender_id!==user.id)
    if(incoming.length&&settings.read_receipts){const {data:reads}=await supabase.from('dc_message_reads').select('message_id,read_at').eq('user_id',user.id).in('message_id',incoming.map(m=>m.id));const readSet=new Set((reads??[]).map(r=>r.message_id));const unread=incoming.filter(m=>!readSet.has(m.id));if(unread.length){const {error:readError}=await supabase.from('dc_message_reads').insert(unread.map(m=>({message_id:m.id,user_id:user.id})));if(!readError){const now=new Date().toISOString();setMessageReadIds(ids=>Array.from(new Set([...ids,...unread.map(m=>m.id)])));setMessageReadAt(times=>({...times,...Object.fromEntries(unread.map(m=>[m.id,now]))}))}}}
    const outgoing=rawRows.filter(m=>m.sender_id===user.id)
    if(outgoing.length){const {data:reads}=await supabase.from('dc_message_reads').select('message_id,read_at').in('message_id',outgoing.map(m=>m.id)).neq('user_id',user.id);if(reads){const times=Object.fromEntries(reads.map(r=>[r.message_id,r.read_at]));setMessageReadAt(current=>({...current,...times}));setMessageReadIds(current=>Array.from(new Set([...current,...reads.map(r=>r.message_id)])))}}
  }

  async function toggleMessageReaction(messageId:string,reaction:string) {
    if(!supabase||!user)return
    const existing=(messageReactions[messageId]??[]).find(r=>r.user_id===user.id)
    const result=existing?.reaction===reaction
      ? await supabase.from('dc_message_reactions').delete().eq('message_id',messageId).eq('user_id',user.id)
      : await supabase.from('dc_message_reactions').upsert({message_id:messageId,user_id:user.id,reaction},{onConflict:'message_id,user_id'})
    if(result.error){notify('Réaction impossible : '+result.error.message);return}
    setMessageReactions(current=>({...current,[messageId]:[...(current[messageId]??[]).filter(r=>r.user_id!==user.id),...(existing?.reaction===reaction?[]:[{user_id:user.id,reaction}])]}))
  }

  async function saveChatSettings(patch:Partial<typeof chatSettings>) {
    if(!supabase||!user||!activeConversation)return
    const next={...chatSettings,...patch};setChatSettings(next)
    const {error}=await supabase.from('dc_conversation_settings').upsert({conversation_id:activeConversation,user_id:user.id,...next,updated_at:new Date().toISOString()},{onConflict:'conversation_id,user_id'})
    if(error){setChatSettings(chatSettings);notify('Paramètre non enregistré : '+error.message);return}
    if(patch.archived!==undefined){await loadConversations();if(patch.archived)setActiveConversation(null)}
    else if(patch.pinned!==undefined)await loadConversations()
  }

  function updatePrivateCall(next: typeof privateCall) {
    privateCallRef.current=next
    setPrivateCall(next)
  }

  async function sendPrivateCallSignal(payload: Record<string,unknown>) {
    if(!supabase||!user)throw new Error('Connexion requise pour appeler.')
    const {error}=await supabase.from('dc_messages').insert({
      conversation_id:String(payload.conversationId||privateCallRef.current?.conversationId||''),
      sender_id:user.id,
      body:'[[dc-call:'+JSON.stringify(payload)+']]'
    })
    if(error)throw new Error('Signalisation de l’appel impossible : '+error.message)
  }

  function closePrivateCall() {
    privatePeerRef.current?.close()
    privatePeerRef.current=null
    privateLocalStreamRef.current?.getTracks().forEach(track=>track.stop())
    privateLocalStreamRef.current=null
    setPrivateLocalStream(null)
    setPrivateRemoteStream(null)
    setPrivateMicMuted(false)
    setPrivateCameraOff(false)
    privateCallOfferRef.current=null
    privateCallIceQueueRef.current=[]
    if(privateCallRef.current?.id)privateCallPendingIceRef.current.delete(privateCallRef.current.id)
    updatePrivateCall(null)
  }

  function createPrivatePeer(callId:string,conversationId:string,remoteUserId:string) {
    const pc=new RTCPeerConnection({iceServers:liveIceServersRef.current,iceTransportPolicy:'all'})
    privatePeerRef.current=pc
    pc.onicecandidate=event=>{
      if(!event.candidate)return
      void sendPrivateCallSignal({type:'candidate',callId,conversationId,to:remoteUserId,candidate:event.candidate.toJSON()}).catch(error=>notify(error instanceof Error?error.message:'Erreur réseau pendant l’appel.'))
    }
    pc.ontrack=event=>{
      const stream=event.streams?.[0]||new MediaStream([event.track])
      setPrivateRemoteStream(stream)
    }
    pc.onconnectionstatechange=()=>{
      if(pc.connectionState==='connected'){
        const current=privateCallRef.current
        if(current?.id===callId)updatePrivateCall({...current,status:'active'})
      }else if(pc.connectionState==='failed'){
        notify('La connexion de l’appel a échoué. Vérifie le réseau des deux participants.')
        closePrivateCall()
      }
    }
    return pc
  }

  async function startPrivateCall(kind:'audio'|'video') {
    if(!supabase||!user||!activeConversation)return
    const conversation=conversations.find(c=>c.id===activeConversation)
    if(conversation?.request_status!=='accepted'){notify('Accepte d’abord la demande de conversation pour appeler.');return}
    if(privateCallRef.current){notify('Un appel est déjà en cours.');return}
    const remoteUserId=conversation.other?.id
    if(!remoteUserId){notify('Impossible d’identifier le membre à appeler.');return}
    const callId=crypto.randomUUID()
    try{
      await loadLiveIceServers()
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:kind==='video'})
      privateLocalStreamRef.current=stream
      setPrivateLocalStream(stream)
      const pc=createPrivatePeer(callId,activeConversation,remoteUserId)
      stream.getTracks().forEach(track=>pc.addTrack(track,stream))
      const offer=await pc.createOffer()
      await pc.setLocalDescription(offer)
      updatePrivateCall({id:callId,conversationId:activeConversation,remoteUserId,remoteName:conversation.other?.display_name||'Membre',kind,status:'calling',incoming:false})
      await sendPrivateCallSignal({type:'offer',callId,conversationId:activeConversation,to:remoteUserId,kind,sdp:pc.localDescription?.toJSON()})
    }catch(error){
      closePrivateCall()
      notify(error instanceof Error?error.message:'Impossible de démarrer l’appel. Vérifie les autorisations du micro et de la caméra.')
    }
  }

  async function acceptPrivateCall() {
    const offer=privateCallOfferRef.current
    const current=privateCallRef.current
    if(!offer||!current||!user)return
    try{
      updatePrivateCall({...current,status:'connecting'})
      await loadLiveIceServers()
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:current.kind==='video'})
      privateLocalStreamRef.current=stream
      setPrivateLocalStream(stream)
      const pc=createPrivatePeer(current.id,current.conversationId,current.remoteUserId)
      await pc.setRemoteDescription(new RTCSessionDescription(offer.sdp))
      stream.getTracks().forEach(track=>pc.addTrack(track,stream))
      const queued=[...privateCallIceQueueRef.current.splice(0),...(privateCallPendingIceRef.current.get(current.id)||[])]
      privateCallPendingIceRef.current.delete(current.id)
      for(const candidate of queued){try{await pc.addIceCandidate(new RTCIceCandidate(candidate))}catch{}}
      const answer=await pc.createAnswer()
      await pc.setLocalDescription(answer)
      await sendPrivateCallSignal({type:'answer',callId:current.id,conversationId:current.conversationId,to:current.remoteUserId,sdp:pc.localDescription?.toJSON()})
      updatePrivateCall({...current,status:'connecting',incoming:false})
    }catch(error){
      notify(error instanceof Error?error.message:'Impossible de rejoindre l’appel. Vérifie les autorisations du micro et de la caméra.')
      closePrivateCall()
    }
  }

  async function declinePrivateCall() {
    const current=privateCallRef.current
    if(current)try{await sendPrivateCallSignal({type:'decline',callId:current.id,conversationId:current.conversationId,to:current.remoteUserId})}catch{}
    closePrivateCall()
  }

  async function endPrivateCall() {
    const current=privateCallRef.current
    if(current)try{await sendPrivateCallSignal({type:'hangup',callId:current.id,conversationId:current.conversationId,to:current.remoteUserId})}catch{}
    closePrivateCall()
  }

  function togglePrivateCallMic() {
    const next=!privateMicMuted
    privateLocalStreamRef.current?.getAudioTracks().forEach(track=>{track.enabled=!next})
    setPrivateMicMuted(next)
  }

  function togglePrivateCallCamera() {
    const next=!privateCameraOff
    privateLocalStreamRef.current?.getVideoTracks().forEach(track=>{track.enabled=!next})
    setPrivateCameraOff(next)
  }

  async function pollPrivateCallSignals() {
    if(!supabase||!user||activeNav!=='Messages')return
    const ids=conversations.filter(c=>c.request_status==='accepted').map(c=>c.id)
    if(!ids.length)return
    const {data,error}=await supabase.from('dc_messages').select('id,sender_id,body,conversation_id,created_at').in('conversation_id',ids).like('body','[[dc-call:%').gte('created_at',new Date(Date.now()-120000).toISOString()).order('created_at',{ascending:false}).limit(150)
    if(error)return
    for(const row of [...(data??[])].reverse()){
      if(privateCallProcessedRef.current.has(row.id))continue
      privateCallProcessedRef.current.add(row.id)
      let signal:any
      try{signal=JSON.parse(row.body.slice('[[dc-call:'.length,-2))}catch{continue}
      if(!signal||signal.to!==user.id||row.sender_id===user.id)continue
      const current=privateCallRef.current
      if(signal.type==='offer'){
        if(Date.now()-new Date(row.created_at).getTime()>90000)continue
        if(current){
          try{await sendPrivateCallSignal({type:'busy',callId:signal.callId,conversationId:signal.conversationId,to:row.sender_id})}catch{}
          continue
        }
        const conversation=conversations.find(c=>c.id===signal.conversationId)
        if(!conversation||conversation.request_status!=='accepted')continue
        privateCallOfferRef.current=signal
        setActiveConversation(signal.conversationId)
        updatePrivateCall({id:signal.callId,conversationId:signal.conversationId,remoteUserId:row.sender_id,remoteName:conversation.other?.display_name||'Membre',kind:signal.kind==='video'?'video':'audio',status:'ringing',incoming:true})
      }else if(signal.type==='answer'&&current?.id===signal.callId&&privatePeerRef.current&&!privatePeerRef.current.remoteDescription){
        try{
          await privatePeerRef.current.setRemoteDescription(new RTCSessionDescription(signal.sdp))
          const queued=[...privateCallIceQueueRef.current.splice(0),...(privateCallPendingIceRef.current.get(signal.callId)||[])]
          privateCallPendingIceRef.current.delete(signal.callId)
          for(const candidate of queued){try{await privatePeerRef.current.addIceCandidate(new RTCIceCandidate(candidate))}catch{}}
        }catch{notify('Réponse d’appel invalide.');closePrivateCall()}
      }else if(signal.type==='candidate'){
        const candidate=signal.candidate as RTCIceCandidateInit
        if(current?.id===signal.callId&&privatePeerRef.current?.remoteDescription){
          try{await privatePeerRef.current.addIceCandidate(new RTCIceCandidate(candidate))}catch{}
        }else if(current?.id===signal.callId){privateCallIceQueueRef.current.push(candidate)}
        else{
          const queued=privateCallPendingIceRef.current.get(signal.callId)||[]
          queued.push(candidate)
          privateCallPendingIceRef.current.set(signal.callId,queued)
        }
      }else if(['hangup','decline','busy'].includes(signal.type)&&current?.id===signal.callId){
        closePrivateCall()
        if(signal.type==='decline')notify('L’appel a été refusé.')
        else if(signal.type==='busy')notify('Ce membre est déjà en appel.')
        else notify('L’appel est terminé.')
      }
    }
  }

  async function sendDirectMessage() {
    if (!supabase || !user || !activeConversation || !messageDraft.trim()) return
    const conversation=conversations.find(c=>c.id===activeConversation)
    if(conversation?.request_status==='rejected'||(conversation?.request_status==='pending'&&conversation.requested_by!==user.id)){notify('Cette demande doit être acceptée avant de répondre.');return}
    if(conversation?.request_status==='pending'&&directMessages.length>0){notify('Ta demande a été envoyée. Attends son acceptation avant de renvoyer un message.');return}
    const body = messageDraft.trim()
    const { error } = await supabase.from('dc_messages').insert({ conversation_id: activeConversation, sender_id: user.id, body, reply_to_message_id: replyingTo?.id ?? null })
    if (error) notify(error.message); else { setMessageDraft(''); setReplyingTo(null); await loadDirectMessages(activeConversation) }
  }
  async function sendMessageMedia(file:File,kind:'image'|'audio') {
    if(!supabase||!user||!activeConversation)return
    const conversation=conversations.find(c=>c.id===activeConversation)
    if(conversation?.request_status==='rejected'||(conversation?.request_status==='pending'&&(conversation.requested_by!==user.id||directMessages.length>0))){notify('Attends que la demande de conversation soit acceptée avant d’envoyer un média.');return}
    const max=kind==='image'?8*1024*1024:8*1024*1024
    if(file.size>max){notify('Fichier trop volumineux (8 Mo maximum).');return}
    const mime=file.type.split(';')[0]
    const allowed=kind==='image'?['image/jpeg','image/png','image/webp']:['audio/webm','audio/ogg','audio/mp4','audio/mpeg']
    if(!allowed.includes(mime)){notify('Format de média non pris en charge.');return}
    const ext=file.type.split('/')[1]?.replace('jpeg','jpg')|| (kind==='image'?'jpg':'webm')
    const path=activeConversation+'/'+user.id+'/'+crypto.randomUUID()+'.'+ext
    const {error:uploadError}=await supabase.storage.from('dev-connect-message-media').upload(path,file,{contentType:mime,upsert:false})
    if(uploadError){notify('Envoi du média impossible : '+uploadError.message);return}
    const {error}=await supabase.from('dc_messages').insert({conversation_id:activeConversation,sender_id:user.id,body:'[[dc-'+kind+':'+path+']]'} )
    if(error){await supabase.storage.from('dev-connect-message-media').remove([path]);notify('Message non envoyé : '+error.message);return}
    await loadDirectMessages(activeConversation)
  }
  async function startVoiceNote() {
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){notify('Les notes vocales ne sont pas prises en charge par ce navigateur.');return}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true})
      const recorder=new MediaRecorder(stream);voiceRecorder.current=recorder;voiceChunks.current=[]
      recorder.ondataavailable=e=>{if(e.data.size)voiceChunks.current.push(e.data)}
      recorder.onstop=()=>{const blob=new Blob(voiceChunks.current,{type:recorder.mimeType||'audio/webm'});stream.getTracks().forEach(t=>t.stop());setIsRecordingVoice(false);if(blob.size)void sendMessageMedia(new File([blob],'note-vocale.webm',{type:blob.type}),'audio')}
      recorder.start();setIsRecordingVoice(true)
      if(!voicePressHeld.current)recorder.stop()
    }catch{voicePressHeld.current=false;setIsRecordingVoice(false);notify('Autorise le microphone pour enregistrer une note vocale.')}
  }
  function stopVoiceNote(){voicePressHeld.current=false;if(voiceRecorder.current?.state==='recording')voiceRecorder.current.stop()}

  async function loadCommunityEvents(communityIds:string[]) {
    if(!supabase||!user||!communityIds.length){setCommunityEvents([]);return}
    const {data,error}=await supabase.from('dc_community_events').select('id,community_id,organizer_id,title,description,starts_at,location').in('community_id',communityIds).gte('starts_at',new Date(Date.now()-86400000).toISOString()).order('starts_at').limit(100)
    if(error){notify('Événements indisponibles : '+error.message);return}
    const rows=data??[];setCommunityEvents(rows)
    if(rows.length){const {data:rsvps}=await supabase.from('dc_community_event_rsvps').select('event_id').eq('user_id',user.id).in('event_id',rows.map(e=>e.id));setEventRsvps((rsvps??[]).map(r=>r.event_id))}
  }
  async function createCommunityEvent(communityId:string) {
    if(!supabase||!user)return
    if(eventTitle.trim().length<3||!eventStartsAt){notify('Ajoute un titre et une date.');return}
    const {error}=await supabase.from('dc_community_events').insert({community_id:communityId,organizer_id:user.id,title:eventTitle.trim(),description:eventDescription.trim(),location:eventLocation.trim(),starts_at:new Date(eventStartsAt).toISOString()})
    if(error){notify('Création de l’événement impossible : '+error.message);return}
    setEventTitle('');setEventDescription('');setEventLocation('');setEventStartsAt('');await loadCommunityEvents([communityId]);notify('Événement créé.')
  }
  async function toggleEventRsvp(eventId:string) {
    if(!supabase||!user)return
    const attending=eventRsvps.includes(eventId)
    const result=attending?await supabase.from('dc_community_event_rsvps').delete().eq('event_id',eventId).eq('user_id',user.id):await supabase.from('dc_community_event_rsvps').insert({event_id:eventId,user_id:user.id,response:'going'})
    if(result.error){notify(result.error.message);return}
    setEventRsvps(ids=>attending?ids.filter(id=>id!==eventId):[...ids,eventId])
  }

  async function loadCommunities() {
    if (!supabase || !user) return
    const [{ data, error }, { data: memberships }] = await Promise.all([
      supabase.from('dc_communities').select('id,name,description,owner_id,created_at').order('created_at', { ascending: false }),
      supabase.from('dc_community_members').select('community_id').eq('user_id', user.id)
    ])
    if (error) { notify(error.message); return }
    const joined = new Set((memberships ?? []).map(m => m.community_id))
    const ids = (data ?? []).map(c => c.id)
    const { data: allMembers } = ids.length ? await supabase.from('dc_community_members').select('community_id').in('community_id', ids) : { data: [] }
    setCommunities((data ?? []).map(c => ({ ...c, members: (allMembers ?? []).filter(m => m.community_id === c.id).length, joined: joined.has(c.id) })))
    await loadCommunityEvents((data??[]).filter(c=>joined.has(c.id)).map(c=>c.id))
  }

  async function createCommunity() {
    if (!supabase || !user || newCommunityName.trim().length < 3) { notify('Le nom doit contenir au moins 3 caractères.'); return }
    const { data, error } = await supabase.from('dc_communities').insert({ owner_id: user.id, name: newCommunityName.trim(), description: newCommunityDescription.trim() }).select('id').single()
    if (error || !data) { notify(error?.message || 'Création impossible.'); return }
    const { error: joinError } = await supabase.from('dc_community_members').insert({ community_id: data.id, user_id: user.id })
    if (joinError) notify(joinError.message)
    setNewCommunityName(''); setNewCommunityDescription('')
    await loadCommunities()
    setActiveCommunity(data.id)
    await loadCommunityPosts(data.id)
  }

  async function joinCommunity(communityId: string, joined: boolean) {
    if (!supabase || !user) return
    const result = joined
      ? await supabase.from('dc_community_members').delete().eq('community_id', communityId).eq('user_id', user.id)
      : await supabase.from('dc_community_members').insert({ community_id: communityId, user_id: user.id })
    if (result.error) notify(result.error.message)
    else { await loadCommunities(); if (!joined) { setActiveCommunity(communityId); await loadCommunityPosts(communityId) } else if (activeCommunity === communityId) setActiveCommunity(null) }
  }

  async function deleteCommunityPost(postId:string) {
    if(!supabase||!user||!activeCommunity)return
    const {error}=await supabase.from('dc_community_posts').delete().eq('id',postId).eq('community_id',activeCommunity)
    if(error){notify('Suppression impossible : '+error.message);return}
    setCommunityPosts(rows=>rows.filter(row=>row.id!==postId))
  }
  async function loadCommunityPosts(communityId: string) {
    if (!supabase) return
    const { data, error } = await supabase.from('dc_community_posts').select('id,user_id,body,created_at').eq('community_id', communityId).order('created_at', { ascending: true }).limit(100)
    if (error) notify(error.message); else setCommunityPosts(data ?? [])
  }

  async function sendCommunityPost() {
    if (!supabase || !user || !activeCommunity || !communityDraft.trim()) return
    const { error } = await supabase.from('dc_community_posts').insert({ community_id: activeCommunity, user_id: user.id, body: communityDraft.trim() })
    if (error) notify(error.message); else { setCommunityDraft(''); await loadCommunityPosts(activeCommunity) }
  }

  async function loadLiveSettings(roomId:string) {
    if(!supabase)return
    const {data,error}=await supabase.from('dc_live_room_settings').select('chat_enabled,slow_mode_seconds').eq('room_id',roomId).maybeSingle()
    if(error){setLiveMediaError('Options LIVE indisponibles : '+error.message);return}
    if(data){setLiveChatEnabled(data.chat_enabled);setLiveSlowMode(data.slow_mode_seconds)}
    else {setLiveChatEnabled(true);setLiveSlowMode(0)}
  }

  async function saveLiveSettings(next:{chat_enabled?:boolean;slow_mode_seconds?:number}) {
    if(!supabase||!user||!activeLiveRoom||!isVerified||liveSettingsBusy)return
    const room=liveRooms.find(r=>r.id===activeLiveRoom)
    if(room?.host_id!==user.id){notify('Seul l’hôte certifié peut modifier ces options.');return}
    setLiveSettingsBusy(true)
    const {error}=await supabase.from('dc_live_room_settings').upsert({
      room_id:activeLiveRoom,host_id:user.id,chat_enabled:next.chat_enabled??liveChatEnabled,
      slow_mode_seconds:next.slow_mode_seconds??liveSlowMode,updated_at:new Date().toISOString()
    },{onConflict:'room_id'})
    setLiveSettingsBusy(false)
    if(error){notify('Modification LIVE impossible : '+error.message);return}
    if(next.chat_enabled!==undefined)setLiveChatEnabled(next.chat_enabled)
    if(next.slow_mode_seconds!==undefined)setLiveSlowMode(next.slow_mode_seconds)
    notify('Options LIVE mises à jour.')
  }

  async function removeLiveParticipant(participantId:string) {
    if(!supabase||!user||!activeLiveRoom||!isVerified)return
    const {error}=await supabase.rpc('dc_host_remove_live_participant',{p_room_id:activeLiveRoom,p_user_id:participantId})
    if(error){notify('Retrait impossible : '+error.message);return}
    peerConnections.current.get(participantId)?.close()
    peerConnections.current.delete(participantId)
    setRemoteLiveStreams(current=>{const next={...current};delete next[participantId];return next})
    await loadLiveParticipants(activeLiveRoom)
    notify('Participant retiré du LIVE.')
  }

  async function loadLiveRooms() {
    if (!supabase) return
    const { data, error } = await supabase.from('dc_live_rooms').select('id,host_id,title,description,created_at,status').eq('status', 'live').order('created_at', { ascending: false })
    if (error) notify(error.message); else setLiveRooms(data ?? [])
  }

  async function loadLiveParticipants(roomId: string) {
    if (!supabase) return []
    const { data, error } = await supabase.from('dc_live_participants').select('room_id,user_id,joined_at').eq('room_id', roomId).order('joined_at')
    if (error) { setLiveMediaError('Impossible de charger les participants : ' + error.message); return [] }
    setLiveParticipants(data ?? [])
    const ids = (data ?? []).map(row => row.user_id)
    if (ids.length) {
      const { data: profiles } = await supabase.from('dc_profiles').select('id,username,display_name,bio,avatar_path').in('id', ids)
      setLiveParticipantProfiles(Object.fromEntries((profiles ?? []).map(p => [p.id, p as Profile])))
    } else setLiveParticipantProfiles({})
    return data ?? []
  }

  async function sendLiveSignal(roomId: string, recipientId: string, signalType: 'offer'|'answer'|'ice', payload: unknown) {
    if (!supabase || !user) return
    const { error } = await supabase.from('dc_live_signals').insert({
      room_id: roomId, sender_id: user.id, recipient_id: recipientId, signal_type: signalType, payload
    })
    if (error) setLiveMediaError('Signal audio non transmis : ' + error.message)
  }

  function getLivePeer(roomId: string, remoteId: string) {
    const existing = peerConnections.current.get(remoteId)
    if (existing) return existing
    const iceServers = liveIceServersRef.current
    const pc = new RTCPeerConnection({ iceServers, iceTransportPolicy: 'all' })
    localLiveStreamRef.current?.getTracks().forEach(track => pc.addTrack(track, localLiveStreamRef.current!))
    pc.onicecandidate = event => {
      if (event.candidate) void sendLiveSignal(roomId, remoteId, 'ice', event.candidate.toJSON())
    }
    pc.ontrack = event => {
      const stream = event.streams[0]
      if (stream) setRemoteLiveStreams(current => ({ ...current, [remoteId]: stream }))
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        setLiveMediaError('La connexion audio du LIVE a échoué. Vérifie le réseau des participants puis réessaie de rejoindre le direct.')
      }
    }
    peerConnections.current.set(remoteId, pc)
    return pc
  }

  async function flushPendingLiveIce(remoteId: string, pc: RTCPeerConnection) {
    const queued = pendingLiveIce.current.get(remoteId) ?? []
    pendingLiveIce.current.delete(remoteId)
    for (const candidate of queued) {
      try { await pc.addIceCandidate(new RTCIceCandidate(candidate)) }
      catch (error) { setLiveMediaError('Impossible de finaliser la connexion audio : ' + (error instanceof Error ? error.message : 'erreur réseau')) }
    }
  }

  async function handleLiveSignal(signal: {room_id:string;sender_id:string;recipient_id:string;signal_type:'offer'|'answer'|'ice';payload:any}) {
    if (!user || signal.recipient_id !== user.id) return
    const pc = getLivePeer(signal.room_id, signal.sender_id)
    try {
      if (signal.signal_type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.payload))
        await flushPendingLiveIce(signal.sender_id, pc)
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        await sendLiveSignal(signal.room_id, signal.sender_id, 'answer', answer)
      } else if (signal.signal_type === 'answer') {
        if (pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signal.payload))
          await flushPendingLiveIce(signal.sender_id, pc)
        }
      } else if (signal.signal_type === 'ice') {
        if (pc.remoteDescription) await pc.addIceCandidate(new RTCIceCandidate(signal.payload))
        else {
          const queued = pendingLiveIce.current.get(signal.sender_id) ?? []
          queued.push(signal.payload as RTCIceCandidateInit)
          pendingLiveIce.current.set(signal.sender_id, queued)
        }
      }
    } catch (error) {
      setLiveMediaError('Connexion audio impossible : ' + (error instanceof Error ? error.message : 'erreur inconnue'))
    }
  }

  async function connectLiveRoom(roomId: string) {
    if (!supabase || !user) return false
    if (activeLiveRoom && activeLiveRoom !== roomId) {
      notify('Quitte d’abord ton LIVE actuel.')
      return false
    }
    setLiveMediaError('')
    try {
      await loadLiveIceServers()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Relais audio indisponible.'
      setLiveMediaError(message)
      notify(message)
      return false
    }
    let stream: MediaStream
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Le micro nécessite un navigateur compatible et une connexion HTTPS.')
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Autorisation du micro refusée.'
      setLiveMediaError(message)
      notify('Micro indisponible : ' + message)
      return false
    }

    const { error: joinError } = await supabase.rpc('dc_join_live_room', { p_room_id: roomId })
    if (joinError) {
      stream.getTracks().forEach(track => track.stop())
      setLiveMediaError(joinError.message)
      notify('Impossible de rejoindre le LIVE : ' + joinError.message)
      return false
    }

    localLiveStreamRef.current = stream
    setLocalLiveStream(stream)
    setLiveMuted(false)
    setLiveCameraOn(true)
    setActiveLiveRoom(roomId)
    await loadLiveMessages(roomId)

    const channel = supabase.channel('dc-live-' + roomId + '-' + user.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dc_live_signals', filter: 'room_id=eq.' + roomId }, payload => {
        void handleLiveSignal(payload.new as any)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dc_live_participants', filter: 'room_id=eq.' + roomId }, payload => {
        if (payload.eventType === 'DELETE') {
          const removed = (payload.old as any).user_id as string | undefined
          if (removed && removed !== user.id) {
            peerConnections.current.get(removed)?.close()
            peerConnections.current.delete(removed)
            setRemoteLiveStreams(current => { const next = { ...current }; delete next[removed]; return next })
          }
        }
        void loadLiveParticipants(roomId)
      })
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setLiveMediaError('La signalisation temps réel est indisponible. Réessaie de rejoindre le LIVE.')
        }
      })
    liveChannel.current = channel

    const participants = await loadLiveParticipants(roomId)
    for (const participant of participants) {
      if (participant.user_id === user.id) continue
      const pc = getLivePeer(roomId, participant.user_id)
      try {
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        await sendLiveSignal(roomId, participant.user_id, 'offer', offer)
      } catch (error) {
        setLiveMediaError('Impossible de démarrer la connexion audio : ' + (error instanceof Error ? error.message : 'erreur inconnue'))
      }
    }
    await loadLiveRooms()
    return true
  }

  async function leaveLiveRoom(roomId: string) {
    if (!supabase) return
    if (liveChannel.current) {
      await supabase.removeChannel(liveChannel.current)
      liveChannel.current = null
    }
    await supabase.rpc('dc_leave_live_room', { p_room_id: roomId })
    peerConnections.current.forEach(pc => pc.close())
    peerConnections.current.clear()
    pendingLiveIce.current.clear()
    localLiveStreamRef.current?.getTracks().forEach(track => track.stop())
    localLiveStreamRef.current = null
    setLocalLiveStream(null)
    setRemoteLiveStreams({})
    setLiveParticipants([])
    setActiveLiveRoom(null)
    setLiveMessages([])
    await loadLiveRooms()
  }

  async function startLiveRoom() {
    if (!supabase || !user || liveTitle.trim().length < 3) { notify('Donne un titre de 3 caractères minimum à ton direct.'); return }
    if (activeLiveRoom) { notify('Tu es déjà dans un LIVE.'); return }
    const { data, error } = await supabase.from('dc_live_rooms').insert({ host_id: user.id, title: liveTitle.trim(), description: liveDescription.trim() }).select('id').single()
    if (error || !data) { notify(error?.message || 'Impossible de créer le direct.'); return }
    const connected = await connectLiveRoom(data.id)
    if (!connected) {
      await supabase.from('dc_live_rooms').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', data.id).eq('host_id', user.id)
      await loadLiveRooms()
      return
    }
    setLiveTitle(''); setLiveDescription('')
    notify('LIVE audio lancé. Tu peux accueillir jusqu’à 4 autres personnes.')
  }

  async function loadLiveMessages(roomId: string) {
    if (!supabase) return
    const { data, error } = await supabase.from('dc_live_messages').select('id,user_id,body,created_at').eq('room_id', roomId).order('created_at', { ascending: true }).limit(100)
    if (error) notify(error.message); else setLiveMessages(data ?? [])
  }

  async function sendLiveMessage() {
    if (!supabase || !user || !activeLiveRoom || !liveDraft.trim()) return
    const { error } = await supabase.from('dc_live_messages').insert({ room_id: activeLiveRoom, user_id: user.id, body: liveDraft.trim() })
    if (error) notify(error.message); else { setLiveDraft(''); await loadLiveMessages(activeLiveRoom) }
  }

  async function endLiveRoom(roomId: string) {
    if (!supabase || !user) return
    const { error } = await supabase.from('dc_live_rooms').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', roomId).eq('host_id', user.id)
    if (error) { notify(error.message); return }
    await leaveLiveRoom(roomId)
    notify('Direct terminé.')
  }

  function toggleLiveMicrophone() {
    const next = !liveMuted
    localLiveStreamRef.current?.getAudioTracks().forEach(track => { track.enabled = !next })
    setLiveMuted(next)
  }

  function toggleLiveCamera() {
    const next = !liveCameraOn
    localLiveStreamRef.current?.getVideoTracks().forEach(track => { track.enabled = next })
    setLiveCameraOn(next)
  }

  useEffect(()=>{
    let alive=true
    async function loadRole(){if(!supabase||!user||!activeCommunity){setActiveCommunityRole('member');return}const community=communities.find(c=>c.id===activeCommunity);if(community?.owner_id===user.id){setActiveCommunityRole('owner');return}const {data}=await supabase.from('dc_community_roles').select('role').eq('community_id',activeCommunity).eq('user_id',user.id).maybeSingle();if(alive)setActiveCommunityRole(data?.role==='moderator'?'moderator':'member')}
    void loadRole();return()=>{alive=false}
  },[activeCommunity,user?.id,communities.map(c=>c.id+':'+c.owner_id).join(',')])

  useEffect(() => {
    if (!user) return
    if (activeNav === 'Messages') { void loadDirectory(); void loadConversations(); const timer=window.setInterval(()=>void loadConversations(),8000); return ()=>window.clearInterval(timer) }
    if (activeNav === 'Communautés') void loadCommunities()
    if (activeNav === 'En direct') void loadLiveRooms()
  }, [activeNav, user, showArchivedChats])

  useEffect(()=>{
    if(!supabase||!user||activeNav!=='Messages')return
    void pollPrivateCallSignals()
    const timer=window.setInterval(()=>void pollPrivateCallSignals(),1200)
    return ()=>window.clearInterval(timer)
  },[activeNav,user?.id,conversations.map(c=>c.id+':'+c.request_status).join(',')])

  useEffect(()=>{
    if(!supabase||!user||activeNav!=='Messages'||!activeConversation)return
    void loadDirectMessages(activeConversation)
    const timer=window.setInterval(()=>void loadDirectMessages(activeConversation),5000)
    return ()=>window.clearInterval(timer)
  },[activeConversation,activeNav,user?.id])

  useEffect(()=>{
    if(!supabase||!user)return
    const client=supabase
    const channel=client.channel('dc-user-notifications-'+user.id)
      .on('postgres_changes',{event:'*',schema:'public',table:'dc_notifications',filter:'user_id=eq.'+user.id},()=>{void loadNotifications()})
      .subscribe()
    return()=>{void client.removeChannel(channel)}
  },[user?.id])

  useEffect(()=>{
    if(!supabase||!user)return
    const client=supabase
    const channel=client.channel('dc-online-presence',{config:{presence:{key:user.id},private:true}})
    channel.on('presence',{event:'sync'},()=>setOnlineUserIds(Object.keys(channel.presenceState()))).subscribe(status=>{if(status==='SUBSCRIBED')void channel.track({user_id:user.id,online_at:new Date().toISOString()})})
    return ()=>{void client.removeChannel(channel)}
  },[user?.id])

  useEffect(()=>{if(new URLSearchParams(window.location.search).has('mini'))setActiveNav('Fonctions membres')},[])

  useEffect(()=>{if(activeNav==='Reels')void loadReelDrafts()},[activeNav,user?.id])

  useEffect(()=>{
    if(activeNav!=='Reels')return
    const videos=Array.from(document.querySelectorAll<HTMLVideoElement>('.reels-list video'))
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{const video=entry.target as HTMLVideoElement;if(entry.isIntersecting)void video.play().catch(()=>{});else video.pause()}),{threshold:0.65})
    videos.forEach(video=>observer.observe(video))
    return ()=>{observer.disconnect();videos.forEach(video=>video.pause())}
  },[activeNav,posts.length,reelMode,query])

  useEffect(() => {
    if (!activeConversation || activeNav !== 'Messages') return
    void loadDirectMessages(activeConversation)
    const timer = window.setInterval(() => { void loadDirectMessages(activeConversation) }, 4000)
    return () => window.clearInterval(timer)
  }, [activeConversation, activeNav])

  useEffect(() => () => {
    localLiveStreamRef.current?.getTracks().forEach(track => track.stop())
    peerConnections.current.forEach(pc => pc.close())
    if (liveChannel.current && supabase) void supabase.removeChannel(liveChannel.current)
  }, [])

  useEffect(() => {
    if(!activeLiveRoom)return
    void loadLiveSettings(activeLiveRoom)
  },[activeLiveRoom])

  useEffect(() => {
    if (!activeLiveRoom || activeNav !== 'En direct') return
    void loadLiveMessages(activeLiveRoom)
    const timer = window.setInterval(() => { void loadLiveMessages(activeLiveRoom) }, 3000)
    return () => window.clearInterval(timer)
  }, [activeLiveRoom, activeNav])

  const filteredSmartNotifications = smartNotifications.filter(item=>notificationFilter==='all'||!item.read_at)
  const visibleReels = posts.filter(p=>p.media_type==='video'&&p.mediaUrl&&(!query||`${p.profile?.display_name??''} ${p.caption}`.toLowerCase().includes(query.toLowerCase()))&&(reelMode!=='following'||following.includes(p.user_id)||p.user_id===user?.id)).sort((a,b)=>reelMode==='popular'?b.likes-a.likes:new Date(b.created_at).getTime()-new Date(a.created_at).getTime())
  const filteredPosts = posts.filter(post => `${post.profile?.display_name ?? ''} ${post.caption}`.toLowerCase().includes(query.toLowerCase()))
  const visiblePosts=(activeNav==='Enregistrés'?filteredPosts.filter(p=>p.saved):(activeNav==='Vidéos'||activeNav==='Reels')?filteredPosts.filter(p=>p.media_type==='video'):feedMode==='following'?filteredPosts.filter(p=>following.includes(p.user_id)||p.user_id===user?.id):filteredPosts).sort((a,b)=>feedMode==='popular'?b.likes-a.likes:new Date(b.created_at).getTime()-new Date(a.created_at).getTime())
  const orderedVisiblePosts=[...visiblePosts].sort((a,b)=>{
    const ap=pinnedPostIds.indexOf(a.id),bp=pinnedPostIds.indexOf(b.id)
    if(ap!==-1||bp!==-1)return (ap===-1?99:ap)-(bp===-1?99:bp)
    return 0
  })
  useEffect(()=>{
    if(!supabase||!user)return
    const rows=visiblePosts.filter(p=>p.user_id!==user.id).map(p=>({post_id:p.id,viewer_id:user.id}))
    if(rows.length)void supabase.from('dc_post_views').upsert(rows,{onConflict:'post_id,viewer_id',ignoreDuplicates:true})
  },[user?.id,visiblePosts.map(p=>p.id).join(',')])
  useEffect(()=>{if(isVerified)void loadCreatorTools();else{setPinnedPostIds([]);setCreatorStats({posts:0,likes:0,comments:0,views:0,followers:0})}},[user?.id,isVerified,posts.length])

  const storyGroups = Array.from(stories.reduce((map, story) => {
    const group = map.get(story.user_id) ?? { userId:story.user_id, profile:story.profile, items:[] as Story[] }
    group.items.push(story)
    map.set(story.user_id, group)
    return map
  }, new Map<string,StoryGroup>()).values())
  const activeStoryGroup = storyGroups.find(group => group.userId === activeStoryUser)
  const activeStory = activeStoryGroup?.items[activeStoryIndex] ?? null
  function moveStory(direction:number) {
    if (!activeStoryGroup || !activeStoryUser) return
    const groupIndex = storyGroups.findIndex(group => group.userId === activeStoryUser)
    const nextIndex = activeStoryIndex + direction
    if (nextIndex >= 0 && nextIndex < activeStoryGroup.items.length) { setActiveStoryIndex(nextIndex); return }
    const nextGroup = storyGroups[groupIndex + direction]
    if (!nextGroup) { setActiveStoryUser(null); return }
    setActiveStoryUser(nextGroup.userId)
    setActiveStoryIndex(direction > 0 ? 0 : nextGroup.items.length - 1)
  }

  const adminFilteredProfiles = adminProfiles.filter(m => `${m.display_name} ${m.username ?? ''}`.toLowerCase().includes(adminSearch.toLowerCase()))
  const adminFilteredPosts = adminPosts.filter(p => `${p.caption} ${p.user_id}`.toLowerCase().includes(adminSearch.toLowerCase()))
  const navItems = [
    { label: 'Accueil', icon: Home }, { label: 'Explorer', icon: Compass },
    { label: 'Messages', icon: MessageCircle }, { label: 'Studio créateur', icon: BarChart3 }, { label: 'Mon profil', icon: Users }, { label: 'Communautés', icon: Users },
    { label: 'Vidéos', icon: Play }, { label: 'Reels', icon: Video },
    { label: 'API Explorer', icon: Search }, { label: 'Code Playground', icon: Code2 }, { label: 'Bibliothèque de code', icon: Bookmark }, { label: 'Endpoint Monitor', icon: Activity }, { label: 'Hébergement', icon: Cloud }, { label: 'En direct', icon: Radio }, { label: 'Enregistrés', icon: Bookmark }, { label: 'Mon espace', icon: UserRound }, { label: 'Fonctions membres', icon: Sparkles }, { label: 'Espace communautaire', icon: Sparkles }, { label: 'Support', icon: MessageCircle },
  ]

  const navLabel=(label:string)=>({fr:label,en:({'Accueil':'Home','Explorer':'Explore','Messages':'Messages','Studio créateur':'Creator Studio','Mon profil':'My profile','Communautés':'Communities','Vidéos':'Videos','Reels':'Reels','En direct':'Live','Enregistrés':'Saved','Mon espace':'My space','Fonctions membres':'Member features','Espace communautaire':'Community hub','Support':'Support','API Explorer':'API Explorer','Code Playground':'Code Playground','Bibliothèque de code':'Code library','Endpoint Monitor':'Endpoint Monitor','Hébergement':'Hosting','Administration':'Administration','Paramètres':'Settings'} as Record<string,string>)[label]||label,ar:({'Accueil':'الرئيسية','Explorer':'استكشف','Messages':'الرسائل','Studio créateur':'استوديو المبدعين','Mon profil':'ملفي الشخصي','Communautés':'المجتمعات','Vidéos':'الفيديوهات','Reels':'مقاطع قصيرة','En direct':'مباشر','Enregistrés':'المحفوظات','Mon espace':'مساحتي','Fonctions membres':'ميزات الأعضاء','Espace communautaire':'مساحة المجتمع','Support':'الدعم','API Explorer':'مستكشف API','Code Playground':'ساحة تجربة الكود','Bibliothèque de code':'مكتبة الأكواد','Endpoint Monitor':'مراقبة نقاط النهاية','Hébergement':'الاستضافة','Administration':'الإدارة','Paramètres':'الإعدادات'} as Record<string,string>)[label]||label})[language]

  const featureNavKeys:Record<string,string>={'Reels':'reels','En direct':'live_audio','Communautés':'community_spaces'}
  const visibleNavItems=navItems.filter(item=>{const key=featureNavKeys[item.label];return !key||featureFlags[key]!==false})

  if (!user && !showAuth) return <PublicLanding language={language} onLanguageChange={setLanguage} onSignup={()=>{setAuthMode('signup');setShowAuth(true)}} onLogin={()=>{setAuthMode('login');setShowAuth(true)}} />

  if (!user) return <div className="app-shell" dir={isRtl?'rtl':'ltr'} lang={language}><header className="topbar"><a className="brand" href="#" onClick={e=>{e.preventDefault();setShowAuth(false)}}><span className="brand-mark"><span/><span/><span/></span><span>DEV<span className="brand-light">CONNECT</span></span></a><label className="landing-language" style={{marginLeft:"auto"}}><span>文</span><select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value as "fr"|"en"|"ar")}><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></label></header><main style={{maxWidth:460,margin:'8vh auto',padding:24}}><section className="composer-card" style={{padding:28}}><button style={{...linkStyle,marginBottom:18}} onClick={()=>setShowAuth(false)}>← Retour à la présentation</button><div className="eyebrow"><Sparkles size={14}/> VOTRE ESPACE CRÉATIF</div><h1>{authMode === 'login' ? 'Content de vous revoir.' : 'Rejoignez DEV CONNECT.'}</h1><p style={{color:'#92847b',fontSize:13}}>Connectez-vous pour publier, suivre des créateurs et échanger.</p>{authMode === 'signup' && <input aria-label="Nom affiché" placeholder="Nom affiché" value={displayName} onChange={e=>setDisplayName(e.target.value)} style={fieldStyle}/>}<input aria-label="E-mail" type="email" placeholder="Adresse e-mail" value={email} onChange={e=>setEmail(e.target.value)} style={fieldStyle}/><input aria-label="Mot de passe" type="password" placeholder="Mot de passe" value={password} onChange={e=>setPassword(e.target.value)} style={fieldStyle}/><button className="publish-button" style={{width:'100%',justifyContent:'center',marginTop:12}} disabled={authBusy} onClick={submitAuth}>{authBusy ? 'Patientez…' : authMode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button><p style={{fontSize:12,textAlign:'center',marginTop:18}}>{authMode === 'login' ? 'Pas encore de compte ?' : 'Déjà inscrit ?'} <button style={linkStyle} onClick={()=>setAuthMode(authMode === 'login' ? 'signup' : 'login')}>{authMode === 'login' ? 'Créer un compte' : 'Se connecter'}</button></p></section>{notice && <div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}</main></div>

  if (maintenanceState.enabled && !canAccessAdmin) return <div className="app-shell" style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24}}><section className="composer-card" style={{width:'min(100%,680px)',padding:32,textAlign:'left'}}><div className="eyebrow"><ShieldCheck size={14}/> MAINTENANCE DEV CONNECT</div><h1 style={{fontSize:30,margin:'12px 0'}}>Nous revenons bientôt.</h1><p style={{fontSize:14,lineHeight:1.8,whiteSpace:'pre-wrap'}}>{maintenanceState.message}</p><div style={{margin:'24px 0 8px',display:'flex',justifyContent:'space-between',gap:12,fontSize:13,fontWeight:700}}><span>{maintenanceState.status}</span><span>{maintenanceState.progress}%</span></div><div role="progressbar" aria-valuenow={maintenanceState.progress} aria-valuemin={0} aria-valuemax={100} style={{height:16,background:'rgba(120,120,120,.18)',border:'1px solid rgba(120,120,120,.12)',borderRadius:99,overflow:'hidden'}}><div style={{height:'100%',width:maintenanceState.progress+'%',background:'linear-gradient(90deg,#f0782e,#ffb45c)',borderRadius:99,transition:'width .7s ease',boxShadow:'0 0 10px rgba(240,120,46,.25)'}}/></div>{maintenanceState.eta&&<p style={{fontSize:12,opacity:.7,marginTop:10}}>Estimation : {maintenanceState.eta}</p>}{maintenanceState.improvements.length>0&&<div style={{marginTop:26,textAlign:'left'}}><h2 style={{fontSize:16}}>État des services et améliorations</h2>{maintenanceState.improvements.map((item,i)=><div key={i} style={{display:'flex',justifyContent:'space-between',gap:12,padding:'10px 0',borderBottom:'1px solid var(--line,#eee)',fontSize:13}}><span>{item.title}</span><strong style={{fontSize:11,color:/opérationnel|terminé/i.test(item.status)?'#16834a':/hors service|perturbations/i.test(item.status)?'#d14343':'#e87935',background:/opérationnel|terminé/i.test(item.status)?'rgba(22,131,74,.10)':/hors service|perturbations/i.test(item.status)?'rgba(209,67,67,.10)':'rgba(232,121,53,.10)',padding:'5px 8px',borderRadius:99,whiteSpace:'nowrap'}}>{item.status}</strong></div>)}</div>}<button className="follow-button" style={{marginTop:24,width:'auto',padding:'10px 14px'}} onClick={async()=>{await supabase?.auth.signOut()}}>Se déconnecter</button></section></div>

  return (
    <div className="app-shell" dir={isRtl?'rtl':'ltr'} lang={language}>
      <header className="topbar">
        <button className="mobile-menu icon-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Ouvrir le menu"><Menu size={21} /></button>
        <a className="brand" href="#" onClick={() => setActiveNav('Accueil')}><span className="brand-mark"><span/><span/><span/></span><span>DEV<span className="brand-light">CONNECT</span></span></a>
        <div className="top-search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={language==="fr"?"Rechercher une publication...":language==="en"?"Search posts...":"ابحث عن المنشورات..."}/><kbd>⌘ K</kbd></div>
        <div className="top-actions"><label className="landing-language" aria-label="Language"><span>文</span><select value={language} onChange={e=>setLanguage(e.target.value as "fr"|"en"|"ar")}><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></label><button className="icon-button theme-toggle" aria-label={darkMode?"Activer le mode clair":"Activer le mode sombre"} title={darkMode?"Mode clair":"Mode sombre"} onClick={()=>setDarkMode(v=>!v)}>{darkMode?<Sun size={19}/>:<Moon size={19}/>}</button><button className="icon-button notification-button" aria-label="Notifications" onClick={()=>{setShowNotifications(v=>!v);if(!showNotifications)void loadNotifications()}}><Bell size={20}/>{((announcementItems.length-readAnnouncementIds.length)+smartNotifications.filter(n=>!n.read_at).length)>0&&<i className="notification-count">{Math.min((announcementItems.length-readAnnouncementIds.length)+smartNotifications.filter(n=>!n.read_at).length,99)}</i>}</button><button className="top-create" onClick={()=>{setActiveNav('Accueil');window.setTimeout(()=>document.getElementById('composer')?.focus(),50)}}><Plus size={17}/> {language==="fr"?"Créer":language==="en"?"Create":"إنشاء"}</button><button className="icon-button" aria-label="Déconnexion" onClick={async()=>{await supabase?.auth.signOut();notify('Déconnexion effectuée.')}}><LogOut size={18}/></button></div>
      </header>
      {showNotifications&&<section className="right-card" style={{position:'absolute',zIndex:30,top:70,right:24,width:'min(360px,calc(100vw - 32px))',padding:18,boxShadow:'0 12px 40px #0002'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10}}><div><strong>Notifications</strong><small style={{display:'block',color:'#92847b',marginTop:4}}>Mises à jour de ton compte</small></div><div style={{display:'flex',alignItems:'center',gap:8}}><select aria-label="Filtrer les notifications" value={notificationFilter} onChange={e=>setNotificationFilter(e.target.value as 'all'|'unread')} style={{padding:7,border:'1px solid #eee',borderRadius:8,fontSize:11}}><option value="all">Toutes</option><option value="unread">Non lues</option></select><button className="follow-button" onClick={()=>void markAllNotificationsRead()}>Tout lire</button><button className="icon-button" onClick={()=>setShowNotifications(false)} aria-label="Fermer"><X size={18}/></button></div></div>
        {notificationsBusy?<p>Chargement…</p>:<><div className="announcement-list">{filteredSmartNotifications.map(item=><article key={item.id} className={item.read_at?'announcement-item':'announcement-item unread'} onClick={()=>void markSmartNotificationRead(item.id)}><p>{item.body}</p><small>{new Date(item.created_at).toLocaleString('fr-FR')}</small></article>)}{announcementItems.filter(item=>notificationFilter==='all'||!readAnnouncementIds.includes(item.id)).map(item=><article key={item.id} className={readAnnouncementIds.includes(item.id)?'announcement-item':'announcement-item unread'} onClick={()=>void markAnnouncementRead(item.id)}><div className="announcement-item-heading"><strong>{item.title}</strong>{!readAnnouncementIds.includes(item.id)&&<span>Nouveau</span>}</div><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString('fr-FR')}</small></article>)}</div>{activityItems.map(item=><div key={item.id} style={{padding:'10px 0',borderBottom:'1px solid #f0e8e1'}}><p style={{fontSize:13,margin:0}}>{item.text}</p><small style={{color:'#92847b'}}>{new Date(item.created_at).toLocaleString('fr-FR')}</small></div>)}{announcementItems.length===0&&activityItems.length===0&&smartNotifications.length===0&&<p style={{fontSize:13,color:'#92847b'}}>Aucune notification pour le moment.</p>}</>}
      </section>}
      <div className="layout">
        <aside className={`sidebar ${mobileMenu?'sidebar-open':''}`}>
          {isVerified&&bannerUrl&&/^https?:\/\//i.test(bannerUrl)&&<div aria-label="Bannière du profil" style={{height:76,borderRadius:13,marginBottom:10,backgroundImage:'url('+bannerUrl+')',backgroundSize:'cover',backgroundPosition:'center'}}/>}
          <div className="profile-mini" role="button" tabIndex={0} onClick={()=>{setViewedProfileId(user.id);setActiveNav("Mon profil")}} onKeyDown={e=>{if(e.key==="Enter"){setViewedProfileId(user.id);setActiveNav("Mon profil")}}}><Avatar initials={(profile?.display_name || user.email || 'DC').slice(0,2).toUpperCase()} tone="violet"/><div><strong style={{color:isVerified?accentColor:undefined}}>{profile?.display_name || user.email} {verifiedUserIds.includes(user.id)&&<span className="verified-badge" title="Profil vérifié">✓</span>}</strong><span>@{profile?.username || 'membre'}</span></div></div>
          {isVerified&&profileLink&&/^https?:\/\//i.test(profileLink)&&<a href={profileLink} target="_blank" rel="noreferrer" style={{fontSize:11,color:accentColor,padding:'8px 7px',display:'block',textDecoration:'none'}}>↗ Mon lien public</a>}
          <div className="side-label">MENU PRINCIPAL</div>
          <nav className="main-nav">{visibleNavItems.map(({label,icon:Icon})=><button key={label} className={activeNav===label?'nav-item active':'nav-item'} onClick={()=>{setActiveNav(label);setMobileMenu(false);if(label==='Explorer') { void refreshFeed(); }}}><Icon size={19}/><span>{navLabel(label)}</span></button>)}{canAccessAdmin && <button className={activeNav==="Administration"?"nav-item active":"nav-item"} onClick={()=>{setActiveNav("Administration");setMobileMenu(false)}}><ShieldCheck size={19}/><span>{navLabel("Administration")}</span></button>}</nav>
          <div className="side-label topics-label">VOS SUJETS</div><div className="topic-list"><button onClick={()=>setQuery('design')}><i className="topic-dot dot-orange"/> Design</button><button onClick={()=>setQuery('développement')}><i className="topic-dot dot-blue"/> Développement</button><button onClick={()=>setQuery('entrepreneuriat')}><i className="topic-dot dot-purple"/> Entrepreneuriat</button><button onClick={()=>setQuery('inspiration')}><i className="topic-dot dot-green"/> Inspiration</button></div>
          <div className="sidebar-bottom"><button className="nav-item" onClick={()=>{setActiveNav('Paramètres');setMobileMenu(false)}}><Settings2 size={19}/><span>{navLabel("Paramètres")}</span></button><div className="sidebar-promo"><Sparkles size={18}/><strong>Les idées grandissent ensemble.</strong><p>Un espace pour partager, apprendre et créer.</p><span>DEV CONNECT · 2026</span></div></div>
        </aside>
        <main className="feed-column">
          {activeNav === 'API Explorer' && <section className="dev-workbench"><ApiExplorer /></section>}
          {activeNav === 'Code Playground' && <section className="dev-workbench"><CodePlayground /></section>}
          {activeNav === 'Bibliothèque de code' && <section className="dev-workbench"><SnippetLibrary /></section>}
          {activeNav === 'Endpoint Monitor' && <section className="dev-workbench"><EndpointMonitor /></section>}
          {activeNav === 'Hébergement' && <section className="dev-workbench"><HostingGuide /></section>}
          {activeNav === "Administration" && canAccessAdmin && <AdminControlCenter userId={user.id} permissions={adminPermissions} superAdmin={isAdmin} onNotice={notify} />}
          {activeNav === "Administration" && isAdmin && <section style={{display:"grid",gap:18,marginBottom:24}}>
            <div className="welcome-row"><div><div className="eyebrow"><ShieldCheck size={14}/> ESPACE SÉCURISÉ</div><h1>Administration <span>DEV CONNECT.</span></h1><p>Gestion, statistiques et modération de la plateforme.</p></div><button className="filter-button" onClick={()=>{setActiveNav("Accueil");window.setTimeout(()=>setActiveNav("Administration"),80)}}>Actualiser</button></div>
            <section className="right-card broadcast-card" style={{padding:20}}><div className="section-heading"><div><strong>Message à tous les membres</strong><span>Envoie une annonce qui apparaîtra dans leur cloche de notifications.</span></div><Bell size={20}/></div><input value={announcementTitle} onChange={e=>setAnnouncementTitle(e.target.value)} placeholder="Titre de la notification" maxLength={120} style={fieldStyle}/><textarea value={announcementMessage} onChange={e=>setAnnouncementMessage(e.target.value)} placeholder="Écris ton message pour toute la communauté…" maxLength={2000} rows={4} style={{...fieldStyle,resize:'vertical'}}/><button className="publish-button" onClick={sendAnnouncement} disabled={announcementBusy||announcementTitle.trim().length<3||!announcementMessage.trim()}>{announcementBusy?'Envoi…':'Envoyer à tout le monde'}</button></section>
            <input value={adminSearch} onChange={e=>setAdminSearch(e.target.value)} placeholder="Rechercher un membre, une publication ou un identifiant…" style={fieldStyle}/>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:12}}>{[{label:"MEMBRES",value:adminProfiles.length,sub:"Profils chargés"},{label:"PUBLICATIONS",value:adminPosts.length,sub:"Publications chargées"},{label:"MESSAGES",value:adminStats.messages,sub:"Messages privés enregistrés"},{label:"COMMUNAUTÉS",value:adminStats.communities,sub:"Groupes créés"},{label:"SALONS LIVE",value:adminStats.liveRooms,sub:"Salons au total"}].map(item=><div className="right-card" style={{padding:16}} key={item.label}><span className="side-label">{item.label}</span><h2 style={{fontSize:27,margin:"8px 0"}}>{item.value}</h2><span style={{fontSize:11,color:"#92847b"}}>{item.sub}</span></div>)}</div>
            <section className="right-card" style={{padding:20}}><div className="section-heading"><div><strong>Membres</strong><span>{adminFilteredProfiles.length} résultat(s) sur les profils chargés</span></div></div>{adminLoading ? <p>Chargement…</p> : adminFilteredProfiles.length===0 ? <p style={{fontSize:13}}>Aucun membre correspondant.</p> : adminFilteredProfiles.map(member=><div key={member.id} style={{display:"flex",alignItems:"center",gap:10,padding:"12px 0",borderBottom:"1px solid #f0e8e1"}}><Avatar initials={(member.display_name||"DC").slice(0,2).toUpperCase()} tone="mint" small/><div style={{minWidth:0,flex:1}}><strong style={{fontSize:13}}>{member.display_name||"Membre"}</strong><div style={{fontSize:11,color:"#92847b"}}>{member.username?"@"+member.username:"Sans identifiant"} · Inscrit le {new Date(member.created_at).toLocaleDateString("fr-FR")}</div></div><span style={{fontSize:10,color:"#92847b"}}>{verifiedUserIds.includes(member.id)?'Vérifié':'Membre'}</span><button className="follow-button" style={{width:'auto',padding:'6px 10px'}} onClick={()=>void toggleVerifiedMember(member.id)}>{verifiedUserIds.includes(member.id)?'Retirer':'Attribuer le badge'}</button></div>)}</section>
            <section className="right-card" style={{padding:20}}><div className="section-heading"><div><strong>Demandes de vérification</strong><span>Examen des demandes de badge orange</span></div></div>
              {adminVerificationRequests.length===0?<p style={{fontSize:13}}>Aucune demande.</p>:adminVerificationRequests.map(request=><div key={request.id} style={{padding:'12px 0',borderBottom:'1px solid #eee'}}>
                <strong style={{fontSize:13}}>{adminProfiles.find(m=>m.id===request.user_id)?.display_name||'Membre'} · {request.status==='pending'?'En attente':request.status==='approved'?'Acceptée':'Refusée'}</strong>
                <p style={{fontSize:12,margin:'6px 0'}}>{request.reason}</p><small style={{color:'#92847b'}}>{new Date(request.submitted_at).toLocaleString('fr-FR')}</small>
                {request.status==='pending'&&<div style={{display:'flex',gap:8,marginTop:8}}><button className="publish-button" onClick={()=>void reviewVerificationRequest(request.id,request.user_id,'approved')}>Accepter + badge</button><button className="follow-button" onClick={()=>void reviewVerificationRequest(request.id,request.user_id,'rejected')}>Refuser</button></div>}
              </div>)}
            </section>
            <section className="right-card" style={{padding:20}}><div className="section-heading"><div><strong>Modération des publications</strong><span>Suppression des publications et de leurs médias associés</span></div></div>{adminLoading ? <p>Chargement…</p> : adminFilteredPosts.length===0 ? <p style={{fontSize:13}}>Aucune publication correspondante.</p> : adminFilteredPosts.map(post=><div key={post.id} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 0",borderBottom:"1px solid #f0e8e1"}}><div style={{minWidth:0,flex:1}}><strong style={{fontSize:12}}>{post.caption||"Publication avec média"}</strong><div style={{fontSize:11,color:"#92847b"}}>Auteur : {post.user_id.slice(0,8)} · {new Date(post.created_at).toLocaleString("fr-FR")}</div></div><button className="follow-button" onClick={()=>removeAdminPost(post)} style={{width:"auto",padding:"0 12px",color:"#b33"}}>Supprimer</button></div>)}</section>
            <section className="right-card" style={{padding:20}}><div className="section-heading"><div><strong>Signalements de comptes</strong><span>Alertes envoyées par les membres</span></div></div>{adminReports.length===0?<p style={{fontSize:13}}>Aucun signalement.</p>:adminReports.map(r=><div key={r.id} style={{padding:'12px 0',borderBottom:'1px solid #eee'}}><div style={{display:'flex',gap:10,alignItems:'center'}}><div style={{flex:1,minWidth:0}}><strong style={{fontSize:13}}>{r.reason} · {r.status}</strong><div style={{fontSize:11,color:'#92847b'}}>Compte : {r.reported_user_id.slice(0,8)} · Par : {r.reporter_id.slice(0,8)} · {new Date(r.created_at).toLocaleString('fr-FR')}</div></div><select value={r.status} onChange={e=>updateReportStatus(r.id,e.target.value)} style={{...fieldStyle,width:135,margin:0}}><option value="open">Ouvert</option><option value="reviewing">En examen</option><option value="resolved">Traité</option><option value="dismissed">Classé</option></select></div>{r.details&&<p style={{fontSize:12,margin:'6px 0'}}>{r.details}</p>}</div>)}</section>
            <section className="right-card" style={{padding:20}}><div className="section-heading"><div><strong>Tickets du support</strong><span>Demandes d'aide et signalements de bugs</span></div></div>{adminTickets.length===0?<p style={{fontSize:13}}>Aucune demande.</p>:adminTickets.map(t=><div key={t.id} style={{padding:'12px 0',borderBottom:'1px solid #eee'}}><div style={{display:'flex',gap:10,alignItems:'center'}}><div style={{flex:1,minWidth:0}}><strong style={{fontSize:13}}>{t.subject}</strong><div style={{fontSize:11,color:'#92847b'}}>{t.category} · membre {t.user_id.slice(0,8)} · {new Date(t.created_at).toLocaleString('fr-FR')}</div></div><select value={t.status} onChange={e=>updateTicketStatus(t.id,e.target.value)} style={{...fieldStyle,width:145,margin:0}}><option value="open">Ouvert</option><option value="in_progress">En cours</option><option value="resolved">Résolu</option><option value="closed">Fermé</option></select></div><p style={{fontSize:12,margin:'6px 0'}}>{t.message}</p>{t.admin_reply&&<p style={{fontSize:12,color:'#666'}}>Réponse : {t.admin_reply}</p>}</div>)}</section>
            <section className="right-card" style={{padding:20}}><div className="section-heading"><div><strong>Historique des actions administrateur</strong><span>Dernières modifications de modération et de support</span></div></div>{adminAuditRows.length===0?<p style={{fontSize:12,color:'#92847b'}}>Aucune action enregistrée pour le moment.</p>:adminAuditRows.map(row=><div key={row.id} style={{padding:'9px 0',borderBottom:'1px solid #eee'}}><strong style={{fontSize:12}}>{row.action}</strong><div style={{fontSize:10,color:'#92847b'}}>{row.target_type} · {row.target_id?.slice(0,8)||'—'} · {new Date(row.created_at).toLocaleString('fr-FR')}</div></div>)}</section>
            <section className="right-card" style={{padding:20}}><div className="section-heading"><div><strong>Modération des directs</strong><span>Arrêter un salon si nécessaire</span></div></div>{adminLiveRooms.length===0?<p style={{fontSize:13}}>Aucun direct en cours.</p>:adminLiveRooms.map(room=><div key={room.id} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:"1px solid #f0e8e1"}}><div style={{flex:1,minWidth:0}}><strong style={{fontSize:13}}>{room.title}</strong><div style={{fontSize:11,color:"#92847b"}}>Hôte : {room.host_id.slice(0,8)} · {new Date(room.created_at).toLocaleString("fr-FR")}</div></div><button className="follow-button" onClick={()=>endAdminLive(room.id)} style={{width:"auto",padding:"0 12px",color:"#b33"}}>Terminer</button></div>)}</section>
            <p style={{fontSize:11,color:"#92847b"}}>Les actions sont protégées par les règles d’accès Supabase. Les adresses e-mail, mots de passe et contenus privés des messages ne sont pas exposés dans ce panneau.</p>
          </section>}

          {(activeNav === 'Accueil' || activeNav === 'Explorer' || activeNav === 'Enregistrés' || activeNav === 'Vidéos') && <><div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> VOTRE ESPACE CRÉATIF</div><h1>{activeNav === 'Enregistrés' ? <>Mes <span>favoris.</span></> : activeNav === 'Vidéos' ? <>Les <span>vidéos.</span></> : <>Le fil des <span>idées.</span></>}</h1><p>{activeNav === 'Enregistrés' ? 'Les publications que tu as sauvegardées.' : activeNav === 'Vidéos' ? 'Les vidéos publiées par les membres.' : 'Les publications enregistrées dans DEV CONNECT.'}</p></div><button className="filter-button" onClick={()=>setFeedMode(m=>m==='recent'?'following':m==='following'?'popular':'recent')}><Globe2 size={16}/> {feedMode==='recent'?'Pour vous':feedMode==='following'?'Abonnements':'Populaires'} <span>⌄</span></button></div>
          <section className="stories-card">
            <div className="section-heading"><div><strong>Stories</strong><span>Photos visibles pendant 24 heures</span></div><button onClick={()=>{if(storyInput.current)storyInput.current.click()}}><Plus size={14} style={{verticalAlign:'middle'}}/> Ajouter</button></div>
            <div className="stories-row">
              <button className="story" onClick={()=>{if(storyInput.current)storyInput.current.click()}}>
                <span className="story-ring add"><div><Plus size={20}/></div></span><span>Ta story</span>
              </button>
              {storyGroups.map(group=><button className="story" key={group.userId} onClick={()=>{setActiveStoryUser(group.userId);setActiveStoryIndex(0)}}>
                <span className={'story-ring '+(group.userId===user?.id?'green':'blue')}><div>{(group.profile?.display_name||'DC').slice(0,2).toUpperCase()}</div></span>
                <span>{group.userId===user?.id?'Vous':(group.profile?.display_name||'Membre').split(' ')[0]}</span>
              </button>)}
              {storyGroups.length===0&&<span className="story-empty">Aucune story pour le moment.</span>}
            </div>
            <input ref={storyInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={()=>{if(storyInput.current?.files?.length){setStoryCaption('');void publishStory()}}}/>
          </section>
          <section className="composer-card">
            <div className="composer-top"><Avatar initials={(profile?.display_name || 'DC').slice(0,2).toUpperCase()} tone="violet"/><textarea id="composer" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Une idée à partager avec la communauté ?" rows={2}/></div>
            {selectedFile && <p style={{fontSize:11,paddingLeft:54}}>Fichier : {selectedFile.name} <button style={linkStyle} onClick={()=>{setSelectedFile(null);if(fileInput.current)fileInput.current.value=''}}>Retirer</button></p>}
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" hidden onChange={e=>setSelectedFile(e.target.files?.[0] ?? null)}/>
            <div className="composer-bottom"><div className="composer-tools"><button onClick={()=>{if(fileInput.current){fileInput.current.accept='image/*';fileInput.current.click()}}}><ImagePlus size={17}/> Photo</button><button onClick={()=>{if(fileInput.current){fileInput.current.accept='video/mp4,video/webm,video/quicktime';fileInput.current.click()}}}><Video size={17}/> Vidéo</button><button onClick={()=>setDraft(v=>v+' #') }><Hash size={17}/> Sujet</button></div><button className="publish-button" onClick={publishPost} disabled={!draft.trim()&&!selectedFile}><Send size={15}/> Publier</button></div>
          </section>
          <div className="feed-tabs"><button className="selected" onClick={()=>setFeedMode(m=>m==='recent'?'popular':'recent')}>{feedMode==='popular'?'Les plus aimées':'Publications récentes'} <i/></button></div>
          <div className="posts-list">{orderedVisiblePosts.length===0?<div className="empty-state">{activeNav === 'Enregistrés' ? 'Aucun favori pour le moment.' : 'Aucune publication pour le moment. Soyez le premier à partager une idée.'}</div>:orderedVisiblePosts.map(post=><article className="post-card" key={post.id}>
            <div className="post-head"><Avatar initials={(post.profile?.display_name || 'DC').slice(0,2).toUpperCase()} tone="blue"/><div className="post-author" role="button" tabIndex={0} onClick={()=>{setViewedProfileId(post.user_id);setActiveNav("Mon profil")}}><strong>{post.profile?.display_name || 'Membre DEV CONNECT'} {verifiedUserIds.includes(post.user_id)&&<span className="verified-badge" title="Profil vérifié">✓</span>}</strong><span>{post.profile?.username ? '@'+post.profile.username+' · ' : ''}{new Date(post.created_at).toLocaleString('fr-FR')}</span></div><button className="icon-button subtle more-button" onClick={()=>setOpenPostMenu(openPostMenu===post.id?null:post.id)}><MoreHorizontal size={20}/></button></div>
            {openPostMenu===post.id&&<div style={{display:'flex',gap:8,padding:'8px 18px',flexWrap:'wrap'}}><button className="follow-button" onClick={()=>sharePost(post)}>Partager le lien</button>{isVerified&&post.user_id===user.id&&<button className="follow-button" onClick={()=>void togglePinnedPost(post)}>{pinnedPostIds.includes(post.id)?'Désépingler':'Épingler sur mon profil'}</button>}{<button className="follow-button" onClick={()=>void toggleRepost(post)}>Reposter</button>}{post.user_id!==user.id&&<button className="follow-button" style={{color:'#a65b20'}} onClick={()=>{setReportTarget({id:post.user_id,name:post.profile?.display_name||'ce membre'});setOpenPostMenu(null)}}>Signaler ce compte</button>}{(post.user_id===user.id||isAdmin)&&<button className="follow-button" style={{color:'#b33'}} onClick={()=>deleteOwnPost(post)}>Supprimer</button>}</div>}
            {pinnedPostIds.includes(post.id)&&<span className="pinned-label">Publication épinglée</span>}{post.caption && <p className="post-copy">{post.caption}</p>}
            {post.mediaUrl && (post.media_type==='video'?<video className="post-image" src={post.mediaUrl} controls playsInline/>:<img className="post-image" src={post.mediaUrl} alt="Média publié"/> )}
            <div className="post-actions"><button className={post.liked?'liked':''} onClick={()=>toggleLike(post)}><Heart size={18} fill={post.liked?'currentColor':'none'}/> {post.likes}</button><button onClick={()=>commentsFor===post.id?setCommentsFor(null):loadComments(post.id)}><MessageCircle size={18}/> {post.comments}</button><button onClick={()=>sharePost(post)}><Send size={17}/> Partager</button><button aria-label={post.saved?'Retirer des favoris':'Ajouter aux favoris'} className={post.saved?'save-action saved':'save-action'} onClick={()=>toggleSaved(post)}><Bookmark size={18} fill={post.saved?'currentColor':'none'}/></button></div>
            {commentsFor===post.id && <div style={{padding:'0 18px 16px'}}>{(comments[post.id]??[]).map(c=><p key={c.id} style={{fontSize:12,margin:'8px 0'}}>{c.body}</p>)}<div style={{display:'flex',gap:8}}><input value={commentDrafts[post.id]??''} onChange={e=>setCommentDrafts(v=>({...v,[post.id]:e.target.value}))} placeholder="Écrire un commentaire…" style={{...fieldStyle,margin:0,flex:1}}/><button className="publish-button" onClick={()=>addComment(post.id)}>Envoyer</button></div></div>}
          </article>)}</div>
          <div className="feed-end"><Sparkles size={16}/> Fin des publications chargées.</div></>}
          {activeNav === 'Reels' && <section className="reels-page"><div className="welcome-row"><div><div className="eyebrow"><Video size={14}/> VIDÉOS COURTES</div><h1>Reels <span>DEV CONNECT.</span></h1><p>Découvre les vidéos de la communauté.</p></div><select className="filter-button" value={reelMode} onChange={e=>setReelMode(e.target.value as 'for-you'|'following'|'popular')}><option value="for-you">Pour toi</option><option value="following">Abonnements</option><option value="popular">Populaires</option></select></div><div className="dc-reel-topics">{['design','créativité','musique','développement','photographie'].map(tag=><button key={tag} onClick={()=>setQuery(tag)}>#{tag}</button>)}</div><section className="dc-reel-drafts"><div><strong>Préparer un Reel</strong><p>Enregistre une légende ici, puis reprends-la lorsque tu ajoutes ta vidéo.</p></div><textarea value={reelDraftCaption} onChange={e=>setReelDraftCaption(e.target.value)} maxLength={2200} placeholder="Écris la légende de ton prochain Reel…"/><button className="publish-button" disabled={reelDraftBusy||!reelDraftCaption.trim()} onClick={()=>void saveReelDraft()}>{reelDraftBusy?'Enregistrement…':'Enregistrer le brouillon'}</button>{reelDrafts.length>0&&<div className="dc-reel-draft-list"><strong>Mes brouillons ({reelDrafts.length})</strong>{reelDrafts.map(item=><div key={item.id}><span>{item.caption||'Sans légende'}<small>Modifié le {new Date(item.updated_at).toLocaleDateString('fr-FR')}</small></span><button className="follow-button" onClick={()=>useReelDraft(item.caption)}>Reprendre</button><button className="follow-button" onClick={()=>void deleteReelDraft(item.id)}>Supprimer</button></div>)}</div>}</section><div className="reels-list">{visibleReels.map(post=><article className="reel-card" key={post.id}><video src={post.mediaUrl} controls playsInline loop muted autoPlay preload="metadata"/><div className="reel-caption"><strong>{post.profile?.display_name||'Membre'} {verifiedUserIds.includes(post.user_id)&&<span className="verified-badge">✓</span>}</strong><p>{post.caption}</p><div className="post-actions"><button className={post.liked?'liked':''} onClick={()=>toggleLike(post)}><Heart size={18}/> {post.likes}</button><button onClick={()=>{setActiveNav('Vidéos');setCommentsFor(post.id);void loadComments(post.id)}}><MessageCircle size={18}/> {post.comments}</button><button onClick={()=>sharePost(post)}><Send size={17}/> Partager</button></div></div></article>)}{visibleReels.length===0&&<div className="empty-state">Aucune vidéo courte pour le moment. Publie une vidéo dans le fil pour la retrouver ici.</div>}</div></section>}
          {activeNav === 'Messages' && <section className="right-card messages-page">
  <header className="messages-page-header">
    <div>
      <div className="eyebrow">ESPACE PRIVÉ</div>
      <h1>Messagerie <span>directe</span></h1>
      <p>Échange en privé. Les nouvelles conversations commencent par une demande à accepter.</p>
    </div>
  </header>

  <div className="messages-workspace">
    <aside className="messages-sidebar">
      <section className="messages-side-section">
        <div className="messages-section-heading"><strong>Membres</strong><span>{peopleDirectory.length}</span></div>
        <div className="messages-member-list">
          {peopleDirectory.map(p=><div className="message-member-row" key={p.id}>
            <div className="message-avatar">{(p.display_name||p.username||'M').slice(0,1).toUpperCase()}</div>
            <div className="message-member-meta"><strong>{p.display_name||'Membre'}</strong><small className={onlineUserIds.includes(p.id)?'is-online':''}>{onlineUserIds.includes(p.id)?'En ligne':'Hors ligne'} · @{p.username||'membre'}</small></div>
            <button className="message-write-button" onClick={()=>startConversation(p)}>Écrire</button>
          </div>)}
          {peopleDirectory.length===0&&<p className="messages-empty-note">Aucun membre à afficher.</p>}
        </div>
      </section>

      <section className="messages-side-section">
        <div className="messages-section-heading"><strong>Demandes reçues</strong><span>{conversations.filter(c=>c.request_status==='pending'&&c.requested_by!==user.id).length}</span></div>
        <div className="messages-list-stack">
          {conversations.filter(c=>c.request_status==='pending'&&c.requested_by!==user.id).map(c=><button key={c.id} className={`message-list-item ${activeConversation===c.id?'selected':''}`} onClick={()=>{setActiveConversation(c.id);void loadDirectMessages(c.id)}}>
            <span className="message-list-avatar">{(c.other?.display_name||'M').slice(0,1).toUpperCase()}</span><span className="message-list-copy"><strong>{c.other?.display_name||'Membre'}</strong><small>Demande à accepter</small></span><span className="message-list-chevron">›</span>
          </button>)}
          {conversations.filter(c=>c.request_status==='pending'&&c.requested_by!==user.id).length===0&&<p className="messages-empty-note">Aucune demande en attente.</p>}
        </div>
      </section>

      <section className="messages-side-section">
        <div className="messages-section-heading"><strong>{showArchivedChats?'Archives':'Conversations'}</strong><button className="messages-text-action" onClick={()=>{const next=!showArchivedChats;setShowArchivedChats(next);void loadConversations(next)}}>{showArchivedChats?'Actives':'Archives'}</button></div>
        <div className="messages-list-stack">
          {conversations.filter(c=>c.request_status!=='pending'||c.requested_by===user.id).map(c=><button key={c.id} className={`message-list-item ${activeConversation===c.id?'selected':''}`} onClick={()=>{setActiveConversation(c.id);void loadDirectMessages(c.id)}}>
            <span className="message-list-avatar">{(c.other?.display_name||'M').slice(0,1).toUpperCase()}</span><span className="message-list-copy"><strong>{c.other?.display_name||'Conversation'}</strong><small>{c.request_status==='pending'?'En attente de réponse':c.request_status==='rejected'?'Demande refusée':'Conversation privée'}</small></span><span className="message-list-chevron">›</span>
          </button>)}
          {conversations.filter(c=>c.request_status!=='pending'||c.requested_by===user.id).length===0&&<p className="messages-empty-note">Aucune conversation pour le moment.</p>}
        </div>
      </section>
    </aside>

    <main className={`messages-chat-panel chat-theme-${chatSettings.theme}`}>
      {activeConversation ? <>
        <header className="messages-chat-header">
          <button className="messages-back-button" onClick={()=>setActiveConversation(null)} aria-label="Retour à la liste des discussions">‹ <span>Messages</span></button>
          <div className="messages-chat-person">
            <div className="message-avatar message-avatar-large">{(conversations.find(c=>c.id===activeConversation)?.other?.display_name||'M').slice(0,1).toUpperCase()}</div>
            <div><strong>{conversations.find(c=>c.id===activeConversation)?.other?.display_name||'Conversation'}</strong><small>{onlineUserIds.includes(conversations.find(c=>c.id===activeConversation)?.other?.id||'')?'En ligne':'Messagerie privée'}</small></div>
          </div>
          {conversations.find(c=>c.id===activeConversation)?.request_status==='accepted'&&<div className="chat-call-actions"><button className="follow-button chat-call-button" title="Appel audio" aria-label="Appel audio" onClick={()=>void startPrivateCall('audio')} disabled={!!privateCall}><span aria-hidden="true">☎</span><span>Audio</span></button><button className="follow-button chat-call-button" title="Appel vidéo" aria-label="Appel vidéo" onClick={()=>void startPrivateCall('video')} disabled={!!privateCall}><span aria-hidden="true">▣</span><span>Vidéo</span></button></div>}
          <details className="chat-settings">
            <summary aria-label="Paramètres de discussion">⚙ Paramètres</summary>
            <div className="chat-settings-grid">
              <label><input type="checkbox" checked={chatSettings.read_receipts} onChange={e=>void saveChatSettings({read_receipts:e.target.checked})}/> Accusés de lecture</label>
              <label><input type="checkbox" checked={!chatSettings.muted} onChange={e=>void saveChatSettings({muted:!e.target.checked})}/> Notifications activées</label>
              <label><input type="checkbox" checked={chatSettings.media_preview} onChange={e=>void saveChatSettings({media_preview:e.target.checked})}/> Aperçu des médias</label>
              <label><span>Thème</span><select value={chatSettings.theme} onChange={e=>void saveChatSettings({theme:e.target.value as typeof chatSettings.theme})}><option value="clair">Clair</option><option value="sombre">Sombre</option><option value="orange">Orange</option></select></label>
              <label><span>Taille du texte</span><select value={chatSettings.font_size} onChange={e=>void saveChatSettings({font_size:e.target.value as typeof chatSettings.font_size})}><option value="petit">Petite</option><option value="normal">Normale</option><option value="grand">Grande</option></select></label>
              <button className="follow-button" onClick={()=>void saveChatSettings({pinned:!chatSettings.pinned})}>{chatSettings.pinned?'Désépingler':'Épingler'}</button>
              <button className="follow-button" onClick={()=>void saveChatSettings({archived:!chatSettings.archived})}>{chatSettings.archived?'Désarchiver':'Archiver'}</button>
            </div>
          </details>
        </header>

        {conversations.find(c=>c.id===activeConversation)?.request_status==='pending'&&conversations.find(c=>c.id===activeConversation)?.requested_by!==user.id&&<div className="message-request-banner"><div><strong>Demande de conversation</strong><p>Cette personne souhaite discuter avec toi. Accepte sa demande pour lui répondre.</p></div><div><button className="publish-button" onClick={()=>void respondToConversation(activeConversation,'accepted')}>Accepter</button><button className="follow-button" onClick={()=>void respondToConversation(activeConversation,'rejected')}>Refuser</button></div></div>}
        {conversations.find(c=>c.id===activeConversation)?.request_status==='pending'&&conversations.find(c=>c.id===activeConversation)?.requested_by===user.id&&directMessages.length>0&&<div className="message-request-info">Demande envoyée. Tu pourras discuter dès que la demande sera acceptée.</div>}
        {conversations.find(c=>c.id===activeConversation)?.request_status==='rejected'&&<div className="message-request-info">Cette demande de conversation a été refusée.</div>}

        {replyingTo&&<div className="dc-replying-banner"><span>Réponse à : {replyingTo.body.slice(0,100)}</span><button className="follow-button" onClick={()=>setReplyingTo(null)}>Annuler</button></div>}
        <div className="messages-thread" aria-live="polite">
          {directMessages.length===0&&<div className="messages-thread-empty"><span>✉</span><strong>Votre conversation commence ici</strong><small>Envoie un message pour démarrer l’échange.</small></div>}
          {directMessages.map(m=><div key={m.id} className={`message-bubble-row ${m.sender_id===user.id?'mine':'theirs'}`}>
            <div className="message-bubble" style={{fontSize:chatSettings.font_size==='petit'?11:chatSettings.font_size==='grand'?16:13}}>
              {m.mediaUrl?(m.mediaKind==='image'?(chatSettings.media_preview?<img src={m.mediaUrl} alt="Image partagée"/>:<span>Média image</span>):(chatSettings.media_preview?<audio src={m.mediaUrl} controls/>:<span>Note vocale</span>)):m.body}
            </div>
            {m.reply_to_message_id&&<small className="dc-message-quoted">↪ {directMessages.find(parent=>parent.id===m.reply_to_message_id)?.body||'Message précédent'}</small>}
            <div className="dc-message-tools"><button onClick={()=>setReplyingTo({id:m.id,body:m.body})}>Répondre</button>{['👍','❤️','😂','😮','🙏'].map(emoji=><button key={emoji} className={(messageReactions[m.id]??[]).some(r=>r.user_id===user.id&&r.reaction===emoji)?'active':''} onClick={()=>void toggleMessageReaction(m.id,emoji)}>{emoji}</button>)}</div>
            {(messageReactions[m.id]??[]).length>0&&<div className="dc-message-reaction-summary">{Object.entries((messageReactions[m.id]??[]).reduce<Record<string,number>>((acc,r)=>({...acc,[r.reaction]:(acc[r.reaction]??0)+1}),{})).map(([emoji,count])=><span key={emoji}>{emoji} {count}</span>)}</div>}
            {m.sender_id===user.id&&<small className="message-read-status">{messageReadAt[m.id]? `Vu à ${new Date(messageReadAt[m.id]).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}`:messageReadIds.includes(m.id)?'Lu':'Envoyé'}</small>}
          </div>)}
        </div>

        {activeConversation&&(()=>{const c=conversations.find(x=>x.id===activeConversation);const canSend=!c||c.request_status==='accepted'||(c.request_status==='pending'&&c.requested_by===user.id&&directMessages.length===0);return canSend&&<div className="messages-composer">
          <input ref={messageFileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>{const file=e.target.files?.[0];if(file)void sendMessageMedia(file,'image');e.currentTarget.value=''}}/>
          <button className="message-attach-button" aria-label="Joindre une image" onClick={()=>messageFileInput.current?.click()}><ImagePlus size={18}/></button>
          <button type="button" className={`voice-hold-button${isRecordingVoice?' recording':''}`} aria-label={isRecordingVoice?'Relâcher pour envoyer la note vocale':'Maintenir pour enregistrer une note vocale'} onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{e.preventDefault();if(e.currentTarget.setPointerCapture)e.currentTarget.setPointerCapture(e.pointerId);if(!isRecordingVoice){voicePressHeld.current=true;void startVoiceNote()}}} onPointerUp={()=>stopVoiceNote()} onPointerCancel={()=>stopVoiceNote()}>{isRecordingVoice?'🎙 Relâche':'🎙 Maintenir'}</button>
          <textarea className="message-composer-input" rows={2} value={messageDraft} onChange={e=>setMessageDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void sendDirectMessage()}}} placeholder="Écrire un message…"/>
          <button className="publish-button message-send-button" onClick={sendDirectMessage}>Envoyer</button>
        </div>})()}
      </> : <div className="messages-no-selection"><div className="messages-no-selection-icon">✉</div><h2>Ta messagerie</h2><p>Sélectionne une conversation ou choisis un membre pour envoyer une demande privée.</p></div>}
    </main>
  </div>
  {privateCall&&<div role="dialog" aria-modal="true" aria-label="Appel privé" style={{position:'fixed',inset:0,zIndex:10000,background:'rgba(18,14,12,.78)',display:'grid',placeItems:'center',padding:18}}>
    <div style={{width:'min(560px,100%)',background:'#fff',borderRadius:18,padding:20,boxShadow:'0 20px 70px rgba(0,0,0,.35)',color:'#30251f'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}>
        <div><div className="eyebrow">APPEL PRIVÉ DEV CONNECT</div><h2 style={{margin:'6px 0 2px'}}>{privateCall.remoteName}</h2><p style={{margin:0,fontSize:13,color:'#92847b'}}>{privateCall.incoming?'Appel entrant':privateCall.status==='calling'?'Appel en cours…':privateCall.status==='active'?'Connecté':'Connexion…'} · {privateCall.kind==='video'?'Vidéo':'Audio'}</p></div>
        <span style={{fontSize:28}}>{privateCall.kind==='video'?'▣':'☎'}</span>
      </div>
      {privateCall.incoming?<div style={{display:'flex',gap:10,marginTop:22}}><button className="publish-button" style={{flex:1}} onClick={()=>void acceptPrivateCall()}>Accepter</button><button className="follow-button" style={{flex:1}} onClick={()=>void declinePrivateCall()}>Refuser</button></div>:<>
        {privateCall.kind==='video'&&<div style={{display:'grid',gridTemplateColumns:'1fr 120px',gap:10,marginTop:16}}>
          <video autoPlay playsInline ref={el=>{if(el&&el.srcObject!==privateRemoteStream)el.srcObject=privateRemoteStream}} style={{width:'100%',minHeight:180,maxHeight:300,background:'#191919',borderRadius:12,objectFit:'cover'}}/>
          <video autoPlay muted playsInline ref={el=>{if(el&&el.srcObject!==privateLocalStream)el.srcObject=privateLocalStream}} style={{width:'100%',height:120,background:'#191919',borderRadius:12,objectFit:'cover'}}/>
        </div>}
        {privateCall.kind==='audio'&&<audio autoPlay playsInline ref={el=>{if(el&&el.srcObject!==privateRemoteStream)el.srcObject=privateRemoteStream}}/>}
        <div style={{display:'flex',justifyContent:'center',gap:10,marginTop:20,flexWrap:'wrap'}}>
          <button className="follow-button" onClick={togglePrivateCallMic}>{privateMicMuted?'Activer le micro':'Couper le micro'}</button>
          {privateCall.kind==='video'&&<button className="follow-button" onClick={togglePrivateCallCamera}>{privateCameraOff?'Activer la caméra':'Couper la caméra'}</button>}
          <button className="publish-button" style={{background:'#c43b35'}} onClick={()=>void endPrivateCall()}>Terminer l’appel</button>
        </div>
      </>}
    </div>
  </div>}
</section>}
          {activeNav === 'Communautés' && <section className="right-card" style={{padding:20,marginBottom:20}}><div className="eyebrow">GROUPES ET CENTRES D’INTÉRÊT</div><h1>Communautés <span>DEV CONNECT.</span></h1><div className="live-create-form" style={{display:'grid',gap:12,margin:'20px 0 24px'}}><input value={newCommunityName} onChange={e=>setNewCommunityName(e.target.value)} placeholder="Nom de la communauté" style={fieldStyle}/><input value={newCommunityDescription} onChange={e=>setNewCommunityDescription(e.target.value)} placeholder="Description" style={fieldStyle}/><button className="publish-button" onClick={createCommunity}>Créer une communauté</button></div><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:12}}>{communities.map(c=><div key={c.id} style={{border:'1px solid #eee',borderRadius:12,padding:14}}><strong>{c.name}</strong><p style={{fontSize:12,color:'#92847b'}}>{c.description||'Aucune description'} · {c.members} membre(s)</p><button className="follow-button" onClick={()=>joinCommunity(c.id,c.joined)}>{c.joined?'Quitter':'Rejoindre'}</button>{c.joined&&<button className="follow-button" style={{marginLeft:8}} onClick={()=>{setActiveCommunity(c.id);void loadCommunityPosts(c.id)}}>Ouvrir</button>}</div>)}</div>{activeCommunity&&<div style={{marginTop:18,borderTop:'1px solid #eee',paddingTop:14}}><strong>Publications de la communauté</strong><div style={{maxHeight:280,overflowY:'auto'}}>{communityPosts.map(p=><div key={p.id} className="dc-community-post-row"><p>{p.body}</p>{(p.user_id===user.id||activeCommunityRole==='moderator'||activeCommunityRole==='owner')&&<button className="follow-button" onClick={()=>void deleteCommunityPost(p.id)}>Supprimer</button>}</div>)}</div><div style={{display:'flex',gap:8}}><input value={communityDraft} onChange={e=>setCommunityDraft(e.target.value)} placeholder="Écrire dans la communauté…" style={{...fieldStyle,margin:0,flex:1}}/><button className="publish-button" onClick={sendCommunityPost}>Publier</button></div><CommunityRoles communityId={activeCommunity} ownerId={communities.find(c=>c.id===activeCommunity)?.owner_id||''} userId={user.id} onNotice={notify}/></div>}</section>}
          {activeNav === 'Communautés' && <section className="right-card" style={{padding:18,marginBottom:20}}><div className="section-heading"><div><strong>Événements de tes communautés</strong><span>Créer un événement et gérer tes inscriptions</span></div></div>{communities.filter(c=>c.joined).map(c=><div key={c.id} style={{padding:12,border:'1px solid #eee',borderRadius:10,marginTop:10}}><strong>{c.name}</strong><input value={eventTitle} onChange={e=>setEventTitle(e.target.value)} placeholder="Titre de l’événement" style={fieldStyle}/><input value={eventDescription} onChange={e=>setEventDescription(e.target.value)} placeholder="Description" style={fieldStyle}/><input value={eventLocation} onChange={e=>setEventLocation(e.target.value)} placeholder="Lieu (facultatif)" style={fieldStyle}/><input type="datetime-local" value={eventStartsAt} onChange={e=>setEventStartsAt(e.target.value)} style={fieldStyle}/><button className="publish-button" onClick={()=>void createCommunityEvent(c.id)}>Créer un événement</button></div>)}{communityEvents.map(event=><div key={event.id} style={{padding:'12px 0',borderBottom:'1px solid #eee'}}><strong>{event.title}</strong><p style={{fontSize:12,color:'#92847b'}}>{new Date(event.starts_at).toLocaleString('fr-FR')} · {event.location||'Lieu à confirmer'}</p><p style={{fontSize:12}}>{event.description}</p><button className="follow-button" style={{width:'auto',padding:'6px 12px'}} onClick={()=>void toggleEventRsvp(event.id)}>{eventRsvps.includes(event.id)?'Ne plus participer':'Je participe'}</button></div>)}</section>}
          {activeNav === 'Support' && <section className="right-card" style={{padding:20,marginBottom:20}}>
            <div className="eyebrow"><MessageCircle size={14}/> CENTRE D'AIDE</div><h1>Support <span>DEV CONNECT.</span></h1>
            <p style={{fontSize:13,color:'#92847b'}}>Signale un bug, un problème de compte, un souci de sécurité ou propose une amélioration. N'inclus jamais ton mot de passe ni de données sensibles.</p>
            <label style={{display:'block',fontSize:12,marginTop:14}}>Type de demande<select value={supportCategory} onChange={e=>setSupportCategory(e.target.value)} style={fieldStyle}><option value="bug">Signaler un bug</option><option value="account">Problème de compte</option><option value="security">Sécurité</option><option value="content">Contenu / modération</option><option value="suggestion">Suggestion</option><option value="other">Autre</option></select></label>
            <label style={{display:'block',fontSize:12,marginTop:10}}>Sujet<input value={supportSubject} onChange={e=>setSupportSubject(e.target.value)} maxLength={140} placeholder="Ex. Le bouton envoyer ne répond pas" style={fieldStyle}/></label>
            <label style={{display:'block',fontSize:12,marginTop:10}}>Description<textarea value={supportMessage} onChange={e=>setSupportMessage(e.target.value)} maxLength={4000} rows={5} placeholder="Explique ce qui se passe, les étapes pour reproduire le problème et l'appareil utilisé…" style={{...fieldStyle,minHeight:120}}/></label>
            <button className="publish-button" style={{marginTop:14}} disabled={supportBusy} onClick={submitSupportTicket}>{supportBusy?'Envoi…':'Envoyer au support'}</button>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:26}}><strong>Mes demandes</strong><button className="follow-button" onClick={loadMySupportTickets}>Actualiser</button></div>
            {myTickets.length===0?<p style={{fontSize:12,color:'#92847b'}}>Aucune demande envoyée pour le moment.</p>:myTickets.map(t=><div key={t.id} style={{padding:'12px 0',borderBottom:'1px solid #eee'}}><strong style={{fontSize:13}}>{t.subject}</strong><div style={{fontSize:11,color:'#92847b'}}>{t.category} · {t.status} · {new Date(t.created_at).toLocaleString('fr-FR')}</div><p style={{fontSize:12,margin:'6px 0'}}>{t.message}</p>{t.admin_reply&&<p style={{fontSize:12,background:'#f5f0eb',padding:10,borderRadius:8}}>Réponse du support : {t.admin_reply}</p>}</div>)}
          </section>}
          {reportTarget && <div style={{position:'fixed',inset:0,background:'rgba(20,15,12,.55)',zIndex:1000,display:'grid',placeItems:'center',padding:18}}><section className="right-card" style={{width:'min(100%,480px)',padding:22}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><strong>Signaler {reportTarget.name}</strong><button className="icon-button" onClick={()=>setReportTarget(null)}><X size={18}/></button></div><p style={{fontSize:12,color:'#92847b'}}>Le signalement sera examiné par l'équipe de modération et restera confidentiel.</p><label style={{display:'block',fontSize:12}}>Motif<select value={reportReason} onChange={e=>setReportReason(e.target.value)} style={fieldStyle}><option value="harassment">Harcèlement</option><option value="spam">Spam</option><option value="impersonation">Usurpation d'identité</option><option value="inappropriate">Contenu inapproprié</option><option value="scam">Arnaque ou tromperie</option><option value="other">Autre</option></select></label><label style={{display:'block',fontSize:12,marginTop:10}}>Détails (facultatif)<textarea value={reportDetails} onChange={e=>setReportDetails(e.target.value)} maxLength={2000} rows={4} style={{...fieldStyle,minHeight:90}} placeholder="Décris brièvement le problème…"/></label><div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:12}}><button className="follow-button" onClick={()=>setReportTarget(null)}>Annuler</button><button className="publish-button" disabled={reportBusy} onClick={submitAccountReport}>{reportBusy?'Envoi…':'Envoyer le signalement'}</button></div></section></div>}
          {activeNav === 'Fonctions membres' && <MemberFeatures userId={user.id} onlineUserIds={onlineUserIds} isAdmin={isAdmin} onNavigate={setActiveNav} onNotice={notify} />}
           {activeNav === 'Espace communautaire' && <CommunitySuite userId={user.id} onNavigate={setActiveNav} onNotice={notify} />}
          {activeNav === 'Studio créateur' && <CreatorStudio userId={user.id} onNotice={notify} />}
          {activeNav === 'Mon profil' && <ProfileDashboard
            userId={user.id}
            profileId={viewedProfileId||user.id}
            ownProfile={profile}
            verified={verifiedUserIds.includes(viewedProfileId||user.id)}
            onNavigate={setActiveNav}
            onEdit={()=>setActiveNav('Paramètres')}
            onNotice={notify}
          />}
          {activeNav === 'Mon espace' && <PersonalSpace
            onNavigate={(page) => {
              if (page === 'Notifications') { setShowNotifications(true); void loadNotifications(); return }
              if (page === 'Confidentialité') { setActiveNav('Paramètres'); return }
              if (page === 'Création') { setActiveNav('Mon espace'); window.setTimeout(() => document.getElementById('dc-drafts')?.scrollIntoView({ behavior: 'smooth' }), 50); return }
              setActiveNav(page)
            }}
            onUseDraft={(body) => setDraft(body)}
            stats={{
              posts: posts.filter(post => post.user_id === user.id).length,
              likes: posts.filter(post => post.user_id === user.id).reduce((sum, post) => sum + post.likes, 0),
              comments: posts.filter(post => post.user_id === user.id).reduce((sum, post) => sum + post.comments, 0),
              following: following.length,
              saved: savedPostIds.length
            }}
          />}
          {['Profil avancé','Découverte avancée','Collections','Notifications avancées','Confidentialité avancée','Création avancée','Mon activité'].includes(activeNav) && <AdvancedSpaces page={activeNav} userId={user.id} onNavigate={setActiveNav} />}
          {activeNav === 'Paramètres' && <section className="right-card" style={{padding:20,marginBottom:20}}>
            <div className="eyebrow"><Settings2 size={14}/> PARAMÈTRES DU PROFIL</div>
            <section className="appearance-settings">
              <div><strong>Apparence</strong><p>Choisis un thème pour toute l’application.</p></div>
              <button type="button" className="theme-choice" aria-pressed={darkMode} onClick={()=>setDarkMode(v=>!v)}>{darkMode?<Sun size={18}/>:<Moon size={18}/>} {darkMode?'Passer au mode clair':'Activer le mode sombre'}</button>
            </section><h1>Mon <span>profil.</span></h1>
            <p style={{fontSize:13,color:'#92847b'}}>Modifie les informations visibles par les autres membres.</p>
            <section style={{marginTop:18,padding:16,border:'1px solid #f1dfd0',borderRadius:14,background:'#fff9f3'}}>
              <div style={{display:'flex',alignItems:'center',gap:8}}><ShieldCheck size={19} color="#f59e0b"/><strong>Vérification DEV CONNECT</strong></div>
              {verifiedUserIds.includes(user.id)?<p style={{fontSize:13,marginBottom:0}}>Ton profil est vérifié. <span className="verified-badge">✓ Vérifié</span> Les options avancées sont débloquées.</p>:<>
                <p style={{fontSize:12,color:'#92847b'}}>Demande le badge orange à l’administration. N’envoie pas de pièce d’identité ni d’informations privées.</p>
                <textarea value={verificationReason} onChange={e=>setVerificationReason(e.target.value)} maxLength={800} rows={3} placeholder="Explique brièvement pourquoi ton profil devrait être vérifié…" style={{...fieldStyle,minHeight:84}}/>
                <button className="publish-button" style={{marginTop:10}} disabled={verificationBusy||myVerificationRequests.some(r=>r.status==='pending')} onClick={submitVerificationRequest}>{verificationBusy?'Envoi…':myVerificationRequests.some(r=>r.status==='pending')?'Demande en attente':'Demander la vérification'}</button>
                {myVerificationRequests.slice(0,3).map(r=><p key={r.id} style={{fontSize:11,color:'#92847b',marginBottom:0}}>Demande du {new Date(r.submitted_at).toLocaleDateString('fr-FR')} · {r.status==='pending'?'En attente':r.status==='approved'?'Acceptée':'Refusée'}</p>)}
              </>}
            </section>
            <label style={{display:'block',fontSize:12,marginTop:14}}>Nom affiché<input value={profileName} onChange={e=>setProfileName(e.target.value)} style={fieldStyle} maxLength={60}/></label>
            <label style={{display:'block',fontSize:12,marginTop:10}}>Identifiant<input value={profileUsername} onChange={e=>setProfileUsername(e.target.value)} placeholder="mon_identifiant" style={fieldStyle} maxLength={24}/></label>
            <label style={{display:'block',fontSize:12,marginTop:10}}>Bio<textarea value={profileBio} onChange={e=>setProfileBio(e.target.value)} style={{...fieldStyle,minHeight:100}} maxLength={240}/></label>
            <button className="publish-button" style={{marginTop:14}} disabled={profileBusy} onClick={saveProfile}>{profileBusy?'Enregistrement…':'Enregistrer le profil'}</button>
            {isVerified&&<section style={{marginTop:24,padding:16,border:'1px solid #f1dfd0',borderRadius:14,background:'#fffaf5'}}>
              <div className="eyebrow"><Sparkles size={14}/> AVANTAGES DU COMPTE CERTIFIÉ</div>
              <h2 style={{fontSize:19,margin:'8px 0'}}>Statistiques créateur</h2>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(105px,1fr))',gap:9,marginTop:12}}>
                {[['Publications',creatorStats.posts],['J’aime',creatorStats.likes],['Commentaires',creatorStats.comments],['Vues uniques',creatorStats.views],['Abonnés',creatorStats.followers]].map(([label,value])=><div key={String(label)} style={{background:'#fff',border:'1px solid #f0e5dc',borderRadius:10,padding:12}}><strong style={{display:'block',fontSize:21}}>{value}</strong><span style={{fontSize:10,color:'#92847b'}}>{label}</span></div>)}
              </div>
              <h2 style={{fontSize:17,margin:'20px 0 6px'}}>Personnalisation du profil</h2>
              <label style={{display:'block',fontSize:12}}>URL de la bannière (image publique)<input value={bannerUrl} onChange={e=>setBannerUrl(e.target.value)} placeholder="https://…" style={fieldStyle}/></label>
              <label style={{display:'block',fontSize:12,marginTop:10}}>Couleur d’accent<input type="color" value={accentColor} onChange={e=>setAccentColor(e.target.value)} style={{...fieldStyle,height:46,padding:5,maxWidth:110}}/></label>
              <label style={{display:'block',fontSize:12,marginTop:10}}>Lien public du profil<input value={profileLink} onChange={e=>setProfileLink(e.target.value)} placeholder="https://ton-site.example" style={fieldStyle}/></label>
              {bannerUrl&&/^https?:\/\//i.test(bannerUrl)&&<div style={{height:90,borderRadius:10,marginTop:10,backgroundImage:'url('+bannerUrl+')',backgroundSize:'cover',backgroundPosition:'center'}}/>}
              <h2 style={{fontSize:17,margin:'20px 0 6px'}}>Confidentialité avancée</h2>
              <label style={{display:'flex',alignItems:'center',gap:9,fontSize:12,marginTop:10}}><input type="checkbox" checked={allowComments} onChange={e=>setAllowComments(e.target.checked)}/> Autoriser les commentaires sur mes publications</label>
              <label style={{display:'block',fontSize:12,marginTop:12}}>Qui peut m’envoyer des messages ?
                <select value={messagesFrom} onChange={e=>setMessagesFrom(e.target.value as 'everyone'|'following'|'nobody')} style={fieldStyle}>
                  <option value="everyone">Tout le monde</option><option value="following">Les comptes que je suis</option><option value="nobody">Personne</option>
                </select>
              </label>
              <button className="publish-button" style={{marginTop:14}} disabled={creatorToolsBusy} onClick={saveCreatorTools}>{creatorToolsBusy?'Enregistrement…':'Enregistrer mes options avancées'}</button>
              <p style={{fontSize:10,color:'#92847b',marginBottom:0}}>Ces outils sont disponibles tant que le badge orange reste actif. Les règles de confidentialité sont aussi appliquées côté base de données.</p>
            </section>}
          </section>}
          {activeNav === 'En direct' && <section className="right-card" style={{padding:20,marginBottom:20}}>
            <div className="eyebrow">LIVE DEV CONNECT · AUDIO EN DIRECT</div><h1>En direct <span>ensemble.</span></h1>
            <p style={{fontSize:13,color:'#92847b'}}>Crée un LIVE audio ou rejoins une discussion en direct. Jusqu’à 5 personnes peuvent parler en même temps.</p>
            <div style={{display:'grid',gap:8,margin:'16px 0'}}>
              <input value={liveTitle} onChange={e=>setLiveTitle(e.target.value)} placeholder="Titre de ton direct" style={fieldStyle}/>
              <input value={liveDescription} onChange={e=>setLiveDescription(e.target.value)} placeholder="Description (facultatif)" style={fieldStyle}/>
              <button className="live-primary-button" onClick={startLiveRoom} disabled={!!activeLiveRoom}>＋ Démarrer un LIVE audio</button>
            </div>
            <p style={{fontSize:12,color:'#92847b'}}>Ton navigateur demandera l’autorisation d’utiliser ton micro. Tu pourras couper ou réactiver ton micro pendant le LIVE.</p>
            {liveMediaError && <p role="alert" style={{fontSize:12,color:'#a33',background:'#fff1ed',padding:10,borderRadius:8}}>{liveMediaError}</p>}
            {liveRooms.map(r=><div className="live-room-card" key={r.id}>
              <strong>{r.title}</strong><p style={{fontSize:12,color:'#92847b'}}>{r.description}</p>
              <p style={{fontSize:11,color:'#92847b'}}>Hôte : {r.host_id===user.id?'Toi':'Membre'} · LIVE ouvert</p>
              {activeLiveRoom===r.id ? <span className="live-joined-label">Tu es dans ce LIVE</span> : <button className="live-join-button" onClick={()=>void connectLiveRoom(r.id)} disabled={!!activeLiveRoom}>Rejoindre le LIVE audio</button>}
              {r.host_id===user.id&&<button className="follow-button" style={{marginLeft:8}} onClick={()=>void endLiveRoom(r.id)}>Terminer le LIVE</button>}
            </div>)}
            {activeLiveRoom&&<div style={{borderTop:'1px solid #eee',paddingTop:14,marginTop:14}}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
                <strong>LIVE audio · {liveParticipants.length}/5 participants</strong>
                <div className="live-controls">
                  <button className="live-control-button" onClick={toggleLiveMicrophone}>{liveMuted?'Activer le micro':'Couper le micro'}</button>
                  <button className="live-leave-button" onClick={()=>void leaveLiveRoom(activeLiveRoom)}>Quitter le LIVE</button>
                </div>
              </div>
              <div className="live-participant-grid">
                <div className="live-participant-card"><div className="live-profile-avatar">{(profile?.display_name||'MO').slice(0,2).toUpperCase()}</div><strong>{profile?.display_name||'Moi'}</strong><span>{liveMuted?'Micro coupé':'Micro actif'}</span></div>
                {Object.entries(remoteLiveStreams).map(([participantId,stream])=><div className="live-participant-card" key={participantId}>
                  <audio autoPlay playsInline ref={el=>{if(el&&el.srcObject!==stream){el.srcObject=stream;void el.play().catch(()=>setLiveMediaError('Clique dans la page pour autoriser la lecture audio.'))}}} />
                  <div className="live-profile-avatar">{(liveParticipantProfiles[participantId]?.display_name||'DC').slice(0,2).toUpperCase()}</div><strong>{liveParticipantProfiles[participantId]?.display_name||'Participant'}</strong><span>Connecté</span>{isVerified&&liveRooms.find(r=>r.id===activeLiveRoom)?.host_id===user.id&&<button className="follow-button" style={{marginTop:6}} onClick={()=>void removeLiveParticipant(participantId)}>Retirer</button>}
                </div>)}
              </div>
              {isVerified&&liveRooms.find(r=>r.id===activeLiveRoom)?.host_id===user.id&&<div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',marginTop:14,padding:12,background:'#fff8f1',borderRadius:10}}>
                <strong style={{fontSize:12}}>Outils LIVE certifiés</strong>
                <label style={{fontSize:11,display:'flex',alignItems:'center',gap:6}}><input type="checkbox" checked={liveChatEnabled} disabled={liveSettingsBusy} onChange={e=>void saveLiveSettings({chat_enabled:e.target.checked})}/> Chat activé</label>
                <label style={{fontSize:11}}>Mode lent <select value={liveSlowMode} disabled={liveSettingsBusy} onChange={e=>void saveLiveSettings({slow_mode_seconds:Number(e.target.value)})} style={{padding:6,border:'1px solid #eee',borderRadius:7}}><option value={0}>Désactivé</option><option value={5}>5 s</option><option value={10}>10 s</option><option value={30}>30 s</option></select></label>
              </div>}
              <strong style={{display:'block',marginTop:16}}>Chat du LIVE</strong>
              {!liveChatEnabled?<p style={{fontSize:12,color:'#92847b'}}>Le chat est désactivé par l’hôte.</p>:<><div style={{maxHeight:240,overflowY:'auto'}}>{liveMessages.map(m=><p key={m.id} style={{fontSize:13}}>{m.user_id===user.id?'Moi':'Membre'} : {m.body}</p>)}</div>
              <div style={{display:'flex',gap:8}}><input value={liveDraft} onChange={e=>setLiveDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void sendLiveMessage()}} placeholder="Écrire un commentaire…" style={{...fieldStyle,margin:0,flex:1}}/><button className="publish-button" onClick={sendLiveMessage}>Envoyer</button></div></>}
            </div>}
          </section>}
        </main>
        <aside className="right-column">
          <section className="right-card welcome-card"><div className="welcome-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><span>dc.</span><Sparkles className="art-spark" size={20}/></div><div className="welcome-copy"><span className="eyebrow">BIENVENUE DANS LE MOUVEMENT</span><h2>Les idées n’ont pas de limites.</h2><p>Connectez-vous aux personnes qui vous inspirent et faites grandir vos projets.</p><button onClick={()=>setActiveNav('Paramètres')}>Mon espace <span>→</span></button></div></section>
          <section className="right-card suggestions-card"><div className="section-heading"><div><strong>À découvrir</strong><span>Des membres de DEV CONNECT</span></div></div>{suggestions.length===0?<p style={{fontSize:11,color:'#92847b'}}>Les nouveaux profils apparaîtront ici.</p>:suggestions.map(person=><div className="suggestion" key={person.id}><Avatar initials={(person.display_name||'DC').slice(0,2).toUpperCase()} tone="mint" small/><div className="suggestion-info"><strong>{person.display_name||'Membre'}</strong><span>{person.username?'@'+person.username:'Nouveau membre'}</span></div><button className={following.includes(person.id)?'follow-button following':'follow-button'} onClick={()=>toggleFollow(person.id)}>{following.includes(person.id)?'✓':<Plus size={16}/>}</button></div>)}</section>
          <section className="right-card trending-card"><div className="section-heading"><div><strong>À découvrir</strong><span>Recherchez des sujets</span></div><Sparkles size={17}/></div>{['design','développement','créativité'].map((tag,i)=><button className="trend" key={tag} onClick={()=>setQuery(tag)}><span className="trend-number">0{i+1}</span><span><strong>#{tag}</strong><small>Voir les publications</small></span><MoreHorizontal size={18}/></button>)}</section>
          <footer className="right-footer"><span>À propos</span><span>Confidentialité</span><span>Règles</span><span>Aide</span><p>© 2026 DEV CONNECT · Fait pour créer ensemble.</p></footer>
        </aside>
      </div>
      {activeStory && <div className="story-viewer-backdrop" onClick={()=>setActiveStoryUser(null)}>
        <section className="story-viewer" onClick={e=>e.stopPropagation()}>
          <div className="story-viewer-top"><div><strong>{activeStory.profile?.display_name||'Membre DEV CONNECT'}</strong><span>{new Date(activeStory.created_at).toLocaleString('fr-FR')}</span></div><button className="icon-button" onClick={()=>setActiveStoryUser(null)} aria-label="Fermer"><X size={20}/></button></div>
          <img src={activeStory.mediaUrl} alt="Story publiée"/>
          {activeStory.caption&&<p>{activeStory.caption}</p>}
          <div className="story-viewer-actions">
            {activeStory.user_id===user?.id&&<button className="follow-button" onClick={()=>void deleteStory(activeStory)}>Supprimer</button>}
            <button className="follow-button" onClick={()=>moveStory(-1)}>Précédente</button>
            <button className="publish-button" onClick={()=>moveStory(1)}>Suivante</button>
          </div>
        </section>
      </div>}
      {notice&&<div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Fermer"><X size={16}/></button></div>}
      <nav className="mobile-bottom-nav">{[{icon:Home,label:'Accueil'},{icon:Compass,label:'Explorer'},{icon:Plus,label:'Créer'},{icon:MessageCircle,label:'Messages'},{icon:Users,label:'Communautés'}].map(({icon:Icon,label})=><button key={label} className={activeNav===label?'active':''} onClick={()=>{if(label==='Créer'){setActiveNav('Accueil');window.setTimeout(()=>document.getElementById('composer')?.focus(),50)}else setActiveNav(label)}}><Icon size={20}/><span>{label}</span></button>)}</nav>
    </div>
  )
}

const fieldStyle: React.CSSProperties = { width:'100%', padding:'12px 13px', marginTop:10, border:'1px solid #f0e5dc', borderRadius:10, background:'#fffdfa', color:'#30251f', fontSize:13 }
const linkStyle: React.CSSProperties = { border:0, background:'transparent', color:'#e77935', fontWeight:700, cursor:'pointer' }
