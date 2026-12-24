'use client'

import type { User as SupabaseUser } from '@supabase/supabase-js'
import type { LucideIcon } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useRef, TouchEvent, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { 
  MapPin, ArrowLeft, Send, Heart, Loader2, 
  User, ChevronRight, Share2, Flag, ChevronLeft, ChevronRight as ChevronRightIcon,
  X, Crown, Sparkles, MessageCircle, Clock,
  AlertTriangle, ShieldCheck,
  Grid, Camera, Car, CheckCircle,
  Calendar, Gauge, Fuel, Layers, Truck, Anchor, Ruler, Wrench, Maximize, Home, Shirt, Type, Gem, HardDrive, Zap, Music, Book, Plane, DollarSign, GraduationCap, MapPin as MapPinIcon, Star, Briefcase, Lock, Scissors
} from 'lucide-react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch"
import { formatDistanceToNow } from '@/utils/dateUtils'
import { UiButton } from '@/components/ui'
import { shareLink } from '@/utils/share'
import PriceTag from '@/components/PriceTag';
import { 
  trackProductView, 
  trackAddToFavorites, 
  trackMessageSent, 
  trackEvent 
} from '@/lib/analytics'
import { getOrCreateVisitorId, trackProductClickHistory } from '@/lib/personalization'

const WHATSAPP_PATH = "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"

function WhatsAppIcon({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className="shrink-0" aria-hidden="true">
      <path d={WHATSAPP_PATH} />
    </svg>
  )
}

const cleanDescription = (value: string) => value.replace(/^[\s"”]+|[\s"”]+$/g, '').trim()

const ICON_MAP: Record<string, LucideIcon> = {
    'Année': Calendar,
    'Kilométrage': Gauge,
    'Carburant': Fuel,
    'Boîte': Layers,
    'Cylindrée (cc)': Zap,
    'Tonnage': Truck,
    'Type': Anchor, 
    'Longueur (m)': Ruler,
    'État': Sparkles,
    'Compatible avec': Wrench,
    'Surface (m²)': Maximize,
    'Pièces': Home,
    'Papier/Titre': ShieldCheck,
    'Accès Voiture': Truck,
    'Chambres': Home,
    'Meublé': Layers,
    'Paiement': Calendar,
    'Emplacement': MapPinIcon,
    'Pointure': Ruler,
    'Marque': Type, 
    'Taille': Shirt,
    'Matière': Gem, 
    'Stockage': HardDrive,
    'Processeur': Zap,
    'RAM': Layers,
    'Plateforme': Zap,
    'Conso': Zap,
    'Instrument': Music,
    'Genre': Book,
    'Langue': Type,
    'Destination': Plane,
    'Départ prévu': Calendar,
    'Origine': MapPinIcon,
    'Vendu par': DollarSign,
    'Dispo': Clock,
    'Conservation': Lock,
    'Niveau': GraduationCap,
    'Format': Layers,
    'Spécialité': Wrench,
    'Déplacement': Truck,
    'Authenticité': ShieldCheck,
    'Service': Scissors,
    'Lieu': Home,
    'Contrat': Briefcase,
    'Secteur': Layers,
    'Expérience': Star,
    'Diplôme': GraduationCap
};

const getOptimizedImage = (url: string | null, width = 800) => {
  if (!url || url === 'undefined' || url === 'null' || url.trim() === '') {
    return '/placeholder.webp';
  }
  return url;
};

declare global {
  interface Window {
    gtag_report_conversion?: (url?: string) => boolean;
  }
}

function parseProductImages(raw: unknown): string[] {
  if (!raw || typeof raw !== 'string') return []
  try {
    const imgs = JSON.parse(raw)
    return Array.isArray(imgs) ? imgs : [raw]
  } catch {
    return typeof raw === 'string' && raw.trim() ? [raw] : []
  }
}

interface SellerProfile {
  full_name?: string | null
  avatar_url?: string | null
  is_pro?: boolean | null
  subscription_end_date?: string | null
  phone_number?: string | null
}

interface ListingProduct {
  id: string
  title: string
  price: number
  images: string | null
  description?: string | null
  location_island?: string | null
  location_city?: string | null
  created_at: string
  user_id?: string | null
  whatsapp_number?: string | null
  category_id?: number | string | null
  sub_category?: string | null
  boosted_until?: string | null
  profiles?: SellerProfile | SellerProfile[] | null
}

interface AnnonceClientProps {
  productId: string
  initialProduct?: ListingProduct | null
}

