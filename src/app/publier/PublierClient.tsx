'use client'

import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useState, useRef, useEffect, useMemo } from 'react'
import Image from 'next/image' 
import { 
  Camera, Loader2, Type, X, ChevronLeft, Lock, Crown,
  Phone, Ban, Sparkles, ShieldCheck, GripHorizontal,
  Calendar, Gauge, Fuel, HardDrive, Home, Maximize, Layers,
  Ruler, Shirt, Briefcase, Zap, Scissors, Truck, Anchor, Watch, Gem, Euro,
  Music, Book, Plane, Utensils, Wrench, GraduationCap, Clock, 
  MapPin, Star, AlertCircle, PenTool 
} from 'lucide-react'
import { toast } from 'sonner'
import { UiButton, UiInput, UiSelect, UiTextarea, uiButtonClasses } from '@/components/ui'
import Link from 'next/link'

import type { DragEndEvent } from '@dnd-kit/core'
import type { LucideIcon } from 'lucide-react'
import { DndContext, closestCenter, TouchSensor, MouseSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import { compressImage } from '@/utils/compressImage'
import { detectProductSpecValues } from '@/utils/productSpecAutofill'
import { containsContactInfo } from '@/utils/contentSafety'
import { trackListingCreated } from '@/lib/analytics'
import { rephraseText, moderateContent } from '@/lib/edge-functions'

const FREE_ADS_LIMIT = 3
const FREE_PHOTOS_LIMIT = 3
const PRO_PHOTOS_LIMIT = 10

const CATEGORIES_LIST = [
  { id: 1, label: 'Véhicules' }, { id: 2, label: 'Immobilier' }, { id: 3, label: 'Mode' },
  { id: 4, label: 'Tech' }, { id: 5, label: 'Maison' }, { id: 6, label: 'Loisirs' },
  { id: 7, label: 'Alimentation' }, { id: 8, label: 'Services' }, { id: 9, label: 'Beauté' }, 
  { id: 10, label: 'Emploi' },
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

function detectCategoryAndSubCategory(title: string): { categoryId: string; subCategory: string; label: string } | null {
  const t = title.toLowerCase().trim()
  if (t.length < 3) return null

  if (/\b(iphone|samsung|galaxy|redmi|xiaomi|huawei|oppo|realme|pixel|téléphone|phone|smartphone)\b/.test(t)) {
    if (/\b(batterie|ecran|écran|vitre|chargeur|coque|cable|câble|pièce|pieces|chassis)\b/.test(t)) {
      return { categoryId: '4', subCategory: 'Batteries & Pièces', label: 'Tech ➔ Batteries & Pièces' }
    }
    return { categoryId: '4', subCategory: 'Téléphones', label: 'Tech ➔ Téléphones' }
  }

  if (/\b(batterie|ecran|écran|afficheur|connecteur)\b/.test(t)) {
    return { categoryId: '4', subCategory: 'Batteries & Pièces', label: 'Tech ➔ Batteries & Pièces' }
  }

  if (/\b(macbook|laptop|pc|ordinateur|dell|hp|lenovo|asus|acer|clavier|souris|ecran pc)\b/.test(t)) {
    return { categoryId: '4', subCategory: 'Ordinateurs', label: 'Tech ➔ Ordinateurs' }
  }

  if (/\b(ipad|tablette|galaxy tab)\b/.test(t)) {
    return { categoryId: '4', subCategory: 'Tablettes', label: 'Tech ➔ Tablettes' }
  }

  if (/\b(ps5|ps4|xbox|nintendo|switch|playstation|jeu|console)\b/.test(t)) {
    return { categoryId: '4', subCategory: 'Consoles & Jeux', label: 'Tech ➔ Consoles & Jeux' }
  }

  if (/\b(tv|télévision|barre de son|baffle|enceinte|écouteurs|airpods|casque|ampli)\b/.test(t)) {
    return { categoryId: '4', subCategory: 'Audio & Son', label: 'Tech ➔ Audio & Son' }
  }

  if (/\b(peugeot|renault|toyota|mercedes|bmw|audi|nissan|hyundai|kia|voiture|auto|véhicule)\b/.test(t)) {
    return { categoryId: '1', subCategory: 'Voitures', label: 'Véhicules ➔ Voitures' }
  }

  if (/\b(moto|scooter|yamaha|honda|kawasaki|suzuki|vespa|tmax)\b/.test(t)) {
    return { categoryId: '1', subCategory: 'Motos & Scooters', label: 'Véhicules ➔ Motos & Scooters' }
  }

  if (/\b(moteur|pneu|jante|pare-choc|amortisseur|embrayage|vidange)\b/.test(t)) {
    return { categoryId: '1', subCategory: 'Pièces Détachées', label: 'Véhicules ➔ Pièces Détachées' }
  }

  if (/\b(terrain|parcelle)\b/.test(t)) {
    return { categoryId: '2', subCategory: 'Vente Terrain', label: 'Immobilier ➔ Vente Terrain' }
  }

  if (/\b(maison|villa|duplex)\b/.test(t)) {
    if (/\b(louer|location)\b/.test(t)) return { categoryId: '2', subCategory: 'Location Maison', label: 'Immobilier ➔ Location Maison' }
    return { categoryId: '2', subCategory: 'Vente Maison', label: 'Immobilier ➔ Vente Maison' }
  }

  if (/\b(appartement|studio|chambre)\b/.test(t)) {
    if (/\b(louer|location)\b/.test(t)) return { categoryId: '2', subCategory: 'Location Appartement', label: 'Immobilier ➔ Location Appartement' }
    return { categoryId: '2', subCategory: 'Vente Appartement', label: 'Immobilier ➔ Vente Appartement' }
  }

  if (/\b(robe|chemise|pantalon|t-shirt|costume|veste|jean|manteau|boubou|kandoura)\b/.test(t)) {
    if (/\b(homme|homme)\b/.test(t)) return { categoryId: '3', subCategory: 'Vêtements Homme', label: 'Mode ➔ Vêtements Homme' }
    return { categoryId: '3', subCategory: 'Vêtements Femme', label: 'Mode ➔ Vêtements Femme' }
  }

  if (/\b(chaussures|baskets|nike|adidas|jordan|pumas|talons|sandales|claquettes)\b/.test(t)) {
    return { categoryId: '3', subCategory: 'Chaussures', label: 'Mode ➔ Chaussures' }
  }

  if (/\b(montre|bijou|bague|collier|chaîne|bracelet|or|argent)\b/.test(t)) {
    return { categoryId: '3', subCategory: 'Montres & Bijoux', label: 'Mode ➔ Montres & Bijoux' }
  }

  if (/\b(vanille|girofle|poivre|épice|epice)\b/.test(t)) {
    return { categoryId: '7', subCategory: 'Épices & Vanille', label: 'Alimentation ➔ Épices & Vanille' }
  }

  if (/\b(miel|confiture)\b/.test(t)) {
    return { categoryId: '7', subCategory: 'Miel & Confitures', label: 'Alimentation ➔ Miel & Confitures' }
  }

  if (/\b(canapé|lit|matelas|table|armoire|meuble|fauteuil)\b/.test(t)) {
    return { categoryId: '5', subCategory: 'Meubles & Canapés', label: 'Maison ➔ Meubles & Canapés' }
  }

  if (/\b(frigo|réfrigérateur|congélateur|machine à laver|lave-linge|climatiseur|gazinière|four)\b/.test(t)) {
    return { categoryId: '5', subCategory: 'Électroménager', label: 'Maison ➔ Électroménager' }
  }

  return null
}

type SpecField = { key: string; label: string; icon: LucideIcon; placeholder?: string; visibleForPartCategories?: string[] } & (
  | { type: 'select'; options: string[] }
  | { type: 'text' | 'number'; options?: string[] }
)

const SPECIFIC_FIELDS: Record<string, SpecField[]> = {
    'Voitures': [
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'Toyota, Peugeot, Renault, Mercedes...' },
        { key: 'model', label: 'Modèle', icon: Layers, type: 'text', placeholder: 'Yaris, 208, Clio, Classe C...' },
        { key: 'year', label: 'Année', icon: Calendar, type: 'number', placeholder: 'Ex: 2018' },
        { key: 'mileage', label: 'Kilométrage (km)', icon: Gauge, type: 'number', placeholder: 'Ex: 85000' },
        { key: 'fuel', label: 'Carburant', icon: Fuel, type: 'select', options: ['Diesel', 'Essence', 'Hybride', 'Électrique'] },
        { key: 'transmission', label: 'Boîte de vitesse', icon: Layers, type: 'select', options: ['Manuelle', 'Automatique'] }
    ],
    'Motos & Scooters': [
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'Yamaha, Honda, Suzuki, Kawasaki, Vespa...' },
        { key: 'cc', label: 'Cylindrée (cc)', icon: Zap, type: 'select', options: ['50 cc', '125 cc', '250 cc', '300 cc', '500 cc (TMAX)', '600 cc+', '1000 cc+'] },
        { key: 'year', label: 'Année', icon: Calendar, type: 'number', placeholder: '2020' },
        { key: 'mileage', label: 'Kilométrage (km)', icon: Gauge, type: 'number', placeholder: '15000' }
    ],
    'Camions & Poids Lourds': [
        { key: 'tonnage', label: 'Tonnage (t)', icon: Truck, type: 'number', placeholder: 'Ex: 3.5' },
        { key: 'year', label: 'Année', icon: Calendar, type: 'number', placeholder: '2015' },
        { key: 'fuel', label: 'Carburant', icon: Fuel, type: 'select', options: ['Diesel', 'Essence'] }
    ],
    'Bateaux & Nautisme': [
        { key: 'type', label: 'Type', icon: Anchor, type: 'select', options: ['Vedette', 'Barque', 'Boutre', 'Moteur Hors-bord', 'Jet-ski'] },
        { key: 'length', label: 'Longueur (m)', icon: Ruler, type: 'number', placeholder: 'Ex: 7' }
    ],
    'Engins BTP & Utilitaire': [
        { key: 'type', label: 'Type d\'engin', icon: Truck, type: 'text', placeholder: 'Tractopelle, Grue, Camionnette...' },
        { key: 'hours', label: 'Heures / Km', icon: Clock, type: 'number', placeholder: 'Ex: 5000' }
    ],
    'Pièces Détachées': [
        { key: 'part_category', label: 'Famille de pièce', icon: Layers, type: 'select', options: ['Freinage', 'Filtration & Vidange', 'Suspension & Amortisseurs', 'Embrayage & Transmission', 'Distribution & Moteur', 'Allumage & Démarrage', 'Électricité & Électronique', 'Éclairage & Phares', 'Carrosserie & Rétro', 'Échappement', 'Roues & Pneus', 'Autre'] },
        { key: 'brand', label: 'Marque pièce', icon: Type, type: 'text', placeholder: 'Brembo, Bosch, Valeo, SKF, LuK...' },
        { key: 'ref_fab', label: 'Réf. fabricant', icon: ShieldCheck, type: 'text', placeholder: 'Ex: P85020, MN7701-20, BG9061...' },
        { key: 'oem_ref', label: 'Réf. OEM / Constructeur', icon: Lock, type: 'text', placeholder: 'Ex: 1339125, 34116771985...' },
        { key: 'condition', label: 'État', icon: Sparkles, type: 'select', options: ['Neuf (D\'origine / OEM)', 'Neuf (Adaptatif / Compatible)', 'Reconditionné', 'Occasion certifiée'] },
        { key: 'compatibility', label: 'Compatibilité véhicules', icon: Wrench, type: 'text', placeholder: 'Ex: Peugeot 208/308, Toyota Yaris, Yamaha TMAX...' },
        { key: 'dimensions', label: 'Dimensions / mesures', icon: Ruler, type: 'text', placeholder: 'Ex. Ø 280 x 25 mm ou 205/55 R16' },
        { key: 'mount_position', label: 'Position de montage', icon: MapPin, type: 'select', options: ['Avant', 'Arrière', 'Avant et arrière', 'Milieu'], visibleForPartCategories: ['Freinage', 'Suspension & Amortisseurs', 'Éclairage & Phares', 'Carrosserie & Rétro', 'Échappement', 'Roues & Pneus'] },
        { key: 'mount_side', label: 'Côté de montage', icon: MapPin, type: 'select', options: ['Gauche', 'Droite', 'Gauche et droite', 'Universel'], visibleForPartCategories: ['Suspension & Amortisseurs', 'Éclairage & Phares', 'Carrosserie & Rétro'] }
    ],

    'Vente Maison': [
        { key: 'surface', label: 'Surface (m²)', icon: Maximize, type: 'number', placeholder: '120' },
        { key: 'rooms', label: 'Pièces', icon: Home, type: 'number', placeholder: '4' },
        { key: 'titre', label: 'Papier/Titre', icon: ShieldCheck, type: 'select', options: ['Titré/Borné', 'Papier Comorien', 'En cours', 'Non titré'] }
    ],
    'Vente Appartement': [
        { key: 'surface', label: 'Surface (m²)', icon: Maximize, type: 'number', placeholder: '80' },
        { key: 'rooms', label: 'Pièces', icon: Home, type: 'number', placeholder: '3' },
        { key: 'floor', label: 'Étage', icon: Layers, type: 'number', placeholder: '2' }
    ],
    'Vente Terrain': [
        { key: 'surface', label: 'Surface (m²)', icon: Maximize, type: 'number', placeholder: '500' },
        { key: 'titre', label: 'Papier/Titre', icon: ShieldCheck, type: 'select', options: ['Titré/Borné', 'Papier Comorien', 'En cours', 'Non titré'] },
        { key: 'access', label: 'Accès Voiture', icon: Truck, type: 'select', options: ['Oui', 'Non', 'Piste'] }
    ],
    'Terrains Agricoles': [
        { key: 'surface', label: 'Surface (m²)', icon: Maximize, type: 'number', placeholder: '10000' },
        { key: 'water', label: 'Accès Eau', icon: Zap, type: 'select', options: ['Oui', 'Non', 'Rivière proche'] }
    ],
    'Location Maison': [
        { key: 'rooms', label: 'Chambres', icon: Home, type: 'number', placeholder: '3' },
        { key: 'furnished', label: 'Meublé', icon: Layers, type: 'select', options: ['Oui', 'Non', 'Partiellement'] },
        { key: 'period', label: 'Paiement', icon: Calendar, type: 'select', options: ['Mensuel', 'Journalier'] }
    ],
    'Location Appartement': [
        { key: 'rooms', label: 'Chambres', icon: Home, type: 'number', placeholder: '2' },
        { key: 'furnished', label: 'Meublé', icon: Layers, type: 'select', options: ['Oui', 'Non', 'Partiellement'] }
    ],
    'Location Vacances': [
        { key: 'capacity', label: 'Capacité (pers)', icon: Home, type: 'number', placeholder: '4' },
        { key: 'wifi', label: 'Wifi', icon: Zap, type: 'select', options: ['Oui', 'Non'] }
    ],
    'Bureaux & Commerces': [
        { key: 'surface', label: 'Surface (m²)', icon: Maximize, type: 'number', placeholder: '50' },
        { key: 'location', label: 'Emplacement', icon: MapPin, type: 'select', options: ['Bord de route', 'Centre-ville', 'Quartier calme'] }
    ],

    'Chaussures': [
        { key: 'size', label: 'Pointure', icon: Ruler, type: 'number', placeholder: '42' },
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'Nike, Adidas...' },
        { key: 'condition', label: 'État', icon: Sparkles, type: 'select', options: ['Neuf', 'Très bon état', 'Bon état'] }
    ],
    'Vêtements Homme': [
        { key: 'size', label: 'Taille', icon: Shirt, type: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'Zara, H&M...' }
    ],
    'Vêtements Femme': [
        { key: 'size', label: 'Taille', icon: Shirt, type: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '34', '36', '38', '40', '42'] },
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'Mango, Shein...' }
    ],
    'Mariage & Tradition': [
        { key: 'type', label: 'Type', icon: Star, type: 'select', options: ['Robe Mariée', 'Tenue Traditionnelle', 'Costume', 'Accessoires'] },
        { key: 'rental', label: 'Location/Vente', icon: Star, type: 'select', options: ['Vente', 'Location'] }
    ],
    'Montres & Bijoux': [
        { key: 'material', label: 'Matière', icon: Gem, type: 'select', options: ['Or', 'Argent', 'Acier', 'Cuir', 'Plaqué', 'Fantaisie'] },
        { key: 'brand', label: 'Marque', icon: Watch, type: 'text', placeholder: 'Rolex, Seiko, Casio...' }
    ],

    'Téléphones': [
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'Samsung, Apple, Huawei...' },
        { key: 'storage', label: 'Stockage', icon: HardDrive, type: 'select', options: ['32 Go', '64 Go', '128 Go', '256 Go', '512 Go', '1 To'] },
        { key: 'condition', label: 'État', icon: Sparkles, type: 'select', options: ['Neuf (Scellé)', 'Comme neuf', 'Bon état', 'Écran fissuré'] }
    ],
    'Tablettes': [
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'iPad, Samsung...' },
        { key: 'screen', label: 'Taille écran', icon: Maximize, type: 'text', placeholder: '10 pouces...' },
        { key: 'storage', label: 'Stockage', icon: HardDrive, type: 'select', options: ['32 Go', '64 Go', '128 Go', '256 Go'] }
    ],
    'Ordinateurs': [
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'HP, Dell, Apple...' },
        { key: 'processor', label: 'Processeur', icon: Zap, type: 'text', placeholder: 'Core i5, Ryzen 7...' },
        { key: 'ram', label: 'RAM', icon: Layers, type: 'select', options: ['4 Go', '8 Go', '16 Go', '32 Go'] }
    ],
    'TV & Home Cinéma': [
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'Samsung, LG, Sony...' },
        { key: 'size', label: 'Taille (Pouces)', icon: Maximize, type: 'number', placeholder: '55' },
        { key: 'smart', label: 'Smart TV', icon: Zap, type: 'select', options: ['Oui', 'Non'] }
    ],
    'Consoles & Jeux': [
        { key: 'platform', label: 'Plateforme', icon: Zap, type: 'select', options: ['PS5', 'PS4', 'Xbox', 'Switch', 'PC'] },
        { key: 'condition', label: 'État', icon: Sparkles, type: 'select', options: ['Neuf', 'Occasion'] }
    ],

    'Meubles & Canapés': [
        { key: 'material', label: 'Matière', icon: Layers, type: 'text', placeholder: 'Bois rouge, Métal, Verre...' },
        { key: 'dimensions', label: 'Dimensions (L × l × H)', icon: Ruler, type: 'text', placeholder: 'Ex. 200 × 90 × 75 cm' },
        { key: 'condition', label: 'État', icon: Sparkles, type: 'select', options: ['Neuf', 'Très bon état', 'Bon état'] }
    ],
    'Électroménager': [
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'Samsung, LG, Hisense...' },
        { key: 'energy', label: 'Conso', icon: Zap, type: 'select', options: ['Faible consommation', 'Normale'] }
    ],
    'Animaux': [
        { key: 'type', label: 'Type', icon: Star, type: 'text', placeholder: 'Chien, Chat, Mouton, Cabri...' },
        { key: 'age', label: 'Âge', icon: Clock, type: 'text', placeholder: '2 mois, 1 an...' }
    ],

    'Instruments de musique': [
        { key: 'type', label: 'Instrument', icon: Music, type: 'text', placeholder: 'Guitare, Piano...' },
        { key: 'condition', label: 'État', icon: Sparkles, type: 'select', options: ['Neuf', 'Occasion'] }
    ],
    'Livres & Papeterie': [
        { key: 'genre', label: 'Genre', icon: Book, type: 'text', placeholder: 'Roman, Scolaire, Religion...' },
        { key: 'lang', label: 'Langue', icon: Type, type: 'select', options: ['Français', 'Arabe', 'Anglais', 'Shikomori'] }
    ],
    'Voyages & Billets': [
        { key: 'dest', label: 'Destination', icon: Plane, type: 'text', placeholder: 'Dubaï, Tanzanie, France...' },
        { key: 'date', label: 'Départ prévu', icon: Calendar, type: 'text', placeholder: 'JJ/MM/AAAA' }
    ],

    'Fruits & Légumes': [
        { key: 'origin', label: 'Origine', icon: MapPin, type: 'select', options: ['Local (Comores)', 'Importé'] },
        { key: 'unit', label: 'Vendu par', icon: Star, type: 'select', options: ['Kilo', 'Tas', 'Sac', 'Carton'] }
    ],
    'Épices & Vanille': [
        { key: 'type', label: 'Produit', icon: Sparkles, type: 'text', placeholder: 'Vanille, Girofle, Poivre...' },
        { key: 'quality', label: 'Qualité', icon: Star, type: 'select', options: ['Premium', 'Standard', 'Vrac'] }
    ],
    'Plats cuisinés': [
        { key: 'type', label: 'Type', icon: Utensils, type: 'select', options: ['Salé', 'Sucré', 'Traiteur', 'Gâteaux'] },
        { key: 'availability', label: 'Dispo', icon: Clock, type: 'select', options: ['Sur commande', 'Immédiat'] }
    ],
    'Produits frais': [
        { key: 'preservation', label: 'Conservation', icon: Lock, type: 'select', options: ['Frais', 'Congelé', 'Séché'] }
    ],

    'Cours & Formations': [
        { key: 'level', label: 'Niveau', icon: GraduationCap, type: 'select', options: ['Débutant', 'Intermédiaire', 'Avancé'] },
        { key: 'mode', label: 'Format', icon: Layers, type: 'select', options: ['En ligne', 'Présentiel'] }
    ],
    'Réparations': [
        { key: 'domain', label: 'Spécialité', icon: Wrench, type: 'text', placeholder: 'Plomberie, Mécanique, Froid...' },
        { key: 'travel', label: 'Déplacement', icon: Truck, type: 'select', options: ['Oui', 'Non', 'À définir'] }
    ],
    'Transport & Logistique': [
        { key: 'type', label: 'Type', icon: Truck, type: 'select', options: ['Déménagement', 'Livraison Colis', 'Taxi', 'Fret'] },
        { key: 'zone', label: 'Zone', icon: MapPin, type: 'text', placeholder: 'Moroni, Toute l\'île...' }
    ],

    'Parfums': [
        { key: 'brand', label: 'Marque', icon: Type, type: 'text', placeholder: 'Dior, Sauvage...' },
        { key: 'type', label: 'Type', icon: Sparkles, type: 'select', options: ['Eau de Parfum', 'Eau de Toilette', 'Huile', 'Encens/Oud'] },
        { key: 'authenticity', label: 'Authenticité', icon: ShieldCheck, type: 'select', options: ['Original', 'Générique/Copie'] }
    ],
    'Coiffure': [
        { key: 'service', label: 'Service', icon: Scissors, type: 'select', options: ['Tresses', 'Lissage', 'Coupe', 'Perruques', 'Barbe'] },
        { key: 'place', label: 'Lieu', icon: Home, type: 'select', options: ['À domicile', 'Au salon'] }
    ],
    'Onglerie': [
        { key: 'type', label: 'Prestation', icon: Sparkles, type: 'select', options: ['Pose Gel', 'Semi-permanent', 'Manucure simple'] }
    ],

    'Offres d\'emploi': [
        { key: 'contract', label: 'Contrat', icon: Briefcase, type: 'select', options: ['CDI', 'CDD', 'Stage', 'Freelance'] },
        { key: 'sector', label: 'Secteur', icon: Layers, type: 'text', placeholder: 'Commerce, BTP, Santé...' }
    ],
    'Demandes d\'emploi': [
        { key: 'exp', label: 'Expérience', icon: Star, type: 'select', options: ['Débutant', '1-3 ans', '3-5 ans', '+5 ans'] },
        { key: 'diploma', label: 'Diplôme', icon: GraduationCap, type: 'text', placeholder: 'Bac, Licence...' }
    ]
}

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
        <Image src={url} alt="Product photo" fill className="object-cover pointer-events-none" />
        
        <div className="absolute bottom-0 w-full bg-black/30 h-5 flex items-center justify-center pointer-events-none">
            <GripHorizontal className="text-white/80" size={12} />
        </div>

        <button 
            type="button"
            aria-label="Remove photo"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onRemove() }} 
            className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full z-10 hover:bg-red-500 transition active:scale-90"
        >
            <X size={12} />
        </button>
      </div>
    )
}

