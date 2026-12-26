import { Type, Layers, Calendar, Gauge, Fuel, Truck, Zap, Anchor, Ruler, Clock, ShieldCheck, Lock, Wrench, MapPin, Maximize, Home, Shirt, Star, Gem, Watch, HardDrive, Sparkles, Music, Book, Plane, Utensils, GraduationCap, Scissors, Briefcase, type LucideIcon } from 'lucide-react'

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


const select = (key: string, label: string, options: string[], icon: LucideIcon = Layers): SpecField =>
  ({ key, label, options, icon, type: 'select' })
const text = (key: string, label: string, placeholder: string, icon: LucideIcon = Type): SpecField =>
  ({ key, label, placeholder, icon, type: 'text' })
const number = (key: string, label: string, placeholder: string, icon: LucideIcon = Maximize): SpecField =>
  ({ key, label, placeholder, icon, type: 'number' })
const availability = select('availability', 'Disponibilité', ['Disponible immédiatement', 'Disponible à une date précise', 'Sur demande'], Calendar)
const availableFrom = text('available_from', 'Disponible à partir du', 'JJ/MM/AAAA', Calendar)
const rentalPeriod = select('period', 'Tarif par', ['Nuit', 'Semaine', 'Mois'], Calendar)
const condition = select('condition', 'État', ['Neuf', 'Comme neuf', 'Bon état', 'À remettre en état'], Sparkles)
const serviceMode = select('mode', 'Mode de prestation', ['Sur place', 'À domicile', 'En ligne', 'À convenir'])
const fulfillment = select('delivery_estimate', 'Délai de livraison', ['3 à 5 jours', '5 à 7 jours', '10 à 15 jours', '45 à 50 jours', 'Retrait sur place'], Truck)

