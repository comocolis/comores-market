type BrandRule = readonly [terms: string[], brand: string];

const BRAND_RULES: Record<string, BrandRule[]> = {
  'Téléphones': [
    [['iphone', 'apple'], 'Apple'],
    [['samsung', 'galaxy'], 'Samsung'],
    [['xiaomi', 'redmi', 'poco'], 'Xiaomi'],
    [['huawei'], 'Huawei'],
    [['oppo'], 'Oppo'],
    [['realme'], 'Realme'],
    [['pixel'], 'Google'],
    [['oneplus'], 'OnePlus'],
  ],
  'Tablettes': [
    [['ipad', 'apple'], 'Apple'],
    [['samsung', 'galaxy tab'], 'Samsung'],
    [['huawei'], 'Huawei'],
    [['lenovo'], 'Lenovo'],
    [['surface'], 'Microsoft'],
  ],
  'Ordinateurs': [
    [['macbook', 'imac', 'apple'], 'Apple'],
    [['hp'], 'HP'],
    [['dell'], 'Dell'],
    [['lenovo'], 'Lenovo'],
    [['asus'], 'Asus'],
    [['acer'], 'Acer'],
    [['surface'], 'Microsoft'],
  ],
  'TV & Home Cinéma': [
    [['samsung'], 'Samsung'],
    [['lg'], 'LG'],
    [['sony'], 'Sony'],
    [['hisense'], 'Hisense'],
    [['tcl'], 'TCL'],
    [['philips'], 'Philips'],
    [['panasonic'], 'Panasonic'],
  ],
  'Électroménager': [
    [['samsung'], 'Samsung'],
    [['lg'], 'LG'],
    [['hisense'], 'Hisense'],
    [['bosch'], 'Bosch'],
    [['whirlpool'], 'Whirlpool'],
    [['haier'], 'Haier'],
    [['midea'], 'Midea'],
  ],
  'Voitures': [
    [['toyota'], 'Toyota'],
    [['peugeot'], 'Peugeot'],
    [['renault'], 'Renault'],
    [['mercedes'], 'Mercedes'],
    [['bmw'], 'BMW'],
    [['audi'], 'Audi'],
    [['nissan'], 'Nissan'],
    [['hyundai'], 'Hyundai'],
    [['kia'], 'Kia'],
    [['dacia'], 'Dacia'],
    [['ford'], 'Ford'],
    [['volkswagen', 'vw'], 'Volkswagen'],
    [['citroen'], 'Citroën'],
    [['honda'], 'Honda'],
  ],
  'Motos & Scooters': [
    [['yamaha', 'tmax'], 'Yamaha'],
    [['honda'], 'Honda'],
    [['kawasaki'], 'Kawasaki'],
    [['suzuki'], 'Suzuki'],
    [['vespa'], 'Vespa'],
    [['ktm'], 'KTM'],
    [['harley davidson'], 'Harley-Davidson'],
    [['bmw'], 'BMW'],
  ],
  'Pièces Détachées': [
    [['brembo'], 'Brembo'],
    [['bosch'], 'Bosch'],
    [['valeo'], 'Valeo'],
    [['skf'], 'SKF'],
    [['luk'], 'LuK'],
    [['michelin'], 'Michelin'],
  ],
  'Chaussures': [
    [['nike'], 'Nike'],
    [['adidas'], 'Adidas'],
    [['puma'], 'Puma'],
    [['jordan'], 'Jordan'],
    [['new balance'], 'New Balance'],
    [['converse'], 'Converse'],
    [['reebok'], 'Reebok'],
  ],
  'Vêtements Homme': [
    [['zara'], 'Zara'],
    [['h&m'], 'H&M'],
    [['lacoste'], 'Lacoste'],
    [['nike'], 'Nike'],
    [['adidas'], 'Adidas'],
  ],
  'Vêtements Femme': [
    [['mango'], 'Mango'],
    [['shein'], 'Shein'],
    [['zara'], 'Zara'],
    [['h&m'], 'H&M'],
    [['nike'], 'Nike'],
  ],
  'Montres & Bijoux': [
    [['rolex'], 'Rolex'],
    [['seiko'], 'Seiko'],
    [['casio'], 'Casio'],
    [['tissot'], 'Tissot'],
    [['cartier'], 'Cartier'],
    [['fossil'], 'Fossil'],
  ],
  Parfums: [
    [['dior'], 'Dior'],
    [['chanel'], 'Chanel'],
    [['yves saint laurent', 'ysl'], 'Yves Saint Laurent'],
    [['armani'], 'Armani'],
    [['gucci'], 'Gucci'],
    [['lancome'], 'Lancôme'],
    [['hugo boss'], 'Hugo Boss'],
  ],
};

