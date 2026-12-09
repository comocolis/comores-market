'use client'

import { getSupabase, hasSessionCookie } from '@/utils/supabase/lazy'
import { useEffect, useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import ProductCard from '@/components/ProductCard'
import ThemeToggle from '@/components/ThemeToggle'
import ProPromoBanner from '@/components/ProPromoBanner'
import {
  Search, User, SlidersHorizontal, Loader2,
  LayoutGrid, Car, Home, Shirt, Smartphone, Sofa, Ticket, Utensils, Wrench, Sparkles, Briefcase
} from 'lucide-react'
import { trackSearch, trackCategoryView, trackFilterApplied } from '@/lib/analytics'
import { getOrCreateVisitorId, isReturningVisitor, trackProductClickHistory, trackSearchHistory } from '@/lib/personalization'
import type { HomepageProduct } from '@/lib/homepage-types'
import { SkeletonProductGrid } from '@/components/Skeleton'
import { EmptyStateSearchResults } from '@/components/EmptyState'
import ProductSuggestions from '@/components/ProductSuggestions'
import dynamic from 'next/dynamic'
import { UiChip } from '@/components/ui'

const FilterModal = dynamic(() => import('@/components/FilterModal'), {
  loading: () => null,
  ssr: false 
})

export type Product = HomepageProduct

const ITEMS_PER_PAGE = 20

const CATEGORIES = [
  { id: 0, label: 'Tout', icon: LayoutGrid }, 
  { id: 1, label: 'Véhicules', icon: Car }, 
  { id: 2, label: 'Immobilier', icon: Home }, 
  { id: 3, label: 'Mode', icon: Shirt }, 
  { id: 4, label: 'Tech', icon: Smartphone }, 
  { id: 5, label: 'Maison', icon: Sofa }, 
  { id: 6, label: 'Loisirs', icon: Ticket }, 
  { id: 7, label: 'Alimentation', icon: Utensils },
  { id: 8, label: 'Services', icon: Wrench }, 
  { id: 9, label: 'Beauté', icon: Sparkles }, 
  { id: 10, label: 'Emploi', icon: Briefcase },
]

const SUB_CATEGORIES: { [key: number]: string[] } = {
  1: ['Voitures', 'Motos & Scooters', 'Pièces Détachées', 'Location Véhicules', 'Camions & Poids Lourds', 'Bateaux & Nautisme', 'Engins BTP & Utilitaire', 'Vélos & Trottinettes'],
  2: ['Vente Maison', 'Vente Terrain', 'Vente Appartement', 'Location Maison', 'Location Appartement', 'Bureaux & Commerces', 'Location Vacances', 'Terrains Agricoles', 'Colocation'],
  3: ['Vêtements Homme', 'Vêtements Femme', 'Enfant & Bébé', 'Chaussures', 'Montres & Bijoux', 'Sacs & Accessoires', 'Mariage & Tradition', 'Lingerie', 'Sportswear'],
  4: ['Téléphones', 'Batteries & Pièces', 'Tablettes', 'Ordinateurs', 'TV & Home Cinéma', 'Audio & Son', 'Appareils Photo', 'Accessoires Info', 'Consoles & Jeux', 'Objets Connectés'],
  5: ['Meubles & Canapés', 'Électroménager', 'Décoration', 'Bricolage & Outils', 'Jardin & Plantes', 'Linge de maison', 'Arts de la table', 'Animaux'],
  6: ['Sports & Fitness', 'Instruments de musique', 'Livres & Papeterie', 'Jeux & Jouets', 'Voyages & Billets', 'Chasse & Pêche', 'Collections & Art'],
  7: ['Fruits & Légumes', 'Plats cuisinés', 'Épicerie', 'Boissons', 'Produits frais', 'Épices & Vanille', 'Miel & Confitures', 'Pâtisserie'],
  8: ['Cours & Formations', 'Réparations & Dépannage', 'Déménagement & Transport', 'Événements & Mariage', 'Ménage & Aide', 'Transport & Logistique', 'Couture & Retouches', 'Santé & Bien-être'],
  9: ['Parfums', 'Maquillage', 'Soins Visage & Corps', 'Coiffure & Cheveux', 'Matériel Pro Beauté', 'Onglerie', 'Hygiène & Bien-être'],
  10: ['Offres d\'emploi', 'Demandes d\'emploi', 'Services Pro', 'Stages & Alternance', 'Freelance & Prestations'],
}

const ISLANDS = ['Tout', 'Ngazidja', 'Ndzouani', 'Mwali', 'Maore']

interface HomePageClientProps {
  initialProducts: Product[]
  renderedAt: string
  initialHasMore?: boolean
}

export default function HomePageClient({ initialProducts, renderedAt, initialHasMore = false }: HomePageClientProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [loading, setLoading] = useState(false)
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [userId, setUserId] = useState<string | null>(null)
  const [visitorId, setVisitorId] = useState<string | null>(null)
  const [currentTimestamp, setCurrentTimestamp] = useState(() => new Date(renderedAt).getTime())
  
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(0)
  const [selectedSubCategory, setSelectedSubCategory] = useState('Tout')
  const [selectedIsland, setSelectedIsland] = useState('Tout')
  const [showFilters, setShowFilters] = useState(false)
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')
  const [authResolved, setAuthResolved] = useState(false)
  const [visitorReady, setVisitorReady] = useState(false)
  
  const initialFetchDoneRef = useRef(false)
  const canPersonalizeRef = useRef(false)
  const headerRef = useRef<HTMLDivElement | null>(null)
  const categoryBarRef = useRef<HTMLDivElement | null>(null)
  const subNavRef = useRef<HTMLDivElement | null>(null)

  const [showSubNav, setShowSubNav] = useState(true)
  const lastScrollYRef = useRef(0)

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      const shouldShow = !(currentScrollY > lastScrollYRef.current && currentScrollY > 200)
      lastScrollYRef.current = currentScrollY
      setShowSubNav(previous => (previous === shouldShow ? previous : shouldShow))
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setCurrentTimestamp(Date.now())
  }, [])

  useEffect(() => {
    const updateStickyOffsets = () => {
      const headerHeight = headerRef.current?.offsetHeight ?? 108
      const categoryBarHeight = categoryBarRef.current?.offsetHeight ?? 70
      const stickyOverlap = 1

      categoryBarRef.current?.style.setProperty('top', `${Math.max(headerHeight - stickyOverlap, 0)}px`)
      subNavRef.current?.style.setProperty('top', `${Math.max(headerHeight + categoryBarHeight - (stickyOverlap * 2), 0)}px`)
    }

    updateStickyOffsets()

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => updateStickyOffsets())
      : null

    if (headerRef.current && resizeObserver) {
      resizeObserver.observe(headerRef.current)
    }

    if (categoryBarRef.current && resizeObserver) {
      resizeObserver.observe(categoryBarRef.current)
    }

    window.addEventListener('resize', updateStickyOffsets)

    return () => {
      window.removeEventListener('resize', updateStickyOffsets)
      resizeObserver?.disconnect()
    }
  }, [])

  useEffect(() => {
    canPersonalizeRef.current = isReturningVisitor() || hasSessionCookie()
    setVisitorId(getOrCreateVisitorId())
    setVisitorReady(true)
  }, [])

  const fetchProducts = useCallback(async (isInitial = true, targetPage = 0, silent = false) => {
    if (isInitial) {
        if (!silent) setLoading(true)
        if (searchTerm.trim().length > 2) trackSearch(searchTerm)
        if (selectedIsland !== 'Tout' || selectedSubCategory !== 'Tout' || priceMin || priceMax) {
             const categoryLabel = CATEGORIES.find(c => c.id === selectedCategory)?.label || 'Tout';
             trackFilterApplied({ island: selectedIsland, category: categoryLabel, sub_category: selectedSubCategory, price_min: priceMin, price_max: priceMax })
        }
    } else {
      setIsFetchingMore(true)
    }

    try {
      const nextPage = targetPage
      const searchParams = new URLSearchParams({
        selectedCategory: selectedCategory.toString(),
        selectedSubCategory,
        selectedIsland,
        limit: ITEMS_PER_PAGE.toString(),
        offset: (nextPage * ITEMS_PER_PAGE).toString(),
      })

      if (searchTerm.trim()) searchParams.set('searchTerm', searchTerm.trim())
      if (priceMin) searchParams.set('priceMin', priceMin)
      if (priceMax) searchParams.set('priceMax', priceMax)
      if (visitorId) searchParams.set('visitorId', visitorId)

      let rankedProducts: Product[] = []
      let serverHasMore = false

      try {
        const response = await fetch(`/api/home-products?${searchParams.toString()}`, { cache: 'no-store' })
        const contentType = response.headers.get('content-type')
        if (response.ok && contentType && contentType.includes('application/json')) {
          const payload = await response.json()
          rankedProducts = (payload.products || []) as Product[]
          serverHasMore = Boolean(payload.hasMore)
        } else {
          // Secours automatique si l'API renvoie 404 ou non-200
          const supabase = await getSupabase()
          const offset = nextPage * ITEMS_PER_PAGE
          let q = supabase.from('products_with_details').select('id, title, price, images, location_island, location_city, is_pro, boosted_until, created_at, category_id, sub_category')
          if (selectedCategory !== 0) q = q.eq('category_id', selectedCategory)
          if (selectedSubCategory && selectedSubCategory !== 'Tout') q = q.eq('sub_category', selectedSubCategory)
          if (selectedIsland && selectedIsland !== 'Tout') q = q.eq('location_island', selectedIsland)
          if (searchTerm.trim()) q = q.ilike('title', `%${searchTerm.trim()}%`)
          if (priceMin) q = q.gte('price', parseInt(priceMin, 10))
          if (priceMax) q = q.lte('price', parseInt(priceMax, 10))

          const { data } = await q.order('created_at', { ascending: false }).range(offset, offset + ITEMS_PER_PAGE - 1)
          rankedProducts = (data || []) as Product[]
          serverHasMore = rankedProducts.length === ITEMS_PER_PAGE
        }
      } catch {
        const supabase = await getSupabase()
        const offset = nextPage * ITEMS_PER_PAGE
        let q = supabase.from('products_with_details').select('id, title, price, images, location_island, location_city, is_pro, boosted_until, created_at, category_id, sub_category')
        if (selectedCategory !== 0) q = q.eq('category_id', selectedCategory)
        if (selectedSubCategory && selectedSubCategory !== 'Tout') q = q.eq('sub_category', selectedSubCategory)
        if (selectedIsland && selectedIsland !== 'Tout') q = q.eq('location_island', selectedIsland)
        if (searchTerm.trim()) q = q.ilike('title', `%${searchTerm.trim()}%`)
        if (priceMin) q = q.gte('price', parseInt(priceMin, 10))
        if (priceMax) q = q.lte('price', parseInt(priceMax, 10))

        const { data } = await q.order('created_at', { ascending: false }).range(offset, offset + ITEMS_PER_PAGE - 1)
        rankedProducts = (data || []) as Product[]
        serverHasMore = rankedProducts.length === ITEMS_PER_PAGE
      }

      setProducts(previousProducts => isInitial ? rankedProducts : [...previousProducts, ...rankedProducts])
      setPage(nextPage)
      setHasMore(serverHasMore)

      if (searchTerm.trim().length > 1) {
        trackSearchHistory({
          query: searchTerm,
          categoryId: selectedCategory !== 0 ? selectedCategory : undefined,
          island: selectedIsland !== 'Tout' ? selectedIsland : undefined,
          resultsCount: rankedProducts.length,
          visitorId,
        })
      }
      
    } catch (error) {
      console.error('Error fetching products:', error)
      import('sonner').then(({ toast }) => toast.error('Erreur lors du chargement des produits'))
    } finally {
      setLoading(false)
      setIsFetchingMore(false)
    }
  }, [selectedCategory, selectedSubCategory, selectedIsland, searchTerm, priceMin, priceMax, visitorId])

  useEffect(() => {
    if (!visitorReady || !authResolved) return

    setPage(0)
    setHasMore(initialHasMore)

    if (!initialFetchDoneRef.current) {
      initialFetchDoneRef.current = true
      if (canPersonalizeRef.current) fetchProducts(true, 0, true)
      return
    }

    const timer = setTimeout(() => fetchProducts(true, 0), 400)
    return () => clearTimeout(timer)
  }, [selectedCategory, selectedSubCategory, selectedIsland, searchTerm, priceMin, priceMax, visitorReady, authResolved, fetchProducts, initialHasMore])

  useEffect(() => {
    if (selectedCategory !== 0) {
      const category = CATEGORIES.find(c => c.id === selectedCategory)
      trackCategoryView(category?.label || 'Inconnu', selectedCategory)
    }
  }, [selectedCategory])

  useEffect(() => {
    if (!hasSessionCookie()) {
      setAuthResolved(true)
      return
    }

    const loadUser = async () => {
      try {
        const supabase = await getSupabase()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) setUserId(user.id)
      } finally {
        setAuthResolved(true)
      }
    }
    loadUser()
  }, [])

  const handleCategorySelect = (catId: number) => {
    setSelectedCategory(catId)
    setSelectedSubCategory('Tout')
  }

  const handleViewAllListings = () => {
    setSearchTerm('')
    setSelectedCategory(0)
    setSelectedSubCategory('Tout')
    setSelectedIsland('Tout')
    setPriceMin('')
    setPriceMax('')
  }

  const currentSubCats = selectedCategory !== 0 ? SUB_CATEGORIES[selectedCategory] : []

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 pb-24 font-sans text-gray-900 dark:text-slate-100 transition-colors duration-200">
      
      {/* 1. HEADER FIXE */}
      <div ref={headerRef} className="relative bg-brand pt-safe px-4 pb-5 sticky top-0 z-50 shadow-md overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_-10%,rgb(255_255_255/0.14),transparent_45%),radial-gradient(circle_at_-5%_70%,rgb(251_191_36/0.22),transparent_40%)]" />
        <div className="relative flex justify-between items-center mb-4 pt-2">
            <h1 className="font-display text-2xl font-black tracking-tight">
                <span className="text-white">Comores</span>
                <span className="text-mustard">Market</span>
            </h1>
            <div className="flex items-center gap-2">
              <ThemeToggle className="!bg-white/25 dark:!bg-black/35 hover:!bg-white/35 dark:hover:!bg-black/45 !border-white/35 dark:!border-white/25 shadow-md backdrop-blur-md" />
              <Link
                href={userId ? `/profil?id=${userId}` : "/auth"}
                prefetch={userId ? undefined : false}
                className="flex items-center justify-center w-10 h-10 rounded-full bg-white/25 dark:bg-black/35 hover:bg-white/35 dark:hover:bg-black/45 text-white border border-white/35 dark:border-white/25 backdrop-blur-md transition shadow-md active:scale-95"
                aria-label="Mon Profil"
                title="Mon Profil"
              >
                  <User size={19} className="text-white stroke-[2.2]" />
              </Link>
            </div>
        </div>
        <div className="relative flex gap-2 rounded-3xl bg-white/10 p-2 shadow-pop backdrop-blur-md border border-white/20">
            <div className="relative flex-1">
                <input 
                    type="text" 
                    placeholder="Que cherchez-vous ?" 
                    className="w-full bg-white dark:bg-slate-800 p-3.5 pl-11 rounded-2xl text-sm font-medium outline-none shadow-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-500 dark:placeholder:text-slate-400 border border-transparent focus:border-mustard transition-all"
                    value={searchTerm} 
                    onChange={e => setSearchTerm(e.target.value)} 
                />
                <Search className="absolute left-4 top-3.5 text-gray-500 dark:text-slate-400" size={18} />
            </div>
            <button 
              onClick={() => setShowFilters(true)} 
              aria-label="Filtres"
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition border relative hover:shadow-md active:scale-95 ${(priceMin || priceMax) ? 'bg-mustard text-gray-900 border-mustard shadow-md shadow-mustard/20' : 'bg-white/20 text-white border-white/10 hover:bg-white/30'}`}
            >
                <SlidersHorizontal size={20} />
            </button>
        </div>
      </div>

      {/* 2. BARRE CATEGORIES FIXE */}
      <div ref={categoryBarRef} className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 py-3 sticky z-40 shadow-sm transition-colors duration-200">
        <div className="flex gap-2 overflow-x-auto px-4 scrollbar-hide">
            {CATEGORIES.map(cat => (
                <button 
                  key={cat.id} 
                  onClick={() => handleCategorySelect(cat.id)} 
                  className={`flex flex-col items-center gap-1.5 min-w-17.5 p-2 rounded-2xl transition active:scale-95 group hover:bg-gray-50 dark:hover:bg-slate-800/80 ${selectedCategory === cat.id ? 'bg-brand/10 dark:bg-brand/20 text-brand-700 dark:text-emerald-400 border border-brand/20' : 'text-gray-500 dark:text-slate-400'}`}
                >
                    <cat.icon size={24} strokeWidth={1.5} className={selectedCategory === cat.id ? 'text-brand dark:text-emerald-400' : 'text-gray-500 dark:text-slate-400'} />
                    <span className="text-[10px] font-bold whitespace-nowrap">{cat.label}</span>
                </button>
            ))}
        </div>
      </div>

      {/* 3. BARRE SOUS-CATEGORIES & ILES (INTELLIGENTE) */}
      <div ref={subNavRef} className={`bg-gray-50 dark:bg-slate-900/90 border-b border-gray-100 dark:border-slate-800 py-3 sticky z-30 shadow-sm transition-all duration-300 ease-in-out ${showSubNav ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'}`}>
        <div className="space-y-3">
          <div className="px-4 flex gap-2 overflow-x-auto scrollbar-hide">
            {ISLANDS.map(ile => (
              <UiChip key={ile} active={selectedIsland === ile} tone="neutral" onClick={() => setSelectedIsland(ile)}>
                {ile}
              </UiChip>
            ))}
          </div>
          
          {currentSubCats.length > 0 && (
            <div className="px-4 flex gap-2 overflow-x-auto scrollbar-hide border-t border-gray-100 dark:border-slate-800 pt-3">
               <UiChip active={selectedSubCategory === 'Tout'} onClick={() => setSelectedSubCategory('Tout')}>Tout</UiChip>
               {currentSubCats.map(sub => (
                 <UiChip key={sub} active={selectedSubCategory === sub} onClick={() => setSelectedSubCategory(sub)}>{sub}</UiChip>
               ))}
            </div>
          )}
        </div>
      </div>

      {/* BANNIÈRE PROMO PRO OFFERT POUR LES VISITEURS NON CONNECTÉS */}
      {!userId && <ProPromoBanner />}

      {/* GRID PRODUITS */}
      <div className="px-4 py-2 pb-24 mt-2">
        {loading ? (
          <SkeletonProductGrid count={12} />
        ) : products.length === 0 ? (
            <EmptyStateSearchResults onViewAll={handleViewAllListings} />
        ) : (
          <div className="grid grid-cols-2 gap-3 pb-8">
            {products.map((product, index) => {
              const isBoosted = product.boosted_until ? new Date(product.boosted_until).getTime() > currentTimestamp : false

              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  isPro={product.is_pro}
                  isBoosted={isBoosted}
                  onClick={() => trackProductClickHistory({ productId: product.id, source: 'home_feed', visitorId })}
                />
              )
            })}
          </div>
        )}

        {products.length > 0 && hasMore && (
          <div className="flex justify-center pt-2 pb-8">
            <button
              onClick={() => fetchProducts(false, page + 1)}
              disabled={loading || isFetchingMore}
              className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 font-bold py-3 px-8 rounded-full shadow-sm active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2 text-xs uppercase tracking-widest hover:bg-gray-50 dark:hover:bg-slate-700"
            >
              {isFetchingMore ? <Loader2 className="animate-spin" size={16} /> : "Voir plus d'annonces"}
            </button>
          </div>
        )}

      </div>

      {/* 4. RECOMMANDATIONS */}
      <ProductSuggestions 
        title="Pour vous" 
        icon={Sparkles}
        limit={6} 
        userId={userId} 
      />

      {showFilters && (
        <FilterModal 
          onClose={() => setShowFilters(false)} 
          priceMin={priceMin}
          setPriceMin={setPriceMin}
          priceMax={priceMax}
          setPriceMax={setPriceMax}
        />
      )}
    </div>
  )
}