const overrides: Record<string, SpecField[]> = {
  'Vente Maison': [number('surface', 'Surface (m²)', '120'), number('rooms', 'Pièces', '4'), select('titre', 'Titre de propriété', ['Titré/Borné', 'Papier Comorien', 'En cours', 'Non titré'])],
  'Vente Appartement': [number('surface', 'Surface (m²)', '80'), number('rooms', 'Pièces', '3'), number('floor', 'Étage', '2')],
  'Location Maison': [number('rooms', 'Chambres', '3'), select('furnished', 'Meublé', ['Oui', 'Non', 'Partiellement']), rentalPeriod],
  'Location Appartement': [number('rooms', 'Chambres', '2'), select('furnished', 'Meublé', ['Oui', 'Non', 'Partiellement']), rentalPeriod],
  'Location Vacances': [number('capacity', 'Voyageurs maximum', '4', Home), number('bedrooms', 'Chambres', '2', Home), rentalPeriod, select('furnished', 'Meublé', ['Oui', 'Non', 'Partiellement']), select('wifi', 'Wi-Fi', ['Oui', 'Non'])],
  'Bureaux & Commerces': [number('surface', 'Surface (m²)', '50'), select('purpose', 'Transaction', ['Vente', 'Location']), rentalPeriod, select('location', 'Emplacement', ['Bord de route', 'Centre-ville', 'Quartier calme'])],
  'Colocation': [number('capacity', 'Places disponibles', '1'), select('furnished', 'Meublé', ['Oui', 'Non', 'Partiellement']), select('period', 'Tarif par', ['Nuit', 'Semaine', 'Mois'], Calendar)],
  'Location Véhicules': [select('period', 'Tarif par', ['Jour', 'Semaine', 'Mois'], Calendar), text('model', 'Modèle', 'Toyota Yaris')],
  'Vélos & Trottinettes': [text('brand', 'Marque', 'Marque ou modèle'), condition],
  'Enfant & Bébé': [text('size', 'Taille / âge', '2 ans, 98 cm', Shirt), condition],
  'Sacs & Accessoires': [text('material', 'Matière', 'Cuir, tissu'), condition],
  'Lingerie': [text('size', 'Taille', 'S, M, L'), select('condition', 'État', ['Neuf', 'Emballage scellé'])],
  'Sportswear': [text('size', 'Taille', 'S, M, L'), condition],
  'Batteries & Pièces': [text('compatibility', 'Compatibilité', 'Modèle compatible'), condition],
  'Appareils Photo': [text('brand', 'Marque / modèle', 'Canon, Sony'), condition],
  'Audio & Son': [text('brand', 'Marque / modèle', 'JBL, Sony'), condition],
  'Accessoires Info': [text('type', 'Type d’accessoire', 'Clavier, souris'), condition],
  'Objets Connectés': [text('brand', 'Marque / modèle', 'Modèle'), condition],
  'Décoration': [text('material', 'Matière', 'Bois, métal'), condition],
  'Bricolage & Outils': [text('type', 'Type', 'Outil manuel ou électrique'), condition],
  'Jardin & Plantes': [text('type', 'Plante / article', 'Type de plante ou article')],
  'Linge de maison': [text('size', 'Dimensions', '200 × 200 cm'), condition],
  'Arts de la table': [text('material', 'Matière', 'Céramique, verre'), condition],
  'Sports & Fitness': [text('type', 'Type d’article', 'Tapis, équipement sportif'), condition],
  'Jeux & Jouets': [text('age', 'Âge conseillé', '3 ans et plus'), condition],
  'Voyages & Billets': [text('dest', 'Destination', 'Destination'), text('date', 'Date prévue', 'JJ/MM/AAAA', Calendar)],
  'Chasse & Pêche': [text('type', 'Type d’article', 'Précisez le type'), condition],
  'Collections & Art': [text('type', 'Type', 'Peinture, objet de collection'), condition],
  'Épicerie': [text('unit', 'Conditionnement', 'Paquet, kilo')],
  'Boissons': [text('volume', 'Contenance', '1 L'), text('unit', 'Conditionnement', 'Bouteille, lot')],
  'Miel & Confitures': [text('volume', 'Contenance', '500 g'), text('origin', 'Origine', 'Local, importé')],
  'Pâtisserie': [select('availability', 'Commande', ['Disponible immédiatement', 'Sur commande']), text('unit', 'Vendu par', 'Pièce, boîte')],
  'Déménagement & Transport': [text('zone', 'Zone desservie', 'Moroni, toute l’île'), select('mode', 'Prestation', ['Sur devis', 'Tarif fixe'])],
  'Événements & Mariage': [text('type', 'Prestation', 'Décoration, organisation'), serviceMode],
  'Ménage & Aide': [text('type', 'Prestation', 'Ménage, aide à domicile'), serviceMode],
  'Couture & Retouches': [text('type', 'Prestation', 'Retouches, confection'), serviceMode],
  'Santé & Bien-être': [text('type', 'Prestation', 'Type de séance'), serviceMode],
  'Coiffure & Cheveux': [select('service', 'Prestation', ['Tresses', 'Coupe', 'Lissage', 'Barbe', 'Perruques']), select('place', 'Lieu', ['À domicile', 'Au salon'])],
  'Maquillage': [text('brand', 'Marque / prestation', 'Marque ou prestation'), text('type', 'Type', 'Maquillage, produit')],
  'Soins Visage & Corps': [text('type', 'Soin / produit', 'Type de soin'), text('brand', 'Marque ou prestataire', 'Nom')],
  'Matériel Pro Beauté': [text('type', 'Type de matériel', 'Type'), condition],
  'Hygiène & Bien-être': [text('type', 'Type de produit', 'Type'), text('unit', 'Conditionnement', 'Unité, lot')],
  'Services Pro': [text('sector', 'Secteur', 'Commerce, administration'), serviceMode],
  'Stages & Alternance': [select('contract', 'Type', ['Stage', 'Alternance']), text('sector', 'Secteur', 'Secteur'), text('duration', 'Durée', '3 mois')],
  'Freelance & Prestations': [text('sector', 'Spécialité', 'Domaine'), serviceMode],
}
const fields: Record<string, SpecField[]> = {
  ...SPECIFIC_FIELDS,
  ...overrides,
  'Réparations & Dépannage': SPECIFIC_FIELDS['Réparations'],
}
export function getListingFields(categoryId: string, subCategory: string, values?: Record<string, string>): SpecField[] {
  if (!subCategory) return []
  if (subCategory === 'Autre') {
    if (['1', '2', '8'].includes(categoryId)) return values && values.availability !== 'Disponible à une date précise' ? [availability] : [availability, availableFrom]
    return ['3', '4', '5', '6', '7', '9'].includes(categoryId) ? [fulfillment] : []
  }
  const base = [...(fields[subCategory] || [])]
  if (categoryId === '2') base.push(availability, availableFrom)
  else if (categoryId === '1') {
    if (subCategory === 'Pièces Détachées') base.push(fulfillment)
    else base.push(availability, availableFrom)
  }
  else if (categoryId === '9' && ['Coiffure & Cheveux', 'Onglerie', 'Soins Visage & Corps'].includes(subCategory)) base.push(availability, availableFrom)
  else if (categoryId === '6' && subCategory === 'Voyages & Billets') base.push(availability, availableFrom)
  else if (categoryId === '8') base.push(availability, availableFrom)
  else if (['3', '4', '5', '6', '7', '9'].includes(categoryId)) {
    if (!base.some(field => field.key === 'availability')) base.push(fulfillment)
  }
  return base.filter((field, index) => base.findIndex(item => item.key === field.key) === index &&
    (field.key !== 'available_from' || !values || values.availability === 'Disponible à une date précise') &&
    (field.key !== 'period' || subCategory !== 'Bureaux & Commerces' || !values || values.purpose === 'Location'))
}

export { CATEGORIES_LIST, SUB_CATEGORIES }