const CAR_MODELS: Record<string, Array<readonly [term: string, model: string]>> = {
  Toyota: [
    ['land cruiser', 'Land Cruiser'], ['corolla', 'Corolla'], ['yaris', 'Yaris'],
    ['rav4', 'RAV4'], ['hilux', 'Hilux'], ['verso', 'Verso'], ['camry', 'Camry'],
    ['auris', 'Auris'], ['avensis', 'Avensis'], ['vitz', 'Vitz'],
  ],
  Peugeot: [
    ['3008', '3008'], ['2008', '2008'], ['208', '208'], ['308', '308'],
    ['206', '206'], ['207', '207'], ['301', '301'], ['partner', 'Partner'], ['508', '508'],
  ],
  Renault: [
    ['clio', 'Clio'], ['megane', 'Mégane'], ['captur', 'Captur'],
    ['kangoo', 'Kangoo'], ['twingo', 'Twingo'], ['laguna', 'Laguna'], ['symbol', 'Symbol'],
  ],
  Mercedes: [
    ['classe a', 'Classe A'], ['classe c', 'Classe C'], ['classe e', 'Classe E'],
    ['gla', 'GLA'], ['glc', 'GLC'], ['gle', 'GLE'], ['sprinter', 'Sprinter'],
  ],
  BMW: [
    ['serie 1', 'Série 1'], ['serie 3', 'Série 3'], ['serie 5', 'Série 5'],
    ['x1', 'X1'], ['x3', 'X3'], ['x5', 'X5'],
  ],
  Audi: [
    ['a1', 'A1'], ['a3', 'A3'], ['a4', 'A4'], ['a6', 'A6'],
    ['q3', 'Q3'], ['q5', 'Q5'], ['q7', 'Q7'],
  ],
  Nissan: [
    ['micra', 'Micra'], ['qashqai', 'Qashqai'], ['patrol', 'Patrol'],
    ['juke', 'Juke'], ['navara', 'Navara'], ['x trail', 'X-Trail'],
  ],
  Hyundai: [
    ['i10', 'i10'], ['i20', 'i20'], ['tucson', 'Tucson'],
    ['santa fe', 'Santa Fe'], ['accent', 'Accent'], ['elantra', 'Elantra'],
  ],
  Kia: [
    ['picanto', 'Picanto'], ['sportage', 'Sportage'], ['rio', 'Rio'], ['sorento', 'Sorento'],
  ],
  Dacia: [['duster', 'Duster'], ['logan', 'Logan'], ['sandero', 'Sandero']],
  Ford: [['fiesta', 'Fiesta'], ['focus', 'Focus'], ['ranger', 'Ranger'], ['escape', 'Escape']],
  Volkswagen: [['golf', 'Golf'], ['polo', 'Polo'], ['passat', 'Passat'], ['tiguan', 'Tiguan']],
  Honda: [['civic', 'Civic'], ['accord', 'Accord'], ['crv', 'CR-V'], ['hrv', 'HR-V']],
};

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/²/g, '2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function containsTerm(normalizedTitle: string, term: string): boolean {
  const normalizedTerm = normalizeText(term);
  const escapedTerm = normalizedTerm
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+');

  return new RegExp(`(?:^| )${escapedTerm}(?=$| |\\d)`).test(normalizedTitle);
}