export default function PublierClient() {
  const supabase = createClient()
  const router = useRouter()
  
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false)
  const [isRephrasing, setIsRephrasing] = useState(false) 
  const [images, setImages] = useState<{ id: string, url: string }[]>([])
  const [isPro, setIsPro] = useState(false)
  const [isBanned, setIsBanned] = useState(false)
  const [adsCount, setAdsCount] = useState(0)
  
  const fileInputRef = useRef<HTMLInputElement>(null)
  const descriptionEditedByUser = useRef(false)
  const generatedDescription = useRef('')
  const lastGeneratedInput = useRef('')
  const generationRequestId = useRef(0)

  const [formData, setFormData] = useState({
    title: '', price: '', description: '', category_id: '1', sub_category: '',
    location_island: 'Ngazidja', location_city: '', whatsapp_number: '',
    delivery_estimate: '5 à 7 jours'
  })
  
  const [customSubCat, setCustomSubCat] = useState('')
  const [specs, setSpecs] = useState<Record<string, string>>({})
  const autoFilledSpecs = useRef<Record<string, string>>({})
  const manuallyEditedSpecs = useRef(new Set<string>())
  const autoFillContext = useRef(JSON.stringify([formData.category_id, formData.sub_category]))
  const lastAutoFillInput = useRef('')

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 10 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } })
  )

  const currentSubCats = SUB_CATEGORIES[parseInt(formData.category_id)] || []
  const currentSpecFields = useMemo(
    () => (SPECIFIC_FIELDS[formData.sub_category] || []).filter(
      field => !field.visibleForPartCategories || field.visibleForPartCategories.includes(specs.part_category)
    ),
    [formData.sub_category, specs.part_category]
  )
  const suggestedCat = useMemo(() => detectCategoryAndSubCategory(formData.title), [formData.title])
  const updateSpec = (key: string, value: string) => {
    if (key !== 'part_category') {
      manuallyEditedSpecs.current.add(key)
      delete autoFilledSpecs.current[key]
    }

    setSpecs(prev => ({
      ...prev,
      [key]: value,
      ...(key === 'part_category' ? { mount_position: '', mount_side: '' } : {}),
    }))
  }

  useEffect(() => {
    const contextKey = JSON.stringify([formData.category_id, formData.sub_category])
    const inputKey = JSON.stringify([formData.category_id, formData.sub_category, formData.title])
    if (inputKey === lastAutoFillInput.current) return

    const contextChanged = contextKey !== autoFillContext.current
    const currentSpecs = contextChanged ? {} : specs
    if (contextChanged) {
      autoFillContext.current = contextKey
      autoFilledSpecs.current = {}
      manuallyEditedSpecs.current.clear()
      setCustomSubCat('')
    }
    lastAutoFillInput.current = inputKey

    const fields = SPECIFIC_FIELDS[formData.sub_category] || []
    const availableKeys = new Set(fields.map(field => field.key))
    const suggestions = Object.fromEntries(
      Object.entries(detectProductSpecValues(formData.title, formData.sub_category))
        .filter(([key]) => availableKeys.has(key))
    )
    const nextSpecs = { ...currentSpecs }
    const nextAutoFilledSpecs: Record<string, string> = {}

    if (!contextChanged) {
      for (const [key, previousValue] of Object.entries(autoFilledSpecs.current)) {
        if (currentSpecs[key] === previousValue && !manuallyEditedSpecs.current.has(key)) {
          const nextValue = suggestions[key]
          if (nextValue) {
            nextSpecs[key] = nextValue
            nextAutoFilledSpecs[key] = nextValue
          } else {
            delete nextSpecs[key]
          }
        }
      }
    }

    for (const [key, value] of Object.entries(suggestions)) {
      if (manuallyEditedSpecs.current.has(key)) continue
      if (!nextSpecs[key]?.trim()) {
        nextSpecs[key] = value
        nextAutoFilledSpecs[key] = value
      } else if (nextSpecs[key] === autoFilledSpecs.current[key]) {
        nextAutoFilledSpecs[key] = value
      }
    }

    autoFilledSpecs.current = nextAutoFilledSpecs
    if (JSON.stringify(nextSpecs) !== JSON.stringify(specs)) setSpecs(nextSpecs)
  }, [formData.title, formData.category_id, formData.sub_category, specs])

  const descriptionInput = useMemo(() => {
    const title = formData.title.trim()
    const category = CATEGORIES_LIST.find(cat => cat.id.toString() === formData.category_id)?.label
    const subCategory = formData.sub_category === 'Autre' ? customSubCat.trim() : formData.sub_category

    if (!title || !category || !subCategory) return null

    const activeFieldKeys = new Set(currentSpecFields.map(field => field.key))
    const detailEntries = Object.entries(specs)
      .filter(([key]) => activeFieldKeys.has(key))
      .map(([key, value]): [string, string] => [
        SPECIFIC_FIELDS[formData.sub_category]?.find(field => field.key === key)?.label || key,
        value.trim(),
      ])
      .filter(([, value]) => value)

    if (formData.price.trim()) detailEntries.push(['Prix affiché (€)', formData.price.trim()])
    detailEntries.push(['Délai de livraison', formData.delivery_estimate])
    if (formData.location_city.trim()) detailEntries.push(['Ville', formData.location_city.trim()])

    const details = Object.fromEntries(detailEntries)

    return { title, category, subCategory, details }
  }, [
    formData.title,
    formData.category_id,
    formData.sub_category,
    formData.price,
    formData.delivery_estimate,
    formData.location_city,
    customSubCat,
    specs,
    currentSpecFields,
  ])

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/auth'); return }

      const { data: profile } = await supabase.from('profiles').select('is_pro, is_banned, phone_number').eq('id', user.id).single()
      setIsPro(profile?.is_pro || false)
      setIsBanned(profile?.is_banned || false)
      
      if (profile?.phone_number) {
        setFormData(prev => ({ ...prev, whatsapp_number: profile.phone_number }))
      }

      const { count } = await supabase.from('products').select('*', { count: 'exact', head: true }).eq('user_id', user.id)
      setAdsCount(count || 0)
      
      setLoading(false)
    }
    checkUser()
  }, [router, supabase])

  useEffect(() => {
    if (!descriptionInput || descriptionEditedByUser.current) {
      setIsGeneratingDescription(false)
      return
    }

    const inputKey = JSON.stringify(descriptionInput)
    if (inputKey === lastGeneratedInput.current) return

    const controller = new AbortController()
    const requestId = ++generationRequestId.current
    const timeoutId = window.setTimeout(async () => {
      setIsGeneratingDescription(true)
      try {
        const response = await fetch('/api/generate-description', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(descriptionInput),
          signal: controller.signal,
        })
        const data = await response.json()

        if (!response.ok) throw new Error(data?.error || 'Génération impossible')
        if (typeof data?.text !== 'string' || !data.text.trim()) {
          throw new Error('Aucune description reçue')
        }
        if (controller.signal.aborted || descriptionEditedByUser.current) return

        const nextDescription = data.text.trim()
        generatedDescription.current = nextDescription
        lastGeneratedInput.current = inputKey
        setFormData(prev => ({ ...prev, description: nextDescription }))
        toast.success('Description générée automatiquement.')
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Product description generation failed:', error)
          toast.error('Impossible de générer la description automatiquement.')
        }
      } finally {
        if (generationRequestId.current === requestId) setIsGeneratingDescription(false)
      }
    }, 900)

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
      if (generationRequestId.current === requestId) {
        generationRequestId.current += 1
        setIsGeneratingDescription(false)
      }
    }
  }, [descriptionInput])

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
      if (!over) return
      if (active.id !== over.id) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isBanned) return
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
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Non connecté")

      if (!isPro) {
          const { count } = await supabase.from('products').select('*', { count: 'exact', head: true }).eq('user_id', user.id)
          if ((count || 0) >= FREE_ADS_LIMIT) {
              toast.error(`Limite atteinte (${FREE_ADS_LIMIT} annonces). Passez PRO !`)
              setLoading(false)
              return 
          }
      }

      let finalDescription = formData.description;
      let specsText = "\n\n--- ✨ CARACTÉRISTIQUES ---\n";
      specsText += `• Délai de livraison : ${formData.delivery_estimate || '5 à 7 jours'}\n`;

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

      const { error: productError } = await supabase.from('products').insert({
          ...formData,
          price: priceKmf,
          description: finalDescription,
          user_id: user.id,
          images: JSON.stringify(images.map(img => img.url)),
          quality_score: check.quality_score,
          sub_category: finalSubCategory 
      })

      if (!productError) {
          trackListingCreated(
             'new_listing', 
             formData.title,
             CATEGORIES_LIST.find(c => c.id.toString() === formData.category_id)?.label || 'Autre',
             parseInt(formData.price)
          )

          await supabase.from('notifications').insert({
            user_id: user.id,
            title: "Annonce en ligne",
            message: `Votre annonce "${formData.title}" est publiée.`,
            type: 'sentinel'
          })

          toast.success('Annonce publiée !')
          router.push('/')
      } else {
          throw productError
      }
      
    } catch {
        toast.error("Erreur lors de la publication.") 
    } finally { 
        setLoading(false) 
    }
  }

  if (loading) return <div className="h-screen flex items-center justify-center bg-transparent"><Loader2 className="animate-spin text-brand dark:text-emerald-400" /></div>

  if (isBanned) {
    return (
        <div className="min-h-screen bg-red-50 dark:bg-red-950/30 flex flex-col items-center justify-center p-6 text-center font-sans">
            <Ban size={32} className="text-red-600 dark:text-red-400 mx-auto mb-4" />
            <h1 className="text-2xl font-black mb-2 dark:text-slate-100">Compte Suspendu</h1>
            <p className="text-gray-500 dark:text-slate-400 mb-6 text-sm font-medium">Contactez le support.</p>
        </div>
    )
  }

  const adsLimitReached = !isPro && adsCount >= FREE_ADS_LIMIT

  return (
    <div className="min-h-screen bg-transparent dark:bg-slate-900 font-sans pb-24 text-gray-900 dark:text-slate-100 transition-colors duration-200">
      <div className="bg-white dark:bg-slate-900 px-4 py-4 sticky top-0 z-30 shadow-sm border-b border-gray-100 dark:border-slate-800 flex items-center gap-3 pt-safe">
        <button onClick={() => router.back()} aria-label="Go back" className="p-2 -ml-2 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition"><ChevronLeft size={24} /></button>
        <h1 className="font-extrabold text-xl text-gray-900 dark:text-slate-100">Publier</h1>
        <div className="ml-auto flex items-center gap-1 text-xs font-bold text-gray-500 dark:text-slate-400 bg-gray-100 dark:bg-slate-800 px-3 py-1 rounded-full">
          {isPro ? <Crown size={12} className="text-yellow-600" /> : <Lock size={12} />}
          {adsCount} / {isPro ? '∞' : FREE_ADS_LIMIT}
        </div>
      </div>

      {adsLimitReached ? (
        <div className="p-6 mt-10 text-center space-y-4">
            <div className="w-16 h-16 bg-amber-50 dark:bg-amber-950/40 rounded-full flex items-center justify-center mx-auto text-amber-600 dark:text-amber-400"><Lock size={32} /></div>
            <h2 className="text-xl font-black">Limite atteinte</h2>
            <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">Vous avez atteint votre limite de {FREE_ADS_LIMIT} annonces gratuites.</p>
            <Link href="/pro" className={uiButtonClasses('primary', 'lg', 'w-full')}>Devenir Vendeur Élite 🚀</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-4 space-y-6 max-w-md mx-auto">
            {/* 1. PHOTOS */}
            <div className="space-y-2">
                <div className="flex justify-between items-end px-1">
                    <label className="text-sm font-bold text-gray-700 dark:text-slate-300">Photos (Maintenez pour déplacer)</label>
                    <span className="text-[10px] font-bold text-gray-500 dark:text-slate-400">{images.length} / {isPro ? PRO_PHOTOS_LIMIT : FREE_PHOTOS_LIMIT}</span>
                </div>
                
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={images.map(i => i.id)} strategy={horizontalListSortingStrategy}>
                        <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide items-center touch-pan-x select-none">
                            <button type="button" onClick={() => fileInputRef.current?.click()} aria-label="Add photo" className="w-24 h-24 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center shrink-0 transition bg-gray-100 dark:bg-slate-800 border-gray-300 dark:border-slate-700 cursor-pointer active:scale-95 hover:bg-gray-200/50 dark:hover:bg-slate-700/50">
                                {uploading ? <Loader2 className="animate-spin text-brand dark:text-emerald-400" /> : <Camera className="text-gray-500 dark:text-slate-400" />}
                            </button>
                            {images.map((img) => (
                                <SortableImage key={img.id} id={img.id} url={img.url} onRemove={() => setImages(items => items.filter(i => i.id !== img.id))} />
                            ))}
                        </div>
                    </SortableContext>
                </DndContext>
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" multiple aria-label="Upload product photos" />
            </div>

            {/* 2. INFOS PRINCIPALES */}
            <div className="bg-white dark:bg-slate-800/90 p-5 rounded-card shadow-card border border-gray-100 dark:border-slate-700/60 space-y-4">
                <UiInput
                    label="Titre"
                    type="text"
                    startAdornment={<Type size={18} aria-hidden="true" />}
                    placeholder="iPhone 12 Pro..."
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

                {suggestedCat && (formData.category_id !== suggestedCat.categoryId || formData.sub_category !== suggestedCat.subCategory) && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-2xl border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-300 animate-in fade-in slide-in-from-top-2 duration-300">
                        <div className="flex items-center gap-1.5 font-bold">
                            <Sparkles size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Suggestion IA : <strong className="text-emerald-700 dark:text-emerald-300">{suggestedCat.label}</strong></span>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setFormData(prev => ({ ...prev, category_id: suggestedCat.categoryId, sub_category: suggestedCat.subCategory }))
                                toast.success(`Catégorie sélectionnée : ${suggestedCat.label}`)
                            }}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-wider transition active:scale-95 shrink-0 shadow-sm"
                        >
                            Appliquer
                        </button>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                    <UiSelect
                        label="Catégorie"
                        value={formData.category_id}
                        onChange={e => setFormData({ ...formData, category_id: e.target.value, sub_category: '' })}
                    >
                        {CATEGORIES_LIST.map(cat => (<option key={cat.id} value={cat.id.toString()}>{cat.label}</option>))}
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
                        placeholder="Ex: Drone, Tondeuse, Groupe électrogène..."
                        value={customSubCat}
                        onChange={e => setCustomSubCat(e.target.value)}
                        autoFocus
                    />
                )}

                {currentSpecFields.length > 0 && formData.sub_category !== 'Autre' && (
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
                                        {field.options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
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

                <UiSelect
                    label="Estimation de livraison"
                    startAdornment={<Truck size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />}
                    value={formData.delivery_estimate}
                    onChange={e => setFormData({ ...formData, delivery_estimate: e.target.value })}
                >
                    <option value="3 à 5 jours">3 à 5 jours (Express / En stock)</option>
                    <option value="5 à 7 jours">5 à 7 jours (Standard)</option>
                    <option value="10 à 15 jours">10 à 15 jours (Sur commande / Import court)</option>
                    <option value="45 à 50 jours">45 à 50 jours (Sur commande / Import maritime)</option>
                </UiSelect>
            </div>

            {/* 4. LOCALISATION */}
            <div className="bg-white dark:bg-slate-800/90 p-5 rounded-card shadow-card border border-gray-100 dark:border-slate-700/60 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <UiSelect
                        label="Île"
                        value={formData.location_island}
                        onChange={e => setFormData({...formData, location_island: e.target.value})}
                    >
                        <option value="Ngazidja">Ngazidja</option>
                        <option value="Ndzouani">Ndzouani</option>
                        <option value="Mwali">Mwali</option>
                        <option value="Maore">Maore</option>
                    </UiSelect>
                    <UiInput
                        label="Ville"
                        type="text"
                        placeholder="Moroni"
                        value={formData.location_city}
                        onChange={e => setFormData({...formData, location_city: e.target.value})}
                    />
                </div>
                <div>
                    <div className="mb-1 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wide text-gray-700 dark:text-slate-300">WhatsApp</span>
                        <Link href="/compte" className="text-[11px] text-brand-700 dark:text-emerald-400 hover:underline flex items-center gap-1 font-bold"><AlertCircle size={11} aria-hidden="true" /> Modifier</Link>
                    </div>
                    <UiInput
                        aria-label="Numéro WhatsApp (modifiable depuis votre compte)"
                        startAdornment={<Phone size={18} aria-hidden="true" />}
                        endAdornment={<Lock size={14} aria-hidden="true" />}
                        value={formData.whatsapp_number}
                        readOnly
                        disabled
                    />
                </div>
            </div>

            {/* 5. DESCRIPTION */}
            <div className="space-y-2">
                <div className="flex justify-between items-center mb-1 px-1">
                    <label htmlFor="listing-description" className="text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide">Description Prestige</label>
                    <div className="flex items-center gap-2">
                        {isGeneratingDescription && (
                            <span role="status" className="flex items-center gap-1 text-[10px] font-bold text-brand dark:text-emerald-400">
                                <Loader2 size={12} className="animate-spin" />
                                Génération…
                            </span>
                        )}
                        <button type="button" onClick={handleRephrase} disabled={isRephrasing || isGeneratingDescription} aria-label="Améliorer la description avec l'IA" className="flex items-center gap-1 text-[10px] font-black text-blue-700 dark:text-blue-400 uppercase bg-blue-50 dark:bg-blue-950/40 px-3 py-1.5 rounded-full border border-blue-100 dark:border-blue-900/50 transition-all active:scale-95 disabled:opacity-60">
                        {isRephrasing ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />}
                        Sublimer
                        </button>
                    </div>
                </div>
                <UiTextarea
                    id="listing-description"
                    className="min-h-40!"
                    placeholder="Décrivez votre produit avec élégance..."
                    value={formData.description}
                    onChange={e => {
                        descriptionEditedByUser.current = e.target.value !== generatedDescription.current
                        setFormData({...formData, description: e.target.value})
                    }}
                />
                <p className="px-1 text-[11px] text-gray-500 dark:text-slate-400">
                    Générée automatiquement avec le titre, la catégorie et la sous-catégorie. Les détails renseignés affinent le résultat.
                </p>
            </div>

            <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-2xl p-4 flex items-start gap-3">
                <ShieldCheck className="text-amber-600 dark:text-amber-400 mt-0.5" size={20} />
                <div>
                    <p className="text-amber-900 dark:text-amber-300 text-[10px] font-black uppercase tracking-tight">Audit Sentinelle Actif</p>
                    <p className="text-amber-800 dark:text-amber-400 text-[11px] font-medium leading-tight mt-0.5">La conformité et le prestige de votre annonce sont vérifiés en temps réel.</p>
                </div>
            </div>

            <UiButton type="submit" size="lg" loading={loading} disabled={isRephrasing || isGeneratingDescription} className="w-full uppercase tracking-widest text-sm shadow-xl shadow-brand/30">
                {loading ? 'Publication...' : "Publier l'annonce"}
            </UiButton>
        </form>
      )}
    </div>
  )
}
