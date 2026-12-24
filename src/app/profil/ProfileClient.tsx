'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState, useRef, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link' 
import { UiTextarea } from '@/components/ui'
import { shareLink } from '@/utils/share'
import { 
  MapPin, User, ArrowLeft, Loader2, 
  Facebook, Instagram, Star, Plus, X, 
  Crown, Award, ShoppingBag, Share2, Clock, Camera, Sparkles,
  FileText, Zap
} from 'lucide-react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { generatePROReceipt, isInitialProTrial } from '@/utils/generateReceipt'
import { SkeletonProfileHeader, SkeletonProductGrid } from '@/components/Skeleton'
import { BLUR_PLACEHOLDERS } from '@/utils/blurPlaceholder'

interface UserProfile {
  id: string
  email?: string
  full_name?: string
  username?: string
  avatar_url?: string | null
  cover_url?: string | null
  bio?: string
  description?: string
  is_pro?: boolean
  city?: string
  island?: string
  phone_number?: string
  facebook_url?: string
  instagram_url?: string
  subscription_end_date?: string | null
  created_at: string
  role?: string
}

interface ProductListing {
  id: string
  title: string
  price: number
  images: string 
  created_at: string
  location_city?: string
  boosted_until?: string | null
  status?: string
  user_id: string
}

interface Review {
  id: string
  rating: number
  comment: string
  created_at: string
  reviewer_id: string
  target_id: string
  reviewer?: UserProfile 
}

interface ProfileClientProps {
  initialData?: UserProfile | null
  id?: string
}

