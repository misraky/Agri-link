export const PUBLIC_CATEGORY_DEFINITIONS = [
  {
    code: '01',
    kind: 'cereals',
    name: 'Cereals and Grains',
    units: 'QUINTAL · KG · BAG',
    sample: 'White Magna Teff, White Maize, Highland Barley',
    hint: 'Teff, maize, wheat, barley · QUINTAL · KG · BAG',
    description: 'Staple highland and lowland grains including teff, maize, wheat, barley, and sorghum.',
  },
  {
    code: '02',
    kind: 'vegetables',
    name: 'Vegetables',
    units: 'KG · QUINTAL · BAG',
    sample: 'Red Shallot Onions, Highland Potatoes, Tomatoes',
    hint: 'Onions, potatoes, tomatoes · KG · QUINTAL · BAG',
    description: 'Farm-fresh red onions, potatoes, tomatoes, peppers, and seasonal market vegetables.',
  },
  {
    code: '03',
    kind: 'fruits',
    name: 'Fruits',
    units: 'KG · PIECE · BAG',
    sample: 'Orchard Citrus, Avocado, Mangoes & Bananas',
    hint: 'Citrus, avocado, mangoes · KG · PIECE · BAG',
    description: 'Fresh orchard and seasonal produce supplied directly by local growers and cooperatives.',
  },
  {
    code: '04',
    kind: 'pulses',
    name: 'Pulses and Legumes',
    units: 'BAG · QUINTAL · KG',
    sample: 'Red Kidney Beans, Chickpeas, Lentils, Fava Beans',
    hint: 'Kidney beans, chickpeas, lentils · BAG · QUINTAL · KG',
    description: 'Protein-rich dried chickpeas, lentils, fava beans, and haricot beans in bulk or retail.',
  },
  {
    code: '05',
    kind: 'oilseeds',
    name: 'Oilseeds',
    units: 'QUINTAL · KG · BAG',
    sample: 'Sesame Seed, Niger Seed, Flaxseed, Sunflower',
    hint: 'Sesame, niger seed, flaxseed · QUINTAL · KG · BAG',
    description: 'Quality oilseed crops such as sesame, niger seed, flaxseed, and sunflower harvests.',
  },
  {
    code: '06',
    kind: 'other',
    name: 'Other Agricultural Products',
    units: 'KG · LITRE · PIECE',
    sample: 'Awi Forest White Honey, Farm Butter, Spices',
    hint: 'Forest honey, farm butter, spices · KG · LITRE · PIECE',
    description: 'Natural forest honey, dairy products, spices, and other farm-origin commodities.',
  },
];

export function normalizeCategoryKey(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/\s+/g, ' ');
}

const META_BY_KEY = new Map(
  PUBLIC_CATEGORY_DEFINITIONS.map((item, idx) => [
    normalizeCategoryKey(item.name),
    { ...item, order: idx },
  ])
);

export function getCategoryMeta(name, fallbackDescription = '') {
  const key = normalizeCategoryKey(name);
  if (META_BY_KEY.has(key)) {
    return META_BY_KEY.get(key);
  }
  if (key === 'honey and dairy') {
    return {
      ...META_BY_KEY.get('other agricultural products'),
      hint: fallbackDescription || 'Natural forest honey, farm butter & dairy',
    };
  }
  return {
    code: '',
    kind: 'custom',
    order: PUBLIC_CATEGORY_DEFINITIONS.length + 1,
    hint: fallbackDescription || 'Agricultural produce category',
  };
}

export function sortCategoriesForDisplay(categories = []) {
  return [...categories].sort((a, b) => {
    const metaA = getCategoryMeta(a.name, a.description);
    const metaB = getCategoryMeta(b.name, b.description);
    if (metaA.order !== metaB.order) {
      return metaA.order - metaB.order;
    }
    return String(a.name || '').localeCompare(String(b.name || ''));
  });
}
