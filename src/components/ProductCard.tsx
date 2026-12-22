'use client'

import type { ReactNode, MouseEvent } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { MapPin, Sparkles, Crown } from 'lucide-react'
import { toast } from 'sonner'
import PriceTag from '@/components/PriceTag'
import { getFirstProductImage } from '@/utils/parseImages'

export interface ProductCardData {
  id: string
  title: string
  price: number
  images: unknown
  location_island?: string | null
  location_city?: string | null
  whatsapp_number?: string | null
  phone_number?: string | null
  user_id?: string | null
}

interface ProductCardProps {
  product: ProductCardData
  isPro?: boolean
  isBoosted?: boolean
  index?: number
  onClick?: () => void
  overlay?: ReactNode
}

function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

export default function ProductCard({ product, isPro = false, isBoosted = false, index = 99, onClick, overlay }: ProductCardProps) {
  const img = getFirstProductImage(product.images) || '/placeholder.webp'

  const handleDirectWhatsApp = async (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    let rawPhone = (product.whatsapp_number || product.phone_number || '').trim()
    let sellerId = product.user_id

    if (!rawPhone || !sellerId) {
      try {
        const { getSupabase } = await import('@/utils/supabase/lazy')
        const supabase = await getSupabase()
        const { data } = await supabase
          .from('products')
          .select('user_id, whatsapp_number, profiles(phone_number)')
          .eq('id', product.id)
          .single()

        if (data) {
          if (!sellerId) sellerId = data.user_id
          const profilePhone = Array.isArray(data.profiles) ? data.profiles[0]?.phone_number : (data.profiles as { phone_number?: string | null } | null)?.phone_number
          rawPhone = (data.whatsapp_number || profilePhone || '').trim()
        }
      } catch (err) {
        console.error('Error fetching seller phone:', err)
      }
    }

    if (!rawPhone) {
      // Message informatif bienveillant pour l'acheteur
      toast.info("Ce vendeur n'a pas renseigné de numéro WhatsApp. Nous vous redirigeons vers la messagerie interne...", {
        duration: 3500,
      })

      setTimeout(() => {
        if (sellerId) {
          window.location.href = `/messages?user=${sellerId}&product=${product.id}`
        } else {
          window.location.href = `/annonce/${product.id}`
        }
      }, 1200)
      return
    }

    let cleanPhone = rawPhone.replace(/[^\d+]/g, '')
    if (!cleanPhone.startsWith('+')) {
      cleanPhone = cleanPhone.replace(/^00/, '')
      if (cleanPhone.length === 7) cleanPhone = `269${cleanPhone}`
      else if (cleanPhone.length === 9 && cleanPhone.startsWith('639')) cleanPhone = `262${cleanPhone}`
      else if (cleanPhone.length === 9 && (cleanPhone.startsWith('692') || cleanPhone.startsWith('693'))) cleanPhone = `262${cleanPhone}`
      else if (cleanPhone.length === 9 && (cleanPhone.startsWith('6') || cleanPhone.startsWith('7'))) cleanPhone = `33${cleanPhone}`
    } else {
      cleanPhone = cleanPhone.replace('+', '')
    }

    const messageText = `Bonjour, je suis intéressé par votre annonce "${product.title}" sur Comores Market :\nhttps://www.comores-market.com/annonce/${product.id}`
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`, '_blank')
  }

  return (
    <Link
      href={`/annonce/${product.id}`}
      onClick={onClick}
      className="group flex flex-col bg-white dark:bg-slate-800/90 rounded-card shadow-card border border-gray-100 dark:border-slate-700/60 overflow-hidden transition-all duration-base hover:-translate-y-0.5 hover:shadow-pop active:scale-[0.98] relative"
    >
      <div className="relative aspect-square bg-gray-100 dark:bg-slate-900 overflow-hidden">
        <Image
          src={img}
          alt={product.title}
          fill
          sizes="(max-width: 500px) 50vw, 240px"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          priority={index < 2}
          fetchPriority={index < 2 ? 'high' : undefined}
          loading={index < 4 ? 'eager' : 'lazy'}
          quality={75}
        />

        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start z-10">
          {isBoosted && (
            <span className="bg-amber-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg flex items-center gap-1 uppercase tracking-widest">
              <Sparkles size={10} fill="currentColor" aria-hidden="true" /> VEDETTE
            </span>
          )}
          {isPro && (
            <span className="bg-black/80 backdrop-blur-md text-white border border-white/20 text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg flex items-center gap-1 uppercase tracking-widest">
              <Crown size={10} className="text-amber-400 fill-amber-400" aria-hidden="true" /> PRO
            </span>
          )}
        </div>

        {overlay ? <div className="absolute top-2 right-2 z-10">{overlay}</div> : null}

        {product.location_island ? (
          <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md text-white text-[10px] px-2 py-1 rounded-lg font-bold uppercase z-10">
            {product.location_island}
          </div>
        ) : null}
      </div>

      <div className="p-3 flex flex-col flex-1">
        <h3 className="font-display text-gray-900 dark:text-slate-100 text-sm font-bold line-clamp-2 leading-tight mb-1 group-hover:text-brand transition-colors">
          {product.title}
        </h3>

        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <PriceTag price={product.price} className="text-brand-700 dark:text-emerald-400 font-black text-base tracking-tight" />
            {product.location_city ? (
              <div className="flex items-center gap-1 text-gray-500 dark:text-slate-400 text-[11px] uppercase font-bold tracking-wide truncate">
                <MapPin size={11} className="text-gray-400 dark:text-slate-500 shrink-0" aria-hidden="true" /> {product.location_city}
              </div>
            ) : null}
          </div>

          {/* BOUTON WHATSAPP RAPIDE ALIGNÉ À DROITE DU TEXTE */}
          <button
            onClick={handleDirectWhatsApp}
            type="button"
            aria-label="Contacter par WhatsApp"
            title="Contacter le vendeur sur WhatsApp"
            className="shrink-0 w-8 h-8 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-md shadow-emerald-500/20 border border-white/20 transition-transform active:scale-90 hover:scale-105"
          >
            <WhatsAppIcon size={16} />
          </button>
        </div>
      </div>
    </Link>
  )
}