export default function ProfileClient({ initialData, id: propId }: ProfileClientProps) {
  const supabase = createClient()
  const searchParams = useSearchParams()
  const router = useRouter()
  const coverInputRef = useRef<HTMLInputElement>(null)
  
  const [profile, setProfile] = useState<UserProfile | null>(initialData ? (initialData as UserProfile) : null)
  const [products, setProducts] = useState<ProductListing[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(!initialData)
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [responseTimeLabel, setResponseTimeLabel] = useState<string>("Réactif")
  const [uploadingCover, setUploadingCover] = useState(false)

  const [activeTab, setActiveTab] = useState<'listings' | 'reviews'>('listings')
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [newRating, setNewRating] = useState(5)
  const [newComment, setNewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const profileId = propId || searchParams.get('id')
  const isOwner = currentUser?.id === profileId

  const calculateResponseTime = useCallback(async (userId: string) => {
    try {
      const { data: msgs } = await supabase
        .from('messages')
        .select('created_at, sender_id, receiver_id, product_id')
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .order('created_at', { ascending: true })

      if (!msgs || msgs.length < 2) return;
      const delays: number[] = [];
      const convs: Record<string, { lastReceivedAt: number | null }> = {};
      
      msgs.forEach((m: { product_id: string; sender_id: string; receiver_id: string; created_at: string }) => {
        const otherId = m.sender_id === userId ? m.receiver_id : m.sender_id;
        const key = `${m.product_id}-${otherId}`;
        if (!convs[key]) convs[key] = { lastReceivedAt: null };
        if (m.receiver_id === userId) {
          convs[key].lastReceivedAt = new Date(m.created_at).getTime();
        } else if (m.sender_id === userId && convs[key].lastReceivedAt !== null) {
          delays.push(new Date(m.created_at).getTime() - convs[key].lastReceivedAt);
          convs[key].lastReceivedAt = null;
        }
      });
      if (delays.length > 0) {
        const avgMin = (delays.reduce((a, b) => a + b, 0) / delays.length) / 60000;
        if (avgMin < 60) setResponseTimeLabel("Répond en quelques minutes");
        else if (avgMin < 180) setResponseTimeLabel("Répond en moins de 3h");
        else if (avgMin < 1440) setResponseTimeLabel("Répond dans la journée");
        else setResponseTimeLabel("Répond sous 24h à 48h");
      }
    } catch (e) { console.error(e) }
  }, [supabase])

  const getData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
        setCurrentUser({ id: user.id, email: user.email } as UserProfile)
    }
    
    if (!initialData && profileId) {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', profileId).single()
        if (prof) setProfile(prof as UserProfile)
    }

    if (profileId) {
        calculateResponseTime(profileId);
        const { data: pds } = await supabase.from('products').select('id, title, price, images, created_at, location_city, status, user_id').eq('user_id', profileId).eq('status', 'active').order('created_at', { ascending: false })
        setProducts((pds as ProductListing[]) || [])
        
        const { data: rvs } = await supabase.from('reviews').select('*, reviewer:profiles(*)').eq('target_id', profileId).order('created_at', { ascending: false })
        setReviews((rvs as unknown as Review[]) || [])
    }
    setLoading(false)
  }, [profileId, supabase, initialData, calculateResponseTime])

  useEffect(() => {
    getData()
  }, [getData])

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1) 
    : null

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return
    
    if (!currentUser) {
      toast.error("Utilisateur non connecté")
      return
    }

    const file = e.target.files[0]
    setUploadingCover(true)
    try {
      const fileName = `${currentUser.id}/cover_${Date.now()}.${file.name.split('.').pop()}`
      const { error: upErr } = await supabase.storage.from('avatars').upload(fileName, file, { upsert: true })
      if (upErr) throw upErr
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName)
      
      await supabase.from('profiles').update({ cover_url: publicUrl }).eq('id', currentUser.id)
      
      setProfile((prev) => (prev ? { ...prev, cover_url: publicUrl } : null))
      
      toast.success("Couverture mise à jour")
    } catch { toast.error("Erreur d'envoi") }
    finally { setUploadingCover(false) }
  }

  const handleShare = async () => {
    const result = await shareLink(`Profil de ${profile?.full_name}`, window.location.href)
    if (result === 'copied') toast.success("Lien copié")
    else if (result === 'failed') toast.error("Impossible de partager le lien")
  }

  const handleAddReview = async () => {
      if (!currentUser) return router.push('/auth')
      setSubmittingReview(true)
      const { error } = await supabase.from('reviews').insert({ reviewer_id: currentUser.id, target_id: profileId, rating: newRating, comment: newComment })
      if (error) toast.error("Erreur envoi")
      else { toast.success("Avis publié !"); window.location.reload() }
      setSubmittingReview(false)
  }

  const getSubscriptionType = (endDate: string | null | undefined) => {
      if (!endDate) return "Standard"
      const end = new Date(endDate)
      const now = new Date()
      const diffDays = Math.ceil((end.getTime() - now.getTime()) / (1000 * 3600 * 24))
      return diffDays > 40 ? "Abonnement Annuel" : "Abonnement Mensuel"
  }

  if (loading) {
    return (
      <div className="min-h-dvh w-full bg-[#F8FAFC] dark:bg-slate-900 pb-24">
        <div className="relative h-72 w-full overflow-hidden bg-gray-200 dark:bg-slate-800 animate-pulse" />
        <div className="max-w-4xl mx-auto px-5">
          <SkeletonProfileHeader />
          <div className="mt-10 space-y-4">
            <SkeletonProductGrid count={6} />
          </div>
        </div>
      </div>
    )
  }
  
  if (!profile && !loading) return <div className="min-h-dvh flex items-center justify-center text-gray-500 dark:text-slate-400 bg-[#F8FAFC] dark:bg-slate-900">Profil introuvable.</div>

  const daysRemaining = profile?.subscription_end_date 
    ? Math.ceil((new Date(profile.subscription_end_date).getTime() - new Date().getTime()) / (1000 * 3600 * 24))
    : 0;
  const isProActive = profile?.is_pro && daysRemaining > 0;

  const headerButtonStyle = "p-3 bg-white dark:bg-slate-800 rounded-full text-brand dark:text-emerald-400 shadow-lg border border-gray-100 dark:border-slate-700 active:scale-90 transition pointer-events-auto"

  return (
    <div className="min-h-dvh w-full bg-[#F8FAFC] dark:bg-slate-900 pb-24 font-sans text-gray-900 dark:text-slate-100 overflow-x-hidden relative transition-colors duration-200">
      
      {/* SECTION COUVERTURE */}
      <div className="relative h-72 w-full overflow-hidden bg-gray-900 group">
        <Image
            src={profile?.cover_url || "/cover-default.jpg"}
            alt="Couverture" 
            fill 
            className="object-cover opacity-70 transition-transform duration-700 group-hover:scale-105" 
            priority={true}
            sizes="100vw"
            placeholder="blur"
            blurDataURL={BLUR_PLACEHOLDERS.cover}
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#F8FAFC] dark:from-slate-900 via-transparent to-black/50" />

        <div className="absolute top-12 left-0 w-full px-6 flex justify-between items-center z-50">
            <button 
              onClick={() => router.back()} 
              className={headerButtonStyle}
              aria-label="Retour"
            >
              <ArrowLeft size={22} strokeWidth={2.5} />
            </button>
            <div className="flex gap-2">
              {isOwner && (
                <>
                  <input type="file" ref={coverInputRef} onChange={handleCoverUpload} accept="image/*" className="hidden" aria-label="Sélectionnez une image de couverture" />
                  <button 
                    onClick={() => coverInputRef.current?.click()} 
                    disabled={uploadingCover} 
                    className={headerButtonStyle}
                    aria-label="Modifier la couverture"
                  >
                    {uploadingCover ? <Loader2 size={22} className="animate-spin" /> : <Camera size={22} strokeWidth={2.5} />}
                  </button>
                </>
              )}
              <button 
                onClick={handleShare} 
                className={headerButtonStyle}
                aria-label="Partager le profil"
              >
                <Share2 size={22} strokeWidth={2.5} />
              </button>
            </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-5">
        <div className="bg-white dark:bg-slate-800/90 -mt-24 rounded-[3rem] shadow-xl relative z-10 p-8 pt-0 flex flex-col items-center text-center border border-white/50 dark:border-slate-700/50">
          
          <div className="relative -mt-16 mb-4">
            <div className="w-32 h-32 rounded-[2.5rem] border-[6px] border-white dark:border-slate-800 shadow-2xl overflow-hidden relative bg-white dark:bg-slate-900">
                {profile?.avatar_url ? (
                    <Image 
                        src={profile.avatar_url} 
                        alt={profile?.full_name || "Avatar"} 
                        fill 
                        className="object-cover" 
                        sizes="(max-width: 768px) 33vw, 128px"
                        placeholder="blur"
                        blurDataURL={BLUR_PLACEHOLDERS.avatar}
                        priority={true}
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-slate-600"><User size={48} /></div>
                )}
            </div>
            {isProActive && (
              <div className="absolute -bottom-2 -right-2 bg-amber-50 dark:bg-slate-800 text-amber-600 p-2 rounded-2xl shadow-lg border-4 border-white dark:border-slate-800 flex items-center justify-center">
                <Crown size={18} className="fill-amber-500 text-amber-500" />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-black tracking-tight flex items-center justify-center gap-2 dark:text-slate-100">
              {profile?.full_name || "Utilisateur"} 
              {isProActive && <Crown size={22} className="text-amber-500 fill-amber-500" />}
            </h1>
            <div className="flex items-center justify-center gap-1.5 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-full w-fit mx-auto mt-2">
                <Clock size={12} strokeWidth={3} />
                <span className="text-[10px] font-black uppercase tracking-tight">{responseTimeLabel}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 w-full max-w-sm mt-8 py-6 border-y border-gray-100 dark:border-slate-700/60">
            <div className="flex flex-col items-center"><span className="text-lg font-black text-gray-900 dark:text-slate-100">{products.length}</span><span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest">Annonces</span></div>
            <div className="flex flex-col items-center border-x border-gray-100 dark:border-slate-700/60 px-4"><div className="flex items-center gap-1 text-brand dark:text-emerald-400"><span className="text-lg font-black">{averageRating || "—"}</span><Star size={14} className="fill-brand dark:fill-emerald-400" /></div><span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest">Confiance</span></div>
            <div className="flex flex-col items-center">
                <span className="text-lg font-black text-gray-900 dark:text-slate-100">{new Date(profile?.created_at || Date.now()).getFullYear()}</span>
                <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest">Depuis</span>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="mt-6 flex flex-col items-center gap-5 w-full">
            {isOwner && isProActive && (
              <button 
                onClick={() => {
                    const subType = getSubscriptionType(profile?.subscription_end_date);
                    const today = new Date().toISOString();
                    generatePROReceipt({ 
                      full_name: profile?.full_name || "Vendeur", 
                      email: currentUser?.email || 'vendeur@comores-market.com', 
                      date: today,
                      description: subType,
                      isTrial: isInitialProTrial(profile?.created_at, profile?.subscription_end_date),
                      customEndDate: profile?.subscription_end_date || undefined
                    })
                }}
                className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-black text-[10px] uppercase tracking-[0.2em] bg-white dark:bg-slate-800 px-8 py-4 rounded-3xl shadow-sm border border-emerald-100 dark:border-emerald-900/50 active:scale-95 transition-all hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                <FileText size={14} /> Ma facture Prestige
              </button>
            )}

            {isProActive && (profile?.facebook_url || profile?.instagram_url) && (
              <div className="flex justify-center gap-3">
                {profile?.facebook_url && (
                  <a href={profile.facebook_url} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="p-3.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-2xl hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all active:scale-90 border border-blue-100 dark:border-blue-900/50">
                    <Facebook size={20} fill="currentColor" />
                  </a>
                )}
                {profile?.instagram_url && (
                  <a href={profile.instagram_url} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="p-3.5 bg-pink-50 dark:bg-pink-950/40 text-pink-600 dark:text-pink-400 rounded-2xl hover:bg-pink-100 dark:hover:bg-pink-900/50 transition-all active:scale-90 border border-pink-100 dark:border-pink-900/50">
                    <Instagram size={20} />
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 space-y-4 w-full">
            <div className="flex items-center justify-center gap-4 text-xs font-bold text-gray-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5 bg-gray-50/50 dark:bg-slate-800/50 px-4 py-2 rounded-full"><MapPin size={14} className="text-brand dark:text-emerald-400" /> {profile?.city || 'Comores'}</span>
                <span className="flex items-center gap-1.5 bg-gray-50/50 dark:bg-slate-800/50 px-4 py-2 rounded-full"><Award size={14} className="text-brand dark:text-emerald-400" /> Vérifié</span>
            </div>
            
            {profile?.description && (
                <div className="bg-gray-50/80 dark:bg-slate-800/80 p-5 rounded-3xl mt-4 border border-gray-100 dark:border-slate-700/60 max-h-56 overflow-y-auto scrollbar-hide text-left w-full">
                    <p className="text-xs text-gray-700 dark:text-slate-200 leading-relaxed font-medium whitespace-pre-wrap">
                        {profile.description}
                    </p>
                </div>
            )}
          </div>

          <div className="flex w-full mt-10 gap-2 p-1.5 bg-gray-100/80 dark:bg-slate-900/80 rounded-3xl">
              <button onClick={() => setActiveTab('listings')} className={`flex-1 py-4 text-xs font-black uppercase tracking-widest rounded-3xl transition-all duration-300 ${activeTab === 'listings' ? 'bg-white dark:bg-slate-800 text-brand dark:text-emerald-400 shadow-md' : 'text-gray-500 dark:text-slate-400'}`}>Showroom ({products.length})</button>
              <button onClick={() => setActiveTab('reviews')} className={`flex-1 py-4 text-xs font-black uppercase tracking-widest rounded-3xl transition-all duration-300 ${activeTab === 'reviews' ? 'bg-white dark:bg-slate-800 text-brand dark:text-emerald-400 shadow-md' : 'text-gray-500 dark:text-slate-400'}`}>Avis clients {reviews.length > 0 ? `(${reviews.length})` : ''}</button>
          </div>
        </div>

        <div className="mt-10 pb-20">
          <AnimatePresence mode="wait">
            {activeTab === 'listings' ? (
                <motion.div key="listings" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-4">
                    {products.map((p, index) => {
                        let img = null; try { img = JSON.parse(p.images)[0] } catch { img = p.images }
                        const boostedUntil = p.boosted_until || '';
                        const isBoosted = boostedUntil && new Date(boostedUntil).getTime() > new Date().getTime();

                        return (
                          <div key={p.id} className="flex flex-col gap-3">
                            <Link href={`/annonce/${p.id}`} className="group relative">
                              <div className={`bg-white dark:bg-slate-800/90 rounded-xl p-3 shadow-sm border transition-all duration-500 ${isBoosted ? 'border-amber-400 ring-4 ring-amber-100 dark:ring-amber-900/30' : 'border-white dark:border-slate-700/60'}`}>
                                  <div className="relative aspect-square rounded-lg overflow-hidden bg-gray-50 dark:bg-slate-900">
                                    {img && (
                                        <Image 
                                            src={img} 
                                            alt={p.title} 
                                            fill 
                                            className="object-cover group-hover:scale-110 transition-transform duration-700" 
                                            sizes="(max-width: 768px) 50vw, 300px"
                                            placeholder="blur"
                                            blurDataURL={BLUR_PLACEHOLDERS.product}
                                            priority={index < 4}
                                        />
                                    )}
                                    {isBoosted && (
                                      <div className="absolute top-2 left-2 bg-linear-to-r from-amber-500 to-orange-500 text-white px-2 py-1 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 shadow-lg border border-white/20">
                                          <Sparkles size={10} className="animate-pulse" /> Boosté
                                      </div>
                                    )}
                                    <div className="absolute top-2 right-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md px-2 py-1 rounded text-[10px] font-black text-brand dark:text-emerald-400 shadow-sm">{new Intl.NumberFormat('fr-KM').format(p.price)} FC</div>
                                  </div>
                                  <div className="pt-3 px-1">
                                    <h3 className="font-bold text-sm truncate text-gray-800 dark:text-slate-100">{p.title}</h3>
                                    <div className="flex items-center gap-1 mt-1 text-[11px] text-gray-500 dark:text-slate-400 font-bold uppercase tracking-widest">
                                      <ShoppingBag size={10} /> {p.location_city || 'Moroni'}
                                    </div>
                                  </div>
                              </div>
                            </Link>

                            {isOwner && (
                              isBoosted && boostedUntil ? (
                                <div className="w-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 border border-amber-100 dark:border-amber-900/40">
                                  <Clock size={11} /> {Math.ceil((new Date(boostedUntil).getTime() - new Date().getTime()) / (1000 * 3600))}h rest.
                                </div>
                              ) : (
                                <Link 
                                  href={`/boost?id=${p.id}`}
                                  className="w-full flex items-center justify-center gap-1.5 bg-amber-500/10 dark:bg-amber-950/40 hover:bg-amber-500 hover:text-white text-amber-600 dark:text-amber-400 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border border-amber-200 dark:border-amber-800/40 transition-all active:scale-95 group"
                                >
                                  <Zap size={12} fill="currentColor" className="group-hover:rotate-12 transition-transform" />
                                  Booster 24h
                                </Link>
                              )
                            )}
                          </div>
                        )
                    })}
                </motion.div>
            ) : (
                <motion.div key="reviews" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                    {currentUser && currentUser.id !== profileId && (
                        <button onClick={() => setShowReviewModal(true)} className="w-full bg-white dark:bg-slate-800/90 border-2 border-dashed border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-400 font-bold py-6 rounded-4xl flex items-center justify-center gap-2 hover:border-brand/30 dark:hover:border-emerald-500/30 hover:text-brand dark:hover:text-emerald-400 transition-all">
                          <Plus size={18} /> Partager un avis
                        </button>
                    )}
                    {reviews.map(r => {
                          const reviewer = r.reviewer;
                          return (
                        <div key={r.id} className="bg-white dark:bg-slate-800/90 p-7 rounded-4xl shadow-sm border border-white dark:border-slate-700/50 space-y-4">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl overflow-hidden relative bg-gray-50 dark:bg-slate-900 shadow-inner">
                                        {reviewer?.avatar_url ? (
                                            <Image 
                                                src={reviewer.avatar_url} 
                                                alt={reviewer.full_name || "Avatar"} 
                                                fill 
                                                className="object-cover"
                                                sizes="40px"
                                                placeholder="blur"
                                                blurDataURL={BLUR_PLACEHOLDERS.thumbnail}
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-slate-600"><User size={20} /></div>
                                        )}
                                    </div>
                                    <div><p className="font-black text-sm text-gray-900 dark:text-slate-100">{reviewer?.full_name || 'Anonyme'}</p><div className="flex text-yellow-400 mt-1 gap-0.5">{[...Array(5)].map((_, i) => (<Star key={i} size={10} className={i < r.rating ? "fill-current" : "text-gray-100 dark:text-slate-700 fill-gray-100 dark:fill-slate-700"} />))}</div></div>
                                </div>
                                <span className="text-[10px] font-black text-gray-500 dark:text-slate-400 uppercase tracking-widest">{new Date(r.created_at).toLocaleDateString()}</span>
                            </div>
                            {r.comment && <div className="bg-[#F5F7F9] dark:bg-slate-800/50 p-5 rounded-3xl"><p className="text-gray-600 dark:text-slate-300 text-sm leading-relaxed">&quot;{r.comment}&quot;</p></div>}
                        </div>
                    )})}
                </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {showReviewModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-200 bg-black/40 backdrop-blur-md flex items-center justify-center p-6">
              <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[3rem] p-8 space-y-6 shadow-2xl border border-white dark:border-slate-800">
                  <div className="flex justify-between items-center"><h3 className="font-black text-xl tracking-tight dark:text-slate-100">Noter le vendeur</h3><button onClick={() => setShowReviewModal(false)} aria-label="Fermer" className="p-2 bg-gray-50 dark:bg-slate-800 rounded-full text-gray-500 dark:text-slate-400"><X size={20}/></button></div>
                  <div className="flex justify-center gap-3 py-4">{[1, 2, 3, 4, 5].map((s) => (<button key={s} onClick={() => setNewRating(s)} aria-label={`Noter ${s} étoiles`} className="transition-transform active:scale-90"><Star size={36} className={s <= newRating ? "fill-yellow-400 text-yellow-400" : "text-gray-100 dark:text-slate-800 fill-gray-100 dark:fill-slate-800"} /></button>))}</div>
                  <UiTextarea aria-label="Votre avis" placeholder="Votre avis..." rows={4} value={newComment} onChange={e => setNewComment(e.target.value)} />
                  <button onClick={handleAddReview} disabled={submittingReview} className="w-full bg-brand text-white font-black py-5 rounded-3xl shadow-xl shadow-brand/20 active:scale-95 transition">{submittingReview ? <Loader2 className="animate-spin mx-auto" /> : "Publier l'avis"}</button>
              </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
