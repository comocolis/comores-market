'use client'

import { CATEGORIES_LIST, SUB_CATEGORIES, getListingFields } from '@/lib/listing-fields'

import { createClient } from '@/utils/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useRef, useEffect, useMemo } from 'react'
import Image from 'next/image' 
import { Camera, Loader2, Type, X, ChevronLeft, Lock, Crown, Sparkles, GripHorizontal, Euro, Save, PenTool } from 'lucide-react'
import { toast } from 'sonner'
import { UiButton, UiInput, UiSelect, UiTextarea } from '@/components/ui'

import { DndContext, closestCenter, TouchSensor, MouseSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import { compressImage } from '@/utils/compressImage'
import { containsContactInfo } from '@/utils/contentSafety'
import { trackEvent } from '@/lib/analytics'
import { rephraseText, moderateContent } from '@/lib/edge-functions'

const FREE_PHOTOS_LIMIT = 3
const PRO_PHOTOS_LIMIT = 10

function SortableImage({ url, id, onRemove }: { url: string, id: string, onRemove: () => void }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
    const itemRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        if (!itemRef.current) return

        itemRef.current.style.transform = CSS.Transform.toString(transform) || ''
        itemRef.current.style.transition = transition || ''
    }, [transform, transition])

    const handleSetNodeRef = (node: HTMLDivElement | null) => {
        itemRef.current = node
        setNodeRef(node)
    }
  
    return (
      <div 
        ref={handleSetNodeRef} 
        {...attributes} 
        {...listeners} 
        className={`relative w-24 h-24 bg-gray-100 dark:bg-slate-800 rounded-2xl shrink-0 overflow-hidden border border-gray-200 dark:border-slate-700 group select-none shadow-sm ${isDragging ? 'opacity-50' : 'opacity-100'}`}
      >
        <Image src={url} alt="Aperçu de l'image" fill className="object-cover pointer-events-none" />
        
        <div className="absolute bottom-0 w-full bg-black/30 h-5 flex items-center justify-center pointer-events-none">
            <GripHorizontal className="text-white/80" size={12} />
        </div>

        <button 
            type="button" 
            aria-label="Supprimer l'image"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onRemove() }} 
            className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full z-10 hover:bg-red-500 transition active:scale-90"
        >
            <X size={12} />
        </button>
      </div>
    )
}