function detectUniqueBrand(title: string, subCategory: string): string | undefined {
  const normalizedTitle = normalizeText(title);
  const matchingBrands = (BRAND_RULES[subCategory] || [])
    .filter(([terms]) => terms.some(term => containsTerm(normalizedTitle, term)))
    .map(([, brand]) => brand);
  const uniqueBrands = [...new Set(matchingBrands)];

  return uniqueBrands.length === 1 ? uniqueBrands[0] : undefined;
}

function findMatchedValue(
  normalizedTitle: string,
  rules: Array<readonly [RegExp, string]>
): string | undefined {
  return rules.find(([pattern]) => pattern.test(normalizedTitle))?.[1];
}

export function detectProductSpecValues(title: string, subCategory: string): Record<string, string> {
  const normalizedTitle = normalizeText(title);
  const fields = new Set<string>();
  const detected: Record<string, string> = {};
  const add = (key: string, value: string | undefined) => {
    if (value) {
      fields.add(key);
      detected[key] = value;
    }
  };

  const brand = detectUniqueBrand(title, subCategory);
  add('brand', brand);

  if (subCategory === 'Voitures') {
    const models = Object.entries(CAR_MODELS)
      .flatMap(([make, entries]) => entries
        .filter(([term]) => containsTerm(normalizedTitle, term))
        .map(([, model]) => ({ make, model })));
    const uniqueModels = models.filter((candidate, index) =>
      models.findIndex(other => other.make === candidate.make && other.model === candidate.model) === index
    );

    if (uniqueModels.length === 1 && (!brand || brand === uniqueModels[0].make)) {
      add('brand', brand || uniqueModels[0].make);
      add('model', uniqueModels[0].model);
    }

    const year = normalizedTitle.match(/\b(19[89]\d|20[0-2]\d)\b/)?.[1];
    if (year) add('year', year);

    const mileage = normalizedTitle.match(/\b(\d{1,3}(?: \d{3})+|\d+)\s*km\b/)?.[1];
    if (mileage) add('mileage', mileage.replace(/\s/g, ''));

    add('fuel', findMatchedValue(normalizedTitle, [
      [/\bdiesel\b/, 'Diesel'],
      [/\bessence\b/, 'Essence'],
      [/\bhybride\b/, 'Hybride'],
      [/\belectrique\b/, 'Électrique'],
    ]));
    add('transmission', findMatchedValue(normalizedTitle, [
      [/\bautomatique\b/, 'Automatique'],
      [/\bmanuelle\b/, 'Manuelle'],
    ]));
  }

  if (subCategory === 'Téléphones' || subCategory === 'Tablettes') {
    const storageMatch = normalizedTitle.match(/\b(1)\s*(?:to|tb)\b|\b(32|64|128|256|512)\s*(?:go|gb)\b/);
    const storage = storageMatch?.[1] ? '1 To' : storageMatch?.[2] ? `${storageMatch[2]} Go` : undefined;
    add('storage', storage);
  }

  if (subCategory === 'Téléphones' || subCategory === 'Consoles & Jeux' || subCategory === 'Chaussures') {
    const fieldOptions: Record<string, string[]> = {
      'Téléphones': ['Neuf (Scellé)', 'Comme neuf', 'Bon état', 'Écran fissuré'],
      'Consoles & Jeux': ['Neuf', 'Occasion'],
      Chaussures: ['Neuf', 'Très bon état', 'Bon état'],
    };
    const conditions: Array<readonly [RegExp, string]> = [
      [/\bcomme neuf\b/, 'Comme neuf'],
      [/\bneuf scelle\b/, 'Neuf (Scellé)'],
      [/\btres bon etat\b/, 'Très bon état'],
      [/\bbon etat\b/, 'Bon état'],
      [/\becran fissure\b/, 'Écran fissuré'],
      [/\boccasion\b/, 'Occasion'],
      [/\bneuf\b/, 'Neuf'],
    ];
    const availableOptions = fieldOptions[subCategory] || [];
    add('condition', conditions.find(([pattern, value]) =>
      pattern.test(normalizedTitle) && availableOptions.includes(value)
    )?.[1]);
  }

  if (subCategory === 'Motos & Scooters') {
    const cc = normalizedTitle.match(/\b(50|125|250|300|500|600|650|700|750|1000)\s*cc\b/)?.[1];
    if (cc) {
      const value = Number(cc) >= 1000 ? '1000 cc+' : Number(cc) >= 600 ? '600 cc+' : `${cc} cc`;
      if (value !== '500 cc' || containsTerm(normalizedTitle, 'tmax')) {
        add('cc', value === '500 cc' ? '500 cc (TMAX)' : value);
      }
    } else if (containsTerm(normalizedTitle, 'tmax')) {
      add('cc', '500 cc (TMAX)');
    }
  }

  if (subCategory === 'Ordinateurs') {
    const processor = normalizedTitle.match(/\b(?:intel )?(?:core )?i[3579](?: ?\d{4,5}[a-z]?)?\b|\bryzen ?[3579](?: ?\d{3,4}[a-z]?)?\b/)?.[0];
    if (processor) add('processor', processor.replace(/\bi([3579])\b/, 'Core i$1'));

    const ram = normalizedTitle.match(/\b(4|8|16|32)\s*(?:go|gb)\s*ram\b|\bram\s*(4|8|16|32)\s*(?:go|gb)?\b/);
    add('ram', ram?.[1] || ram?.[2] ? `${ram[1] || ram[2]} Go` : undefined);
  }

  if (subCategory === 'TV & Home Cinéma') {
    const screenSize = normalizedTitle.match(/\b(\d{2,3})\s*(?:pouces|inch|")\b/)?.[1];
    add('size', screenSize);
    if (/\b(?:smart tv|android tv)\b/.test(normalizedTitle)) add('smart', 'Oui');
  }

  if (subCategory === 'Consoles & Jeux') {
    add('platform', findMatchedValue(normalizedTitle, [
      [/\bps\s*5\b/, 'PS5'],
      [/\bps\s*4\b/, 'PS4'],
      [/\b(?:xbox|xbox series)\b/, 'Xbox'],
      [/\b(?:nintendo )?switch\b/, 'Switch'],
      [/\bpc\b/, 'PC'],
    ]));
  }

  if (subCategory === 'Chaussures') {
    const size = normalizedTitle.match(/\b(?:pointure|taille)\s*(\d{2})\b/)?.[1];
    add('size', size);
  }

  if (subCategory === 'Vêtements Homme' || subCategory === 'Vêtements Femme') {
    const size = normalizedTitle.match(/\b(?:taille|size)\s*(xs|s|m|l|xl|xxl|34|36|38|40|42)\b/)?.[1];
    if (size) add('size', size.toUpperCase());
  }

  if (['Vente Maison', 'Vente Appartement', 'Vente Terrain', 'Terrains Agricoles', 'Bureaux & Commerces'].includes(subCategory)) {
    const surface = normalizedTitle.match(/\b(\d+(?:[.,]\d+)?)\s*m2\b/)?.[1];
    add('surface', surface?.replace(',', '.'));
  }

  if (['Vente Maison', 'Vente Appartement', 'Location Maison', 'Location Appartement'].includes(subCategory)) {
    const rooms = normalizedTitle.match(/\b(\d+)\s*(?:pieces?|chambres?)\b/)?.[1];
    add('rooms', rooms);
  }

  if (subCategory === 'Vente Appartement') {
    add('floor', normalizedTitle.match(/\b(\d+)\s*(?:er|eme|e)?\s+etage\b/)?.[1]);
  }

  return Object.fromEntries(Object.entries(detected).filter(([key]) => fields.has(key)));
}
