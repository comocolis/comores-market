'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { 
  ArrowLeft, User, Users, Loader2, Calendar, 
  ChevronRight, MessageCircle, ShieldCheck 
} from 'lucide-react'

export default function ProductViewersPage() {
  const supabase = createClient()
  const searchParams = useSearchParams()
  const params = { id: searchParams.get('id') }
  const router = useRouter()
  
  interface ViewerProfile {
    id: string
    full_name: string
    avatar_url: string
    city: string
    is_pro: boolean
  }
  
  interface Viewer {
    created_at: string
    profile: ViewerProfile
  }

  const [viewers, setViewers] = useState<Viewer[]>([])
  const [loading, setLoading] = useState(true)
  const [productTitle, setProductTitle] = useState('')

  useEffect(() => {
    const fetchData = async () => {
        if (!params.id) { router.replace('/mes-annonces'); return }
        // 1. Infos produit pour le titre
        const { data: prod } = await supabase.from('products').select('title').eq('id', params.id).single()
        if (prod) setProductTitle(prod.title)

        // 2. Récupérer les vues avec les profils associés
        const { data } = await supabase
            .from('product_views')
            .select(`
                created_at,
                viewer_id,
                profiles (
                    id, full_name, avatar_url, city, is_pro
                )
            `)
            .eq('product_id', params.id)
            .not('viewer_id', 'is', null)
            .order('created_at', { ascending: false })

        if (data) {
            const uniqueViewers: Viewer[] = []
            const seenIds = new Set()
            
            data.forEach((entry: { viewer_id: string, created_at: string, profiles: ViewerProfile }) => {
                if (entry.profiles && !seenIds.has(entry.viewer_id)) {
                    seenIds.add(entry.viewer_id)
                    uniqueViewers.push({
                        created_at: entry.created_at,
                        profile: entry.profiles
                    })
                }
            })
            setViewers(uniqueViewers)
        }
        setLoading(false)
    }
    fetchData()
  }, [params.id, supabase, router])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 pb-24 font-sans text-gray-900 dark:text-slate-100 transition-colors duration-200">
      {/* HEADER */}
      <div className="bg-white dark:bg-slate-800 p-4 sticky top-0 z-40 shadow-sm pt-safe flex items-center gap-3 border-b border-gray-100 dark:border-slate-700/60">
        <button onClick={() => router.back()} className="p-2 -ml-2 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-full transition" aria-label="Retour">
            <ArrowLeft size={22} />
        </button>
        <div className="min-w-0">
            <h1 className="text-lg font-bold truncate text-gray-900 dark:text-slate-100">Visiteurs intéressés</h1>
            <p className="text-[10px] text-brand dark:text-emerald-400 font-bold uppercase truncate tracking-tight">{productTitle}</p>
        </div>
      </div>

      <div className="p-4">
        {loading ? (
            <div className="flex justify-center pt-10"><Loader2 className="animate-spin text-brand dark:text-emerald-400" /></div>
        ) : viewers.length === 0 ? (
            <div className="text-center text-gray-500 dark:text-slate-400 pt-20">
                <Users size={48} className="mx-auto opacity-10 mb-4 text-gray-500 dark:text-slate-400" />
                <p className="text-sm">Aucun utilisateur connecté n&apos;a encore <br/>consulté cette annonce.</p>
            </div>
        ) : (
            <div className="space-y-3">
                <div className="flex items-center justify-between px-1 mb-4">
                    <p className="text-xs text-gray-500 dark:text-slate-400 font-bold uppercase tracking-wider">Prospects récents</p>
                    <span className="bg-brand/10 dark:bg-emerald-950/50 text-brand dark:text-emerald-400 text-[10px] px-2 py-0.5 rounded-full font-bold">{viewers.length}</span>
                </div>

                {viewers.map((entry) => (
                    <div 
                        key={entry.profile.id} 
                        className="bg-white dark:bg-slate-800 p-3 rounded-2xl flex items-center gap-3 border border-gray-100 dark:border-slate-700/60 shadow-sm hover:border-brand/30 dark:hover:border-emerald-500/30 transition group"
                    >
                        {/* CLIC SUR L'IMAGE -> PROFIL */}
                        <Link href={`/profil?id=${entry.profile.id}`} className="relative shrink-0">
                            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-slate-700 overflow-hidden relative border-2 border-white dark:border-slate-700 shadow-sm active:scale-90 transition">
                                {entry.profile.avatar_url ? (
                                    <Image src={entry.profile.avatar_url} alt="" fill className="object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-500 dark:text-slate-400"><User size={20} /></div>
                                )}
                            </div>
                            {entry.profile.is_pro && (
                                <div className="absolute -bottom-0.5 -right-0.5 bg-white dark:bg-slate-800 rounded-full p-0.5 shadow-sm">
                                    <ShieldCheck size={12} className="text-brand dark:text-emerald-400 fill-brand/10 dark:fill-emerald-400/10" />
                                </div>
                            )}
                        </Link>

                        {/* INFOS VISITEUR */}
                        <Link href={`/profil?id=${entry.profile.id}`} className="flex-1 min-w-0">
                            <h3 className="font-bold text-sm truncate text-gray-900 dark:text-slate-100 group-hover:text-brand dark:group-hover:text-emerald-400 transition">
                                {entry.profile.full_name}
                            </h3>
                            <div className="flex items-center gap-2 text-[10px] text-gray-500 dark:text-slate-400 font-medium">
                                <span className="truncate">{entry.profile.city || 'Comores'}</span>
                                <span>•</span>
                                <span className="flex items-center gap-0.5"><Calendar size={10}/> {new Date(entry.created_at).toLocaleDateString()}</span>
                            </div>
                        </Link>

                        {/* ACTIONS : MESSAGE OU VOIR PROFIL */}
                        <div className="flex items-center gap-2">
                            <Link 
                                href={`/messages?user=${entry.profile.id}&product=${params.id}`}
                                className="p-2.5 bg-brand text-white rounded-xl shadow-lg shadow-brand/20 active:scale-90 transition"
                                title="Contacter"
                            >
                                <MessageCircle size={18} />
                            </Link>
                            <Link href={`/profil?id=${entry.profile.id}`} className="p-2 text-gray-300 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 transition">
                                <ChevronRight size={18} />
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>

      {/* PETIT CONSEIL */}
      {!loading && viewers.length > 0 && (
          <div className="mx-4 mt-6 p-4 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-100 dark:border-blue-900/50 flex gap-3">
              <div className="text-blue-500 dark:text-blue-400 shrink-0"><MessageCircle size={20} /></div>
              <p className="text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed font-medium">
                  <strong>Conseil :</strong> N&apos;hésitez pas à envoyer un message de courtoisie pour savoir si le visiteur a besoin d&apos;informations complémentaires sur votre annonce.
              </p>
          </div>
      )}
    </div>
  )
}