export default function ModifierPage() {
  const supabase = createClient()
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = { id: searchParams.get('id') }
  
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [isRephrasing, setIsRephrasing] = useState(false) 
  
  const [images, setImages] = useState<{ id: string, url: string }[]>([])
  const [isPro, setIsPro] = useState(false)
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    title: '', price: '', description: '', category_id: '1', sub_category: '',
    location_island: 'Ngazidja', location_city: '', whatsapp_number: ''
  })

  const [customSubCat, setCustomSubCat] = useState('')
  const [specs, setSpecs] = useState<Record<string, string>>({})

  useEffect(() => {
      setCustomSubCat('')
  }, [formData.category_id])

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 10 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } })
  )

  const currentSubCats = SUB_CATEGORIES[parseInt(formData.category_id)] || []
  const currentSpecFields = useMemo(
    () => getListingFields(formData.category_id, formData.sub_category, specs).filter(
      field => !field.visibleForPartCategories || field.visibleForPartCategories.includes(specs.part_category)
    ),
    [formData.category_id, formData.sub_category, specs]
  )
  const updateSpec = (key: string, value: string) => {
    setSpecs(prev => ({
      ...prev,
      [key]: value,
      ...(key === 'part_category' ? { mount_position: '', mount_side: '' } : {}),
    }))
  }

  useEffect(() => {
    const loadData = async () => {
        if (!params.id) { router.replace('/mes-annonces'); return }
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { router.push('/auth'); return }

        const { data: profile } = await supabase.from('profiles').select('is_pro').eq('id', user.id).single()
        setIsPro(profile?.is_pro || false)

        const { data: product, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', params.id)
            .single()

        if (error || !product) {
            toast.error("Annonce introuvable")
            router.push('/')
            return
        }

        if (product.user_id !== user.id) {
            toast.error("Vous ne pouvez pas modifier cette annonce")
            router.push('/')
            return
        }

        const categoryId = product.category_id || '1';
        const existingSub = product.sub_category || '';
        const allowedSubs = SUB_CATEGORIES[parseInt(categoryId)] || [];
        
        let subCategoryToSet = existingSub;
        let customSubToSet = '';

        if (existingSub && !allowedSubs.includes(existingSub)) {
            subCategoryToSet = 'Autre';
            customSubToSet = existingSub;
        }

        const descParts = (product.description || '').split('--- ✨ CARACTÉRISTIQUES ---');
        const mainDesc = descParts[0]?.trim() || '';
        const specsPart = descParts.length > 1 ? descParts[1].trim() : '';

        const loadedSpecs: Record<string, string> = {};
        if (specsPart) {
          specsPart.split('\n').forEach((line: string) => {
            const cleanLine = line.replace(/^•\s*/, '').trim();
            if (cleanLine.includes(' : ')) {
              const [label, val] = cleanLine.split(' : ');
              if (label && val) {
                const currentFields = getListingFields(categoryId.toString(), subCategoryToSet);
                const fieldMatch = currentFields.find(f => f.label.toLowerCase() === label.trim().toLowerCase() || (f.key === 'delivery_estimate' && ['Délai de livraison', 'Remise / livraison'].includes(label.trim())));
                if (fieldMatch) {
                  loadedSpecs[fieldMatch.key] = val.trim();
                } else {
                  loadedSpecs[label.trim()] = val.trim();
                }
              }
            }
          });
        }

        const priceInEuro = product.price ? (product.price / 500).toString() : '';

        setFormData({
            title: product.title || '',
            price: priceInEuro,
            description: mainDesc,
            category_id: categoryId.toString(),
            sub_category: subCategoryToSet,
            location_island: product.location_island || 'Ngazidja',
            location_city: product.location_city || '',
            whatsapp_number: product.whatsapp_number || '',
        })
        setSpecs(loadedSpecs)
        setCustomSubCat(customSubToSet);

        try {
            const rawImages = JSON.parse(product.images)
            if (Array.isArray(rawImages)) {
                setImages(rawImages.map((url: string) => ({ id: url, url: url })))
            }
        } catch {
            if (product.images) setImages([{ id: product.images, url: product.images }])
        }

        setLoading(false)
    }

    loadData()
  }, [router, supabase, params.id])

  const addWatermark = (file: File): Promise<Blob> => {
      return new Promise((resolve) => {
          const img = new window.Image();
          img.src = URL.createObjectURL(file);
          img.onload = () => {
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');
              canvas.width = img.width;
              canvas.height = img.height;
              
              if (ctx) {
                  ctx.drawImage(img, 0, 0);
                  const text = "ComoresMarket";
                  const fontSize = Math.max(20, img.width * 0.05);
                  ctx.font = `900 ${fontSize}px Arial`;
                  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
                  ctx.textAlign = "right";
                  ctx.textBaseline = "bottom";
                  ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
                  ctx.shadowBlur = 6;
                  ctx.shadowOffsetX = 3;
                  ctx.shadowOffsetY = 3;
                  const margin = img.width * 0.03;
                  ctx.fillText(text, canvas.width - margin, canvas.height - margin);
              }
              canvas.toBlob((blob) => {
                  if (blob) resolve(blob);
                  else resolve(file);
              }, 'image/webp', 0.85); 
          };
      });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return
    const currentPhotoLimit = isPro ? PRO_PHOTOS_LIMIT : FREE_PHOTOS_LIMIT
    
    if (images.length + e.target.files.length > currentPhotoLimit) {
        toast.error(`Limite de ${currentPhotoLimit} photos atteinte.`, { icon: <Lock size={16}/> })
        return
    }
    
    setUploading(true)
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Session expirée")

      const newImages: { id: string, url: string }[] = []
      
      for (const file of Array.from(e.target.files)) {
          try {
              const compressedFile = await compressImage(file);
              const watermarkedBlob = await addWatermark(compressedFile);
              
              const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.webp`;
              
              const { error } = await supabase.storage
                  .from('products')
                  .upload(fileName, watermarkedBlob, {
                      contentType: 'image/webp',
                      upsert: false
                  })
              
              if (!error) {
                  const { data: { publicUrl } } = supabase.storage.from('products').getPublicUrl(fileName)
                  newImages.push({ id: fileName, url: publicUrl })
              }
          } catch (innerErr) {
              console.error("Erreur image unique:", innerErr)
          }
      }
      
      setImages(prev => [...prev, ...newImages])
      if (newImages.length > 0) toast.success("Photos ajoutées !")
      
    } catch { 
        toast.error('Erreur upload global.') 
    } finally { 
        setUploading(false) 
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
      const { active, over } = event
      if (over && active.id !== over.id) {
          setImages((items) => {
              const oldIndex = items.findIndex(i => i.id === active.id)
              const newIndex = items.findIndex(i => i.id === over.id)
              return arrayMove(items, oldIndex, newIndex)
          })
      }
  }

  const handleRephrase = async () => {
    if (!formData.description || formData.description.length < 5) {
      toast.error("Écrivez un début de texte.")
      return
    }
    setIsRephrasing(true)
    try {
      const data = await rephraseText(formData.description);
      const rewrittenText = data?.rephrased || data?.text
      
      if (rewrittenText) {
          let clean = rewrittenText;
          clean = clean.split('**').join('');
          clean = clean.split('#').join('');
          clean = clean.normalize("NFC");

          setFormData(prev => ({ ...prev, description: clean }))
          toast.success("Texte sublimé !")
      } else {
          toast.error("Aucune reformulation reçue.")
      }
    } catch (err) {
        console.error('Rephrase error:', err)
        toast.error("Erreur reformulation.")
    } finally { setIsRephrasing(false) }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title || !formData.price || images.length === 0 || !formData.sub_category) {
        toast.error("Champs manquants.")
        return
    }

    let finalSubCategory = formData.sub_category;
    if (finalSubCategory === 'Autre') {
        if (!customSubCat.trim()) {
            toast.error("Veuillez préciser la sous-catégorie.")
            return
        }
        finalSubCategory = customSubCat.trim()
    }

    if (!isPro && containsContactInfo(formData.description)) {
        toast.error("⚠️ Seuls les Pros peuvent partager un contact dans la description.", { duration: 5000 })
        return; 
    }

    setLoading(true)
    try {
      let finalDescription = formData.description;
      let specsText = "\n\n--- ✨ CARACTÉRISTIQUES ---\n";

      if (Object.keys(specs).length > 0) {
          currentSpecFields.forEach((field) => {
              if (specs[field.key]) {
                  specsText += `• ${field.label} : ${specs[field.key]}\n`;
              }
          });
      }
      finalDescription += specsText;

      const priceEuro = parseFloat(formData.price.replace(',', '.')) || 0;
      const priceKmf = Math.round(priceEuro * 500);

      const check = await moderateContent(formData.title, finalDescription, priceKmf.toString());

      if (!check.is_safe) {
        toast.error(`Refusé : ${check.reason}`)
        setLoading(false)
        return
      }

      const { error } = await supabase
        .from('products')
        .update({
            title: formData.title,
            price: priceKmf,
            description: finalDescription,
            category_id: formData.category_id,
            sub_category: finalSubCategory,
            location_island: formData.location_island,
            location_city: formData.location_city,
            images: JSON.stringify(images.map(img => img.url)),
            quality_score: check.quality_score
        })
        .eq('id', params.id)

      if (error) throw error

      trackEvent('listing_updated', {
          listing_id: params.id,
          title: formData.title,
          category: CATEGORIES_LIST.find(c => c.id.toString() === formData.category_id)?.label,
          price: parseInt(formData.price)
      })

      toast.success("Annonce mise à jour !")
      router.push(`/annonce/${params.id}`)

    } catch (err) { 
        toast.error("Erreur lors de la mise à jour.") 
        console.error(err)
    } finally { 
        setLoading(false) 
    }
  }

  if (loading) return <div className="h-screen flex items-center justify-center bg-transparent"><Loader2 className="animate-spin text-brand dark:text-emerald-400" /></div>

  return (
    <div className="min-h-screen bg-transparent dark:bg-slate-900 font-sans pb-24 text-gray-900 dark:text-slate-100 transition-colors duration-200">
      <div className="bg-white dark:bg-slate-900 px-4 py-4 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-slate-800 flex items-center gap-3 pt-safe">
        <button aria-label="Retour" onClick={() => router.back()} className="p-2 -ml-2 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition"><ChevronLeft size={24} /></button>
        <h1 className="font-extrabold text-xl text-gray-900 dark:text-slate-100">Modifier</h1>
        <div className="ml-auto flex items-center gap-1 text-xs font-bold text-gray-500 dark:text-slate-400 bg-gray-100 dark:bg-slate-800 px-3 py-1 rounded-full">
            {isPro ? <Crown size={12} className="text-yellow-600" /> : <Lock size={12} />}
            {images.length} / {isPro ? PRO_PHOTOS_LIMIT : FREE_PHOTOS_LIMIT}
        </div>
      </div>

      <form onSubmit={handleUpdate} className="p-4 space-y-6 max-w-md mx-auto">
            {/* 1. PHOTOS */}
            <div className="space-y-2">
                <div className="flex justify-between items-end px-1">
                    <label className="text-sm font-bold text-gray-700 dark:text-slate-300">Photos (Maintenez pour déplacer)</label>
                </div>
                
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={images.map(i => i.id)} strategy={horizontalListSortingStrategy}>
                        <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide items-center touch-pan-x select-none">
                            <button type="button" onClick={() => fileInputRef.current?.click()} aria-label="Ajouter une photo" className="w-24 h-24 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center shrink-0 transition bg-gray-100 dark:bg-slate-800 border-gray-300 dark:border-slate-700 cursor-pointer active:scale-95 hover:bg-gray-200/50 dark:hover:bg-slate-700/50">
                                {uploading ? <Loader2 className="animate-spin text-brand dark:text-emerald-400" /> : <Camera className="text-gray-500 dark:text-slate-400" />}
                            </button>
                            {images.map((img) => (
                                <SortableImage key={img.id} id={img.id} url={img.url} onRemove={() => setImages(items => items.filter(i => i.id !== img.id))} />
                            ))}
                        </div>
                    </SortableContext>
                </DndContext>
                <input aria-label="Ajouter des photos" type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" multiple />
            </div>

            {/* 2. INFOS PRINCIPALES */}
            <div className="bg-white dark:bg-slate-800/90 p-5 rounded-card shadow-card border border-gray-100 dark:border-slate-700/60 space-y-4">
                <UiInput
                    label="Titre"
                    type="text"
                    startAdornment={<Type size={18} aria-hidden="true" />}
                    value={formData.title}
                    onChange={e => setFormData({...formData, title: e.target.value})}
                />

                <UiInput
                    label="Prix (€)"
                    type="number"
                    step="0.01"
                    startAdornment={<Euro size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />}
                    placeholder="Ex: 25"
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: e.target.value})}
                    hint={formData.price && !isNaN(parseFloat(formData.price.replace(',', '.'))) ? `Équivalent à ${Math.round(parseFloat(formData.price.replace(',', '.')) * 500).toLocaleString('fr-FR')} FC` : undefined}
                />

                <div className="grid grid-cols-2 gap-3">
                    <UiSelect
                        label="Catégorie"
                        value={formData.category_id}
                        onChange={e => setFormData({ ...formData, category_id: e.target.value, sub_category: '' })}
                    >
                        {CATEGORIES_LIST.map(cat => (<option key={cat.id} value={cat.id}>{cat.label}</option>))}
                    </UiSelect>
                    <UiSelect
                        label="Sous-catégorie"
                        value={formData.sub_category}
                        onChange={e => setFormData({ ...formData, sub_category: e.target.value })}
                    >
                        <option value="">Choisir...</option>
                        {currentSubCats.map((sub, idx) => (<option key={idx} value={sub}>{sub}</option>))}
                        <option value="Autre">Autre (Préciser...)</option>
                    </UiSelect>
                </div>

                {formData.sub_category === 'Autre' && (
                    <UiInput
                        wrapperClassName="animate-in slide-in-from-top-2 fade-in"
                        label="Précisez la sous-catégorie"
                        type="text"
                        startAdornment={<PenTool size={18} className="text-brand dark:text-emerald-400" aria-hidden="true" />}
                        placeholder="Ex: Drone, Tondeuse..."
                        value={customSubCat}
                        onChange={e => setCustomSubCat(e.target.value)}
                    />
                )}

                {currentSpecFields.length > 0 && (
                    <div className="animate-in slide-in-from-top-2 fade-in pt-4 border-t border-dashed border-gray-200 dark:border-slate-700 mt-2">
                        <p className="text-xs font-black text-brand-700 dark:text-emerald-400 uppercase tracking-widest mb-3 flex items-center gap-1"><Sparkles size={12}/> Détails {formData.sub_category}</p>
                        <div className="grid grid-cols-2 gap-3">
                            {currentSpecFields.map((field) => {
                                const wrapperClassName = field.key === 'fuel' || field.key === 'storage' ? 'col-span-2' : ''
                                const icon = <field.icon size={16} className="shrink-0" aria-hidden="true" />

                                return field.type === 'select' ? (
                                    <UiSelect
                                        key={field.key}
                                        wrapperClassName={wrapperClassName}
                                        label={field.label}
                                        startAdornment={icon}
                                        value={specs[field.key] || ''}
                                        onChange={(e) => updateSpec(field.key, e.target.value)}
                                    >
                                        <option value="">Sélectionner...</option>
                                        {Array.from(new Set([...field.options, ...(field.key === 'delivery_estimate' && specs[field.key] ? [specs[field.key]] : [])])).map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
                                    </UiSelect>
                                ) : (
                                    <UiInput
                                        key={field.key}
                                        wrapperClassName={wrapperClassName}
                                        label={field.label}
                                        type={field.type}
                                        startAdornment={icon}
                                        placeholder={field.placeholder}
                                        value={specs[field.key] || ''}
                                        onChange={(e) => updateSpec(field.key, e.target.value)}
                                    />
                                )
                            })}
                        </div>
                    </div>
                )}

            </div>

            {/* 4. LOCALISATION */}
            <div className="bg-white dark:bg-slate-800/90 p-5 rounded-card shadow-card border border-gray-100 dark:border-slate-700/60 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <UiSelect
                        label="Île"
                        value={formData.location_island}
                        onChange={e => setFormData({...formData, location_island: e.target.value})}
                    >
                        <option>Ngazidja</option>
                        <option>Ndzouani</option>
                        <option>Mwali</option>
                        <option>Maore</option>
                    </UiSelect>
                    <UiInput
                        label="Ville"
                        type="text"
                        placeholder="Moroni"
                        value={formData.location_city}
                        onChange={e => setFormData({...formData, location_city: e.target.value})}
                    />
                </div>
            </div>

            {/* 5. DESCRIPTION */}
            <div className="space-y-2">
                <div className="flex justify-between items-center mb-1 px-1">
                    <label htmlFor="listing-description" className="text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">Description</label>
                    <button type="button" onClick={handleRephrase} disabled={isRephrasing} aria-label="Améliorer la description avec l'IA" className="flex items-center gap-1 text-[10px] font-black text-blue-700 dark:text-blue-400 uppercase bg-blue-50 dark:bg-blue-950/40 px-3 py-1.5 rounded-full border border-blue-100 dark:border-blue-900/50 transition-all active:scale-95 disabled:opacity-60">
                        {isRephrasing ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />}
                        Sublimer
                    </button>
                </div>
                <UiTextarea
                    id="listing-description"
                    className="min-h-40!"
                    placeholder="Décrivez votre produit..."
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                />
            </div>

            <UiButton type="submit" size="lg" loading={loading} disabled={isRephrasing} className="w-full uppercase tracking-widest text-sm shadow-xl shadow-brand/30">
                <Save size={18} aria-hidden="true" /> Mettre à jour
            </UiButton>
      </form>
    </div>
  )
}