export default function AnnonceClient({ productId, initialProduct = null }: AnnonceClientProps) {
  const supabase = createClient()
  const router = useRouter()
  const id = productId
  
  const [product, setProduct] = useState<ListingProduct | null>(initialProduct)
  const [loading, setLoading] = useState(!initialProduct && Boolean(productId))
  const [currentUser, setCurrentUser] = useState<SupabaseUser | null>(null)
  
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [showReportModal, setShowReportModal] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reporting, setReporting] = useState(false)
  
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const images = parseProductImages(product?.images)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [suggestedProducts, setSuggestedProducts] = useState<ListingProduct[]>([])
  
  const [touchStart, setTouchStart] = useState(0)
  const [touchEnd, setTouchEnd] = useState(0)
  const minSwipeDistance = 50 
  const viewLogged = useRef(false)

  const descriptionParts = product?.description?.split('--- ✨ CARACTÉRISTIQUES ---') || []
  const mainDescription = descriptionParts[0]?.trim() || ''
  const rawSpecs = descriptionParts.length > 1 ? descriptionParts[1].trim() : null
  
  const specsList: string[][] = rawSpecs
    ? rawSpecs.split('\n').filter((line: string) => line.trim() !== '').map((line: string) => {
        const parts = line.replace('• ', '').split(' : ');
        return parts.length === 2 ? parts : null;
    }).filter((item: string[] | null): item is string[] => item !== null)
    : []

  const getData = useCallback(async () => {
    if (!id) return null
    const { data: { user } } = await supabase.auth.getUser()
    const { data: favs } = user
      ? await supabase.from('favorites').select('product_id').eq('user_id', user.id)
      : { data: [] }
    if (initialProduct) return { user, favs, product: initialProduct }
    const { data: productData, error } = await supabase
      .from('products')
      .select(`id, title, price, description, images, location_island, location_city, created_at, user_id, whatsapp_number, category_id, sub_category, profiles(full_name, avatar_url, is_pro, subscription_end_date, phone_number)`)
      .eq('id', id)
      .single()
    if (error) console.error("Product fetch error:", error)
    return { user, favs, product: productData as unknown as ListingProduct | null }
  }, [supabase, id, initialProduct])

  useEffect(() => {
    let cancelled = false
    getData().then(result => {
      if (!result || cancelled) return
      setCurrentUser(result.user)
      setFavorites(new Set((result.favs || []).map((f: { product_id: string }) => f.product_id)))
      setProduct(result.product)
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [getData])

  useEffect(() => {
    const logView = async () => {
        if (viewLogged.current || !product) return
        viewLogged.current = true
        const visitorId = getOrCreateVisitorId()
        
        if (currentUser?.id !== product.user_id) {
            await supabase.from('product_views').insert({ product_id: product.id, viewer_id: currentUser?.id || null })
            trackProductClickHistory({ productId: product.id, source: 'product_page_view', visitorId })
        }

        trackProductView(
            product.id,
            product.title,
            product.price,
            product.sub_category || 'Autre'
        )
    }
    logView()
  }, [product, currentUser, supabase])

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!product) return

      const { data: allProducts } = await supabase
        .from('products')
        .select('id, title, price, images, location_island, location_city, sub_category, created_at')
        .neq('id', product.id) 
        .limit(50) 

      if (!allProducts) return

      const scoredProducts = (allProducts as ListingProduct[]).map((p) => {
        let score = 0
        if (p.sub_category === product.sub_category) score += 50
        const priceRangeLow = product.price * 0.7
        const priceRangeHigh = product.price * 1.3
        if (p.price >= priceRangeLow && p.price <= priceRangeHigh) score += 30
        if (p.location_island === product.location_island) score += 15
        const isBoosted = p.boosted_until && new Date(p.boosted_until) > new Date()
        if (isBoosted) score += 10
        const daysSinceCreation = (Date.now() - new Date(p.created_at).getTime()) / (1000 * 60 * 60 * 24)
        if (daysSinceCreation < 7) score += 5

        return { ...p, similarityScore: score }
      })

      const topSuggestions = scoredProducts
        .sort((a, b) => b.similarityScore - a.similarityScore)
        .slice(0, 6)

      setSuggestedProducts(topSuggestions)
    }

    fetchSuggestions()
  }, [product, supabase])

  const submitReport = async () => {
    if (!currentUser || !product) return
    if (!reportReason.trim()) return toast.error("Veuillez indiquer un motif.")
    setReporting(true)
    const { error } = await supabase.from('reports').insert({
        reporter_id: currentUser.id,
        product_id: product.id,
        reason: reportReason
    })
    if (error) toast.error("Erreur")
    else {
        toast.success("Signalement envoyé")
        setShowReportModal(false)
        setReportReason('')
    }
    setReporting(false)
  }

  const nextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (lightboxIndex !== null) setLightboxIndex((prev) => (prev !== null ? (prev + 1) % images.length : 0))
    else setSelectedImageIndex((prev) => (prev + 1) % images.length)
  }

  const prevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (lightboxIndex !== null) setLightboxIndex((prev) => (prev !== null ? (prev - 1 + images.length) % images.length : 0))
    else setSelectedImageIndex((prev) => (prev - 1 + images.length) % images.length)
  }

  const onTouchStart = (e: TouchEvent) => { setTouchEnd(0); setTouchStart(e.targetTouches[0].clientX) }
  const onTouchMove = (e: TouchEvent) => { setTouchEnd(e.targetTouches[0].clientX) }
  const onTouchEndAction = () => {
    if (!touchStart || !touchEnd) return
    const distance = touchStart - touchEnd
    if (distance > minSwipeDistance && images.length > 1) nextImage()
    if (distance < -minSwipeDistance && images.length > 1) prevImage()
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser) return router.push('/auth')
    if (!product || !message.trim()) return
    setSending(true)
    const { error } = await supabase.from('messages').insert({
        content: message, 
        sender_id: currentUser.id, 
        receiver_id: product.user_id, 
        product_id: product.id
    })
    if (error) toast.error("Erreur")
    else { 
        toast.success("Message envoyé !"); 
        setMessage('');
        trackMessageSent('internal_chat', product.id, 'text');
    }
    setSending(false)
  }

  const toggleFavorite = async () => {
    if (!product) return
    if (!currentUser) return router.push('/auth')
    const id = product.id
    if (favorites.has(id)) {
        await supabase.from('favorites').delete().match({ user_id: currentUser.id, product_id: id })
        const newFav = new Set(favorites); newFav.delete(id); setFavorites(newFav)
        toast.info("Retiré des favoris")
    } else {
        await supabase.from('favorites').insert({ user_id: currentUser.id, product_id: id })
        setFavorites(new Set([...favorites, id]))
        toast.success("Ajouté aux favoris")
        trackAddToFavorites(product.id, product.title, product.price)
    }
  }

  const handleShare = async () => {
    if (!product) return
    const result = await shareLink(product.title, window.location.href)
    if (result === 'copied') toast.success("Lien copié !")
    else if (result === 'failed') toast.error("Impossible de partager le lien")
  }

  const handleWhatsAppClick = () => {
    if (!product) return
    const contactPhone = product.whatsapp_number || seller?.phone_number;

    if (!contactPhone) {
      toast.error("Numéro WhatsApp indisponible")
      return
    }
    
    if (typeof window !== 'undefined' && window.gtag_report_conversion) {
      window.gtag_report_conversion();
    }

    trackEvent('contact_whatsapp', {
        listing_id: product.id,
        listing_title: product.title,
        seller_id: product.user_id
    });

    const phone = contactPhone.replace(/\D/g, '')
    const currentUrl = window.location.href;
    const formattedPrice = new Intl.NumberFormat('fr-KM').format(product.price);
    
    let messageBody = `Salam ! Je suis intéressé par votre annonce *${product.title}* à ${formattedPrice} FC sur Comores Market.\n\n`;
    messageBody += `Est-ce toujours disponible ?\n\n`;
    messageBody += `Lien de l'annonce : ${currentUrl}`;

    const text = encodeURIComponent(messageBody);
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank')
  }

  const scrollToContactForm = () => {
    const form = document.getElementById('contact-form')
    if (!form) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' })
    form.querySelector('textarea')?.focus({ preventScroll: true })
  }

  if (loading) return <div className="min-h-dvh flex items-center justify-center bg-[#F8FAFC] dark:bg-slate-900"><Loader2 className="animate-spin text-brand" size={40} /></div>
  if (!product) return <div className="min-h-dvh flex items-center justify-center text-gray-500 dark:text-slate-400 bg-[#F8FAFC] dark:bg-slate-900">Annonce introuvable ou chargement...</div>

  const isOwner = currentUser?.id === product.user_id
  const description = cleanDescription(mainDescription)
  const locationLabel = [product.location_city, product.location_island].filter(Boolean).join(', ')
  const isFav = favorites.has(product.id)
  const seller = Array.isArray(product.profiles) ? product.profiles[0] : product.profiles;
  const contactPhone = (product.whatsapp_number || seller?.phone_number || '').trim()
  
  const daysRemaining = seller?.subscription_end_date 
    ? Math.ceil((new Date(seller.subscription_end_date).getTime() - new Date().getTime()) / (1000 * 3600 * 24))
    : 0;
  const isProActive = seller?.is_pro && daysRemaining > 0;
  const isBoosted = product.boosted_until && new Date(product.boosted_until) > new Date();
  const normalizeSpecLabel = (label: string) => label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const isDeliveryLabel = (label: string) => /^(delai de livraison|remise \/ livraison)$/.test(normalizeSpecLabel(label))
  const isRealEstate = String(product.category_id) === '2' || ['Vente Maison', 'Vente Terrain', 'Vente Appartement', 'Location Maison', 'Location Appartement', 'Bureaux & Commerces', 'Location Vacances', 'Terrains Agricoles', 'Colocation'].includes(product.sub_category || '')
  const deliveryPriority = ['delai de livraison', 'remise / livraison']
  const priorities: Record<string, string[]> = {
    '1': product.sub_category === 'Pièces Détachées' ? [...deliveryPriority, 'disponibilite', 'etat'] : ['disponibilite', 'etat', ...deliveryPriority],
    '2': ['disponibilite'],
    '3': [...deliveryPriority, 'etat', 'disponibilite'],
    '4': [...deliveryPriority, 'etat', 'disponibilite'],
    '5': [...deliveryPriority, 'etat', 'disponibilite'],
    '6': product.sub_category === 'Voyages & Billets' ? ['disponibilite', ...deliveryPriority] : [...deliveryPriority, 'etat', 'disponibilite'],
    '7': [...deliveryPriority, 'disponibilite', 'conservation'],
    '8': ['disponibilite', 'mode de prestation'],
    '9': ['Coiffure & Cheveux', 'Onglerie', 'Soins Visage & Corps'].includes(product.sub_category || '') ? ['disponibilite', 'mode de prestation'] : [...deliveryPriority, 'disponibilite', 'etat'],
    '10': ['contrat', 'mode de prestation', 'experience'],
  }
  const preferred = priorities[String(product.category_id)] || ['disponibilite', ...deliveryPriority, 'etat', 'contrat']
  const highlightedSpec = preferred
    .filter(label => !isRealEstate || !isDeliveryLabel(label))
    .map(label => specsList.find(([key, value]) => normalizeSpecLabel(key) === label && Boolean(value)))
    .find(Boolean)
  const HighlightIcon = highlightedSpec && normalizeSpecLabel(highlightedSpec[0]) === 'disponibilite' ? Calendar
    : highlightedSpec && isDeliveryLabel(highlightedSpec[0]) ? Truck : Sparkles

  return (
    <div className="min-h-dvh bg-[#F8FAFC] dark:bg-slate-900 pb-12 font-sans text-gray-900 dark:text-slate-100 overflow-x-hidden flex flex-col relative transition-colors duration-200">
      
      {/* HEADER ACTIONS */}
      <div className="sticky top-0 w-full h-0 overflow-visible z-10 pointer-events-none">
          <div className="p-4 pt-safe flex justify-between items-center w-full">
            <button 
                onClick={() => router.back()}
                aria-label="Retour"
                className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md rounded-full text-brand dark:text-emerald-400 shadow-lg border border-white dark:border-slate-700 active:scale-90 transition pointer-events-auto"
            >
                <ArrowLeft size={22} strokeWidth={2.5} />
            </button>
            <div className="flex gap-2 pointer-events-auto">
                <button onClick={handleShare} aria-label="Partager" className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md rounded-full text-brand dark:text-emerald-400 shadow-lg border border-white dark:border-slate-700 active:scale-90 transition">
                    <Share2 size={20} strokeWidth={2.5} />
                </button>
                <button onClick={toggleFavorite} aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"} className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md rounded-full text-brand dark:text-emerald-400 shadow-lg border border-white dark:border-slate-700 active:scale-90 transition">
                    <Heart size={20} strokeWidth={2.5} className={isFav ? "fill-brand text-brand dark:fill-emerald-400 dark:text-emerald-400" : ""} />
                </button>
                <button onClick={() => setShowReportModal(true)} aria-label="Signaler l'annonce" className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md rounded-full text-red-500 shadow-lg border border-white dark:border-slate-700 active:scale-90 transition">
                    <Flag size={20} strokeWidth={2.5} />
                </button>
            </div>
          </div>
      </div>

      {/* GALERIE PHOTO */}
      <div className="relative w-full h-[55vh] bg-gray-900 group cursor-pointer shadow-inner" onClick={() => setLightboxIndex(selectedImageIndex)}>
        <Image 
          src={getOptimizedImage(images[selectedImageIndex], 1000)} 
          alt={product.title} 
          fill 
          className="object-cover opacity-90 transition duration-700"
          priority={true} 
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 800px"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent" />
        
        <div className="absolute bottom-16 left-6 flex gap-2">
            {isBoosted && <span className="bg-amber-500 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase shadow-lg flex items-center gap-1"><Sparkles size={10} /> Sponsorisé</span>}
            <span className="bg-black/60 backdrop-blur text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-lg flex items-center gap-1">
                <Camera size={10} /> {selectedImageIndex + 1}/{images.length}
            </span>
        </div>

        <div className="absolute bottom-12 left-0 w-full flex justify-center gap-2 px-6 overflow-x-auto scrollbar-hide">
            {images.map((img: string, i: number) => (
                <button key={i} onClick={(e) => { e.stopPropagation(); setSelectedImageIndex(i) }}
                  aria-label={`Voir l'image ${i + 1}`}
                  className={`w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition-all duration-300 ${selectedImageIndex === i ? 'border-brand scale-110 shadow-xl' : 'border-white/40 opacity-50'}`}>
                    <Image 
                        src={getOptimizedImage(img, 150)} 
                        alt="" 
                        width={48} 
                        height={48} 
                        className="object-cover w-full h-full"
                        sizes="48px"
                    />
                </button>
            ))}
        </div>
      </div>

      {/* CONTENU INFO */}
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="px-6 py-10 -mt-10 bg-white dark:bg-slate-900 rounded-t-4xl relative z-10 min-h-screen shadow-sm border-t border-white dark:border-slate-800 transition-colors duration-200">
        <div className="max-w-2xl mx-auto">
            
            {isBoosted && (
              <div className="inline-flex items-center gap-2 bg-amber-500 text-white px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest mb-6 shadow-xl shadow-amber-500/20">
                <Sparkles size={14} fill="currentColor" /> Vedette Elite
              </div>
            )}

            <div className="flex justify-between items-start mb-8 gap-4">
                <div className="flex-1">
                    <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100 leading-snug mb-2 tracking-tight flex items-center gap-2">
                        {product.title} 
                        {isProActive && <Crown size={20} className="text-amber-500 fill-amber-500" />}
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                        <div className="bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-gray-200 dark:border-slate-700">
                            {product.sub_category || "Divers"}
                        </div>
                        <div className="flex items-center gap-1.5 text-gray-500 dark:text-slate-400 text-[10px] font-black tracking-widest">
                            <MapPin size={12} className="text-brand dark:text-emerald-400" aria-hidden="true" /> {locationLabel}
                        </div>
                    </div>
                </div>
                <div className="text-right shrink-0">
                    <PriceTag 
                      price={product.price}
                      className="text-2xl font-black text-brand-700 dark:text-emerald-400 tracking-tighter"
                    />
                    <div className="flex items-center justify-end gap-1 text-[10px] text-gray-500 dark:text-slate-400 font-bold uppercase mt-1 tracking-tight">
                        <Clock size={10} /> <span suppressHydrationWarning>{formatDistanceToNow(new Date(product.created_at), { addSuffix: true })}</span>
                    </div>
                </div>
            </div>

            {/* PROFIL VENDEUR */}
            <div className="flex flex-col gap-4 mb-8">
              <Link href={`/profil?id=${product.user_id}`} className="bg-gray-50 dark:bg-slate-800/80 p-4 rounded-3xl border border-gray-100 dark:border-slate-700/60 flex items-center justify-between active:scale-[0.98] transition shadow-sm">
                  <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center overflow-hidden relative border-2 border-white dark:border-slate-700 shadow-md bg-white dark:bg-slate-800">
                          {seller?.avatar_url ? (
                            <Image 
                                src={getOptimizedImage(seller.avatar_url, 200)} 
                                alt="" 
                                fill 
                                className="object-cover" 
                                sizes="64px"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-slate-600"><User size={24} /></div>
                          )}
                      </div>
                      <div>
                          <p className="font-black text-gray-900 dark:text-slate-100 text-sm tracking-tight flex items-center gap-1.5">
                            {seller?.full_name || "Utilisateur"} 
                            {isProActive && <ShieldCheck size={16} className="text-brand dark:text-emerald-400 fill-brand/10" />}
                          </p>
                          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-500 dark:text-slate-400 mt-0.5">{isProActive ? 'Compte Pro' : 'Particulier'}</p>
                      </div>
                  </div>
                  <div className="bg-white dark:bg-slate-700 p-3 rounded-2xl text-brand dark:text-emerald-400 shadow-sm border border-gray-100 dark:border-slate-600"><ChevronRight size={20} /></div>
              </Link>
            </div>

            {highlightedSpec && (
              <div className="bg-emerald-50/80 dark:bg-emerald-950/40 p-4 rounded-3xl border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-4 mb-8 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0"><HighlightIcon size={22} /></div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">{highlightedSpec[0]}</p>
                  <p className="text-sm font-extrabold text-emerald-950 dark:text-emerald-200 mt-0.5">{highlightedSpec[1]}</p>
                </div>
              </div>
            )}

            {/* FICHE TECHNIQUE DISTRIAUTO STYLE */}
            {specsList.length > 0 && (() => {
                const compatibilitySpec = specsList.find((spec: string[]) => spec[0].toLowerCase().includes('compatib'))
                const oemSpec = specsList.find((spec: string[]) => spec[0].toLowerCase().includes('oem'))
                const regularSpecs = specsList.filter((spec: string[]) => !spec[0].toLowerCase().includes('compatib') && !spec[0].toLowerCase().includes('oem') && spec !== highlightedSpec && !(isRealEstate && isDeliveryLabel(spec[0])))

                return (
                  <>
                    {/* CARTES FICHE TECHNIQUE */}
                    {regularSpecs.length > 0 && (
                      <div className="bg-[#F8FAFC] dark:bg-slate-800/50 p-5 rounded-3xl border border-gray-100 dark:border-slate-700/50 mb-6">
                          <h2 className="font-black text-[10px] uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400 mb-4 flex items-center gap-2">
                              <Grid size={14} /> Fiche Technique
                          </h2>
                          <div className="grid grid-cols-2 gap-3">
                              {regularSpecs.map(([label, value]: string[], i: number) => {
                                  if(!value) return null;
                                  const IconComponent = ICON_MAP[label] || Sparkles;
                                  const labelLower = label.toLowerCase();
                                  const isLong = value.length > 25 || labelLower.includes('spécification') || labelLower.includes('complémentaire');
                                  const colClass = isLong ? 'col-span-2' : 'col-span-1';

                                  return (
                                      <div key={i} className={`${colClass} bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-white dark:border-slate-700/50 flex flex-col relative overflow-hidden`}>
                                          <IconComponent className="absolute -right-2 -bottom-2 text-gray-50 dark:text-slate-700 opacity-20 rotate-[-15deg]" size={40} />
                                          <span className="text-[9px] font-bold text-gray-500 dark:text-slate-400 uppercase mb-1.5 flex items-center gap-1.5">
                                              {label}
                                          </span>
                                          <span className="text-sm font-bold text-gray-900 dark:text-slate-100 leading-snug wrap-break-word relative z-10">{value}</span>
                                      </div>
                                  )
                              })}
                          </div>
                      </div>
                    )}

                    {/* VÉHICULES COMPATIBLES (STYLE DISTRIAUTO ADAPTÉ) */}
                    {compatibilitySpec && (
                      <div className="bg-white dark:bg-slate-800/90 rounded-3xl border border-gray-100 dark:border-slate-700/60 p-5 mb-6 shadow-sm">
                        <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-900 dark:text-slate-100 mb-3 pb-3 border-b border-gray-100 dark:border-slate-700/60 flex items-center gap-2">
                          <Car size={18} className="text-emerald-600 dark:text-emerald-400" /> Véhicules compatibles
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {compatibilitySpec[1].split(/[;,\n]+/).map((car: string, idx: number) => (
                            car.trim() ? (
                              <div key={idx} className="bg-gray-50 dark:bg-slate-900/80 px-3.5 py-2.5 rounded-2xl border border-gray-100 dark:border-slate-700/50 flex items-start gap-2.5 shadow-2xs text-xs font-bold text-gray-800 dark:text-slate-200">
                                <CheckCircle size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                <span className="leading-snug">{car.trim()}</span>
                              </div>
                            ) : null
                          ))}
                        </div>
                      </div>
                    )}

                    {/* NUMÉRO OEM (STYLE DISTRIAUTO ADAPTÉ) */}
                    {oemSpec && (
                      <div className="bg-white dark:bg-slate-800/90 rounded-3xl border border-gray-100 dark:border-slate-700/60 p-5 mb-8 shadow-sm">
                        <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-900 dark:text-slate-100 mb-1.5 pb-2 border-b border-gray-100 dark:border-slate-700/60 flex items-center gap-2">
                          <ShieldCheck size={18} className="text-brand dark:text-emerald-400" /> Numéro OEM
                        </h2>
                        <p className="text-xs font-medium text-gray-500 dark:text-slate-400 mb-3.5">
                          Pièce équivalente à ces références constructeurs :
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {oemSpec[1].split(/[;,\n]+/).map((ref: string, idx: number) => (
                            ref.trim() ? (
                              <span key={idx} className="bg-gray-50 dark:bg-slate-900/90 px-3.5 py-2 rounded-xl border border-gray-200/80 dark:border-slate-700/60 text-xs font-mono font-black text-gray-800 dark:text-slate-200 shadow-2xs flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand dark:bg-emerald-400 shrink-0" />
                                {ref.trim()}
                              </span>
                            ) : null
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )
            })()}

            {description && (
                <div className="mb-10">
                    <h2 className="text-[10px] font-black text-gray-500 dark:text-slate-400 uppercase tracking-[0.2em] mb-3">Description</h2>
                    <p className="text-gray-700 dark:text-slate-300 text-[15px] leading-relaxed whitespace-pre-line border-l-4 border-brand-100 dark:border-brand-900 pl-4">
                      {description}
                    </p>
                </div>
            )}

            {!isOwner && (
                <div className="space-y-4 pb-24">
                    <div id="contact-form" className="bg-gray-50 dark:bg-slate-800/80 p-5 rounded-3xl border border-gray-100 dark:border-slate-700/50 scroll-mt-24">
                        <h4 className="text-[9px] font-black text-gray-500 dark:text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><MessageCircle size={14} className="text-brand dark:text-emerald-400" /> Contacter en privé</h4>
                        <form onSubmit={handleSendMessage} className="relative">
                            <textarea className="w-full bg-white dark:bg-slate-800 border-none rounded-2xl p-5 text-sm font-medium focus:ring-4 focus:ring-brand/5 outline-none pr-16 transition-all min-h-25 resize-none shadow-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500" aria-label="Votre message au vendeur" placeholder="Bonjour, cette annonce est-elle toujours disponible ?" value={message} onChange={(e) => setMessage(e.target.value)} />
                            <button type="submit" disabled={sending || !message.trim()} className="absolute right-4 bottom-4 bg-brand text-white p-3.5 rounded-xl shadow-lg active:scale-90 transition disabled:opacity-30">
                                {sending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* SUGGESTIONS INTELLIGENTES */}
            {suggestedProducts.length > 0 && (
                <div className="mt-12 mb-8">
                    <h2 className="font-black text-[10px] uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400 mb-6 flex items-center gap-2">
                        <Sparkles size={14} className="text-brand dark:text-emerald-400" /> Annonces similaires
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                        {suggestedProducts.map((suggested) => {
                            let img = null
                            try { img = JSON.parse(suggested.images || "" )[0] } catch {}
                            const isBoosted = suggested.boosted_until && new Date(suggested.boosted_until) > new Date()
                            
                            return (
                                <Link 
                                    key={suggested.id} 
                                    href={`/annonce/${suggested.id}`} 
                                    className="bg-white dark:bg-slate-800/90 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-slate-700/50 hover:shadow-md active:scale-[0.98] transition-all"
                                >
                                    <div className="relative w-full aspect-square bg-gray-100 dark:bg-slate-900">
                                        {img && (
                                            <Image 
                                                src={img} 
                                                alt={suggested.title} 
                                                fill 
                                                className="object-cover"
                                                sizes="50vw"
                                            />
                                        )}
                                        {isBoosted && (
                                            <div className="absolute top-2 left-2 bg-amber-500 text-white text-[8px] font-black px-2 py-1 rounded-lg shadow-lg flex items-center gap-1">
                                                <Sparkles size={8} /> VEDETTE
                                            </div>
                                        )}
                                        <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-md text-white text-[8px] px-1.5 py-0.5 rounded font-bold uppercase">
                                            {suggested.location_island}
                                        </div>
                                    </div>
                                    <div className="p-3">
                                        <h3 className="font-bold text-xs text-gray-900 dark:text-slate-100 truncate mb-1">{suggested.title}</h3>
                                        <PriceTag 
                                          price={suggested.price}
                                          className="text-sm font-black text-brand dark:text-emerald-400"
                                        />
                                        <p className="text-[9px] text-gray-500 dark:text-slate-400 font-bold uppercase mt-1 flex items-center gap-1">
                                            <MapPin size={8} /> {suggested.location_city}
                                        </p>
                                    </div>
                                </Link>
                            )
                        })}
                    </div>
                </div>
            )}

        </div>
      </motion.div>

      {/* BARRE DE CONTACT COLLANTE */}
      {!isOwner && (
        <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-full max-w-120 -translate-x-1/2 border-t border-gray-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 py-3 shadow-[0_-8px_24px_-12px_rgba(16,24,40,0.25)] backdrop-blur-md transition-colors duration-200">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:text-slate-400">{product.title}</p>
              <p className="text-lg font-black leading-tight text-brand-700 dark:text-emerald-400">{new Intl.NumberFormat('fr-KM').format(product.price)} FC</p>
            </div>
            {isProActive && contactPhone ? (
              <>
                <UiButton variant="secondary" size="md" onClick={scrollToContactForm} aria-label="Écrire un message au vendeur" className="px-4!">
                  <MessageCircle size={20} aria-hidden="true" />
                </UiButton>
                <UiButton onClick={handleWhatsAppClick} className="px-5!">
                  <WhatsAppIcon /> WhatsApp
                </UiButton>
              </>
            ) : (
              <UiButton onClick={scrollToContactForm} className="px-6!">
                <MessageCircle size={18} aria-hidden="true" /> Écrire au vendeur
              </UiButton>
            )}
          </div>
        </div>
      )}

      {/* LIGHTBOX & MODAL */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <div 
            className="fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-120 z-1000 bg-black animate-in fade-in flex justify-center"
            onTouchStart={onTouchStart} 
            onTouchMove={onTouchMove} 
            onTouchEnd={onTouchEndAction}
          >
              <div className="w-full h-full relative flex items-center justify-center">
                  <button 
                    onClick={() => setLightboxIndex(null)}
                    aria-label="Fermer le mode plein écran"
                    className="absolute top-8 right-6 z-1020 p-3 bg-black/50 backdrop-blur-md text-white rounded-full hover:bg-black/70 transition shadow-lg"
                  >
                    <X size={24} />
                  </button>
                  
                  <TransformWrapper centerOnInit={true}>
                    <TransformComponent 
                        wrapperStyle={{ width: "100%", height: "100%" }} 
                        contentStyle={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
                    >
                      <img 
                        src={getOptimizedImage(images[lightboxIndex], 1200)} 
                        alt={product?.title || "Product image"} 
                        className="max-w-full max-h-full object-contain" 
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder.webp';
                        }}
                      />
                    </TransformComponent>
                  </TransformWrapper>
                  
                  {images.length > 1 && (
                      <>
                          <button 
                            onClick={prevImage}
                            aria-label="Image précédente"
                            className="absolute top-1/2 left-4 -translate-y-1/2 p-3 bg-black/50 text-white rounded-full backdrop-blur-sm hover:bg-black/70 z-1010 active:scale-75 transition shadow-lg"
                          >
                            <ChevronLeft size={32} strokeWidth={3} />
                          </button>
                          
                          <button 
                            onClick={nextImage}
                            aria-label="Image suivante"
                            className="absolute top-1/2 right-4 -translate-y-1/2 p-3 bg-black/50 text-white rounded-full backdrop-blur-sm hover:bg-black/70 z-1010 active:scale-75 transition shadow-lg"
                          >
                            <ChevronRightIcon size={32} strokeWidth={3} />
                          </button>
                      </>
                  )}
              </div>
          </div>
        )}

        {showReportModal && (
          <div className="fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-120 z-1100 bg-black/60 backdrop-blur-md flex items-center justify-center p-6" onClick={() => setShowReportModal(false)}>
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[3rem] shadow-2xl p-10 text-center border border-white dark:border-slate-800" onClick={e => e.stopPropagation()}>
                  <div className="bg-red-50 dark:bg-red-950/40 w-20 h-20 rounded-4xl flex items-center justify-center mx-auto mb-8 shadow-inner text-red-500"><AlertTriangle size={40} /></div>
                  <h3 className="font-black text-xl mb-2 tracking-tighter dark:text-slate-100">Signalement</h3>
                  <textarea className="w-full bg-gray-50 dark:bg-slate-800 border-none rounded-2xl p-5 text-sm font-medium focus:ring-4 focus:ring-red-100 outline-none min-h-30 resize-none mb-6 shadow-inner text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500" placeholder="Décrivez le problème..." value={reportReason} onChange={(e) => setReportReason(e.target.value)} />
                  <div className="flex flex-col gap-3">
                      <button onClick={submitReport} disabled={reporting || !reportReason.trim()} className="w-full py-5 rounded-2xl font-black text-white bg-red-600 active:scale-95 transition shadow-xl shadow-red-500/20 uppercase text-[10px] tracking-widest">{reporting ? <Loader2 size={18} className="animate-spin mx-auto" /> : "Envoyer l'alerte"}</button>
                      <button onClick={() => setShowReportModal(false)} className="w-full py-5 rounded-2xl font-black text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-800 active:scale-95 transition uppercase text-[10px] tracking-widest">Annuler</button>
                  </div>
              </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
