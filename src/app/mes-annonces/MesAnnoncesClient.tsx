'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import PriceTag from '@/components/PriceTag';
import { 
  Trash2, MapPin, Loader2, ArrowLeft, Pencil,
  BarChart3, AlertTriangle, ChevronRight, Sparkles, ShoppingBag,
  Zap, Clock, Search, X
} from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { EmptyStateListings } from '@/components/EmptyState'
import { UiButton } from '@/components/ui'


interface ManagedProduct {
  id: string
  title: string
  price: number
  images: string
  location_city?: string | null
  sub_category?: string | null
  boosted_until?: string | null
  created_at: string
}

export default function MesAnnoncesClient() {
  const supabase = createClient()
  const router = useRouter()
  const [products, setProducts] = useState<ManagedProduct[]>([])
  const [stats, setStats] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [now] = useState(() => Date.now())
  const [searchTerm, setSearchTerm] = useState('')

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean, productId: string | null }>({
      isOpen: false, productId: null
  })

  useEffect(() => {
    const getData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/auth'); return }

      const { data: productsData } = await supabase
        .from('products')
        .select('id, title, price, images, location_city, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      
      setProducts(productsData || [])

      const { data: statsData } = await supabase.rpc('get_my_products_stats', { uid: user.id })
      if (statsData) {
        const statsMap: Record<string, number> = {}
        statsData.forEach((s: { product_id: string; view_count: number }) => { statsMap[s.product_id] = s.view_count })
        setStats(statsMap)
      }
      setLoading(false)
    }
    getData()
  }, [supabase, router])

  const confirmDelete = (id: string) => {
      setDeleteModal({ isOpen: true, productId: id })
  }

  const handleDelete = async () => {
    const id = deleteModal.productId
    if (!id) return
    setProducts(products.filter(p => p.id !== id))
    setDeleteModal({ isOpen: false, productId: null })
    
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) {
        toast.error("Erreur lors de la suppression")
        window.location.reload()
    } else {
        toast.success("Annonce supprimée")
    }
  }

  const filteredProducts = products.filter(product => {
    if (!searchTerm.trim()) return true
    const term = searchTerm.toLowerCase().trim()
    return (
      product.title?.toLowerCase().includes(term) ||
      product.sub_category?.toLowerCase().includes(term) ||
      product.location_city?.toLowerCase().includes(term)
    )
  })

  return (
    <div className="min-h-screen bg-[#F0F2F5] dark:bg-slate-900 pb-32 font-sans text-gray-900 dark:text-slate-100 transition-colors duration-200">
      
      {/* MODALE SUPPRESSION */}
      <AnimatePresence>
        {deleteModal.isOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-md flex items-center justify-center p-6" onClick={() => setDeleteModal({ isOpen: false, productId: null })}>
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[3rem] shadow-2xl p-8 text-center border border-white dark:border-slate-800" onClick={e => e.stopPropagation()}
              >
                  <div className="bg-red-50 dark:bg-red-950/40 w-20 h-20 rounded-4xl flex items-center justify-center mx-auto mb-6 shadow-inner text-red-500">
                      <AlertTriangle size={36} />
                  </div>
                  <h3 className="font-black text-xl mb-2 tracking-tight dark:text-slate-100">Supprimer l&apos;offre ?</h3>
                  <p className="text-gray-500 dark:text-slate-400 text-sm mb-8 leading-relaxed">Cette action effacera définitivement l&apos;annonce de la plateforme.</p>
                  <div className="flex flex-col gap-3">
                      <UiButton variant="danger" onClick={handleDelete} className="w-full uppercase tracking-widest text-xs">Confirmer</UiButton>
                      <UiButton variant="secondary" onClick={() => setDeleteModal({ isOpen: false, productId: null })} className="w-full uppercase tracking-widest text-xs">Annuler</UiButton>
                  </div>
              </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* HEADER */}
      <div className="bg-brand pt-safe px-4 pb-8 sticky top-0 z-40 shadow-md rounded-b-[2.5rem]">
        <div className="flex justify-between items-center pt-2 px-2">
            <div className="flex items-center gap-3">
                <button 
                  onClick={() => router.back()} 
                  className="p-3 bg-white/20 backdrop-blur-md rounded-2xl text-white border border-white/10 active:scale-90 transition"
                  aria-label="Retour"
                >
                    <ArrowLeft size={22} />
                </button>
                <div>
                  <h1 className="text-white font-black text-2xl tracking-tight">Mes Annonces</h1>
                  <div className="flex items-center gap-1.5 opacity-60">
                      <Sparkles size={10} className="text-white" fill="currentColor" />
                      <p className="text-[10px] font-bold text-white uppercase tracking-[0.2em]">Tableau de bord</p>
                  </div>
                </div>
            </div>
            <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-2">
                <ShoppingBag size={14} className="text-white" />
                <span className="text-xs font-black text-white">{filteredProducts.length}{searchTerm ? ` / ${products.length}` : ''}</span>
            </div>
        </div>

        {/* BARRE DE RECHERCHE DANS MES ANNONCES */}
        {products.length > 0 && (
          <div className="mt-4 px-2">
            <div className="relative flex items-center w-full">
              <Search size={18} className="absolute left-4 text-white/70" aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher une annonce par titre, ville..."
                className="w-full bg-white/15 focus:bg-white/25 text-white placeholder-white/60 text-sm font-medium pl-11 pr-10 py-3 rounded-2xl border border-white/20 outline-none transition-all shadow-inner"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3.5 text-white/80 hover:text-white p-1 rounded-full bg-black/20 active:scale-90 transition"
                  aria-label="Effacer la recherche"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="p-5 space-y-5 max-w-lg mx-auto">
        {loading ? (
            <div className="flex justify-center pt-20"><Loader2 className="animate-spin text-brand dark:text-emerald-400" size={32} /></div>
        ) : products.length === 0 ? (
            <EmptyStateListings />
        ) : filteredProducts.length === 0 ? (
            <div className="text-center text-gray-500 dark:text-slate-400 pt-16">
                <Search size={40} className="mx-auto opacity-20 mb-3 text-gray-400" />
                <p className="text-sm font-bold">Aucune annonce ne correspond à &quot;{searchTerm}&quot;</p>
                <button onClick={() => setSearchTerm('')} className="mt-2 text-xs font-bold text-brand dark:text-emerald-400 underline">Effacer la recherche</button>
            </div>
        ) : (
            filteredProducts.map((product, idx) => {
                let img = null; try { img = JSON.parse(product.images)[0] } catch { img = product.images }
                const views = stats[product.id] || 0
                
                const boostUntil = product.boosted_until ? new Date(product.boosted_until).getTime() : 0;
                const isBoosted = boostUntil > now;
                const boostHoursLeft = isBoosted ? Math.ceil((boostUntil - now) / (1000 * 3600)) : 0;

                return (
                    <motion.div 
                      key={product.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
                      className={`bg-white dark:bg-slate-800/90 rounded-[2.2rem] shadow-sm border overflow-hidden group transition-all duration-500 ${isBoosted ? 'border-amber-400 ring-4 ring-amber-100/50 dark:ring-amber-900/30' : 'border-white dark:border-slate-700/60'}`}
                    >
                        <div className="p-4 flex gap-4">
                            <Link href={`/annonce/${product.id}`} className="w-24 h-24 bg-gray-50 dark:bg-slate-900 rounded-3xl relative overflow-hidden shrink-0 shadow-inner group-active:scale-95 transition-transform duration-500">
                                {img && (
                                  <Image 
                                    src={img} 
                                    alt="" 
                                    fill 
                                    className="object-cover"
                                    priority={idx < 4}
                                    sizes="96px"
                                  />
                                )}
                                {isBoosted && (
                                  <div className="absolute inset-0 bg-amber-500/10 flex items-center justify-center">
                                        <Sparkles size={24} className="text-amber-500 opacity-50 animate-pulse" />
                                  </div>
                                )}
                            </Link>

                            <div className="flex-1 min-w-0 flex flex-col py-1">
                                <Link href={`/annonce/${product.id}`}>
                                  <h3 className="font-black text-gray-900 dark:text-slate-100 text-[15px] truncate group-hover:text-brand transition tracking-tight">{product.title}</h3>
                                </Link>
                                <PriceTag 
                                  price={product.price}
                                  className="text-brand-700 dark:text-emerald-400 font-black text-lg"
                                />
                                <div className="flex items-center gap-1.5 text-[10px] text-gray-500 dark:text-slate-400 mt-auto uppercase font-black tracking-widest">
                                    <MapPin size={12} className="text-gray-400 dark:text-slate-500" aria-hidden="true" /> {product.location_city}
                                </div>
                            </div>

                            <div className="flex flex-col gap-2">
                                <Link 
                                  href={`/modifier?id=${product.id}`} 
                                  className="p-3 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 rounded-2xl hover:bg-blue-100 dark:hover:bg-blue-900/50 transition active:scale-90"
                                  aria-label="Modifier l'annonce"
                                >
                                    <Pencil size={18} />
                                </Link>
                                <button 
                                  onClick={() => confirmDelete(product.id)} 
                                  className="p-3 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 rounded-2xl hover:bg-red-100 dark:hover:bg-red-900/50 transition active:scale-90"
                                  aria-label="Supprimer l'annonce"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>

                        {/* --- SECTION BOOST --- */}
                        <div className="px-4 pb-2">
                          {isBoosted ? (
                            <div className="w-full flex items-center justify-center gap-2 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest border border-amber-100 dark:border-amber-900/40">
                                <Clock size={14} className="animate-pulse" /> 
                                Boost Actif ({boostHoursLeft}h restantes)
                            </div>
                          ) : (
                            <Link
                              href={`/boost?id=${product.id}`}
                              className="w-full flex items-center justify-center gap-2 bg-linear-to-r from-amber-400 to-amber-600 text-white py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-lg shadow-amber-500/20 active:scale-95 transition-all group"
                            >
                              <Zap size={14} fill="currentColor" className="group-hover:scale-110 transition-transform" />
                              Booster l&apos;annonce (250 FC)
                            </Link>
                          )}
                        </div>

                        {/* SECTION STATISTIQUES */}
                        <Link 
                            href={`/mes-annonces/vues?id=${product.id}`}
                            className="flex items-center justify-between bg-[#F5F7F9] dark:bg-slate-800/50 px-5 py-3.5 active:bg-gray-100 dark:active:bg-slate-800 transition mt-2"
                        >
                            <div className="flex items-center gap-3">
                                <div className="p-1.5 bg-white dark:bg-slate-700 rounded-lg shadow-sm">
                                  <BarChart3 size={14} className="text-brand dark:text-emerald-400" />
                                </div>
                                <div className="flex items-baseline gap-1.5">
                                  <span className="text-sm font-black text-gray-900 dark:text-slate-100">{views}</span>
                                  <span className="text-[10px] text-gray-500 dark:text-slate-400 uppercase font-black tracking-widest">vues</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 text-[9px] text-brand dark:text-emerald-400 font-black uppercase tracking-widest opacity-70 group-hover:opacity-100 transition">
                                Analyser <ChevronRight size={12} />
                            </div>
                        </Link>
                    </motion.div>
                )
            })
        )}
      </div>
    </div>
  )
}
