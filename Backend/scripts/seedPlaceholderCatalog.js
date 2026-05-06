/**
 * Seed multiple categories + products using placehold.co images.
 *
 * Template: https://placehold.co/600x400/{bg}/{fg}.png?text={TEXT}&font=Montserrat
 *
 * Requires MONGODB_URI in Backend/.env
 * Run from Backend/:  node scripts/seedPlaceholderCatalog.js
 *                         npm run seed:placeholder
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { Category, Product, computeProductDiscount } from '../src/models/index.js';

const PLACEHOLDER = {
  /** @param {string} text Shown on the image (truncated if long) */
  /** @param {string} bgHex Without # — e.g. 5B8DEF */
  /** @param {string} fgHex Text color — default white */
  image(text, bgHex, fgHex = 'fff') {
    const cleaned = String(text || 'Item')
      .trim()
      .slice(0, 28)
      .replace(/\s+/g, ' ');
    const q = new URLSearchParams({
      text: cleaned,
      font: 'Montserrat',
    }).toString();
    return `https://placehold.co/600x400/${bgHex}/${fgHex}.png?${q}`;
  },
};

function slugify(str) {
  return String(str)
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function requireMongoUri() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing in .env');
  return uri;
}

/**
 * Categories (top-level) with brand colors + themed products per category.
 * Products get images using the SAME category tint for cohesion; text = product short label.
 */
const CATALOG = [
  {
    name: 'Electronics',
    slug: 'electronics',
    bgHex: '2563EB',
    fgHex: 'FFFFFF',
    icon: 'bolt',
    sortOrder: 10,
    products: [
      { name: 'Wireless Bluetooth Earbuds Pro', brand: 'AudioMax', unit: 'set', badge: 'Popular', tags: ['audio', 'wireless'], variants: [['Black', '#111827'], ['Silver', '#9ca3af']], prices: [4999, 5299], stockPair: [40, 36] },
      { name: 'USB-C Fast Charging Hub 7-in-1', brand: 'ConnectOne', unit: 'pc', badge: 'New', tags: ['usb', 'laptop'], variants: [['Space Gray', '#374151'], ['Silver', '#e5e7eb']], prices: [3490, 3490], stockPair: [55, 50] },
      { name: 'Portable Power Bank 20,000 mAh', brand: 'JuiceTech', unit: 'pc', badge: 'Sale', tags: ['battery', 'travel'], variantsIsSize: true, variants: [['20K mAh', '', 4199], ['12K mAh', '', 3199]], compareMul: [1.15, 1.1], stockPair: [38, 44] },
      { name: 'LED Desk Lamp Dimming', brand: 'Lumo', unit: 'pc', badge: null, tags: ['home', 'light'], variants: [['Warm White', '#fbbf24'], ['Cool White', '#bfdbfe']], prices: [2199, 2199], stockPair: [28, 30] },
    ],
  },
  {
    name: 'Fashion',
    slug: 'fashion',
    bgHex: 'DB2777',
    fgHex: 'FFFFFF',
    icon: 'shirt',
    sortOrder: 20,
    products: [
      { name: 'Classic Crew Neck Tee', brand: 'ThreadCo', unit: 'pc', badge: 'Popular', tags: ['cotton', 'casual'], variants: [['Black', '#111827'], ['Off White', '#fafaf9']], prices: [1299, 1199], stockPair: [80, 75] },
      { name: 'Urban Running Sneakers', brand: 'Stride', unit: 'pair', badge: 'New', tags: ['shoes', 'sport'], variants: [['EUR 41', '', 7990], ['EUR 43', '', 7990]], variantsIsSize: true },
      { name: 'Canvas Tote Everyday', brand: 'CarryLite', unit: 'pc', badge: null, tags: ['bag', 'canvas'], variants: [['Navy', '#1e3a5f'], ['Olive', '#3f6212']], prices: [1490, 1490], stockPair: [45, 42] },
    ],
  },
  {
    name: 'Home & Living',
    slug: 'home-living',
    bgHex: '7C3AED',
    fgHex: 'FFFFFF',
    icon: 'home',
    sortOrder: 30,
    products: [
      { name: 'Scented Soy Candle Jar', brand: 'CalmGlow', unit: 'pc', badge: 'Sale', tags: ['decor', 'candle'], variants: [['Lavender', '#c4b5fd'], ['Vanilla', '#fcd34d']], prices: [890, 850], comparePriceOverride: [1100, 1050], stockPair: [60, 55] },
      { name: 'Throw Cushion Cover 45×45', brand: 'SoftNest', unit: 'pc', badge: null, tags: ['textile'], variants: [['Sage Green', '#86efac'], ['Terracotta', '#eab308']], prices: [750, 750], stockPair: [100, 95] },
      { name: 'Ceramic Planter Medium', brand: 'TerraCraft', unit: 'pc', badge: 'Popular', tags: ['plants', 'ceramic'], variants: [['Speckled', '#78716c'], ['Matte White', '#f5f5f4']], prices: [1299, 1350], stockPair: [32, 30] },
    ],
  },
  {
    name: 'Groceries',
    slug: 'groceries-catalog',
    bgHex: '166534',
    fgHex: 'FFFFFF',
    icon: 'basket',
    sortOrder: 40,
    products: [
      { name: 'Basmati Rice Premium 5 kg', brand: 'HarvestLine', unit: '5kg', badge: null, tags: ['rice', 'staples'], variants: [['5 kg', '', 1850]], variantsIsSize: true, singleVariantStock: [120] },
      { name: 'Cold Press Orange Juice', brand: 'Citru', unit: '1L', badge: 'Sale', tags: ['juice', 'fresh'], variants: [['Tetra 1L', '', 399], ['Family 1.8L', '', 649]], variantsIsSize: true, stockPair: [90, 70] },
      { name: 'Extra Virgin Olive Oil', brand: 'MedPantry', unit: 'bottle', badge: 'Popular', tags: ['oil', 'cooking'], variants: [['500ml', '', 1890], ['1L', '', 3390]], variantsIsSize: true },
    ],
  },
  {
    name: 'Sports & Outdoors',
    slug: 'sports-outdoors',
    bgHex: 'EA580C',
    fgHex: 'FFFFFF',
    icon: 'activity',
    sortOrder: 50,
    products: [
      { name: 'Non-Slip Yoga Mat 6mm', brand: 'ZenFlow', unit: 'pc', badge: 'Popular', tags: ['yoga', 'fitness'], variants: [['Midnight Blue', '#1e40af'], ['Forest', '#14532d']], prices: [2499, 2499], stockPair: [44, 40] },
      { name: 'Adjustable Dumbbells Pair', brand: 'IronRep', unit: 'pair', badge: null, tags: ['gym', 'weights'], variants: [['2×10kg', '', 5500]], variantsIsSize: true, singleVariantStock: [25] },
      { name: 'Insulated Water Bottle 750ml', brand: 'HydroGo', unit: 'pc', badge: 'New', tags: ['bottle'], variants: [['Graphite', '#1f2937'], ['Mint', '#34d399']], prices: [1690, 1690], stockPair: [66, 60] },
    ],
  },
];

/** Normalize hex to #RRGGBB or '' */
function normColorHex(hex) {
  const h = String(hex || '').trim();
  if (!h) return '';
  if (h.startsWith('#')) return h.length === 7 ? h : '';
  if (/^[0-9A-Fa-f]{6}$/.test(h)) return `#${h}`;
  return '';
}

/** Build mongoose variants array + derived basePrice/compare/stock totals */
function buildVariants(product, skuPrefix) {
  const list = [];
  const useSizeMode = !!product.variantsIsSize;

  product.variants.forEach((tuple, idx) => {
    const label = tuple[0];
    const hex = tuple[1] ?? '';
    const priceOverride = typeof tuple[2] === 'number' ? tuple[2] : null;

    let price = 999;
    if (priceOverride != null) price = priceOverride;
    else if (product.prices?.[idx] != null) price = product.prices[idx];
    else if (product.prices?.[0] != null) price = product.prices[idx] ?? product.prices[0];

    let compareAtIdx = null;
    if (product.comparePriceOverride?.[idx] != null) compareAtIdx = product.comparePriceOverride[idx];
    else if (product.compareMul?.[idx] != null && product.compareMul[idx] != null) {
      compareAtIdx = Math.round(price * product.compareMul[idx]);
    }

    let st = 50;
    if (product.singleVariantStock) st = product.singleVariantStock[idx] ?? product.singleVariantStock[0];
    else if (product.stockPair) st = product.stockPair[idx] ?? product.stockPair[0];

    const variantId = slugify(`${skuPrefix}-${label}-${idx}`) || `${skuPrefix}-v-${idx}`;
    list.push({
      variantId,
      size: useSizeMode ? label : '',
      color: useSizeMode ? '' : label,
      colorHex: normColorHex(hex).replace(/^#/, ''),
      price,
      stock: st,
      sku: `${skuPrefix}-${idx + 1}`.toUpperCase().slice(0, 24),
      _compareOne: compareAtIdx,
    });
  });

  const prices = list.map((v) => v.price);
  const basePrice = Math.min(...prices);
  const compares = list.map((v) => v._compareOne).filter((x) => x != null && x > basePrice);
  const comparePrice = compares.length ? Math.max(...compares) : null;

  list.forEach((v) => {
    delete v._compareOne;
  });

  const totalStock = list.reduce((s, v) => s + v.stock, 0);
  const discount = computeProductDiscount(basePrice, comparePrice ?? undefined);

  return { variants: list, basePrice, comparePrice, discount, stock: totalStock };
}

async function upsertCategory(doc) {
  return Category.findOneAndUpdate({ slug: doc.slug }, doc, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });
}

async function upsertProduct(doc) {
  return Product.findOneAndUpdate({ slug: doc.slug }, doc, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });
}

async function syncCategoryCounts(categoryIds) {
  for (const id of categoryIds) {
    const n = await Product.countDocuments({ categoryId: id, isActive: true });
    await Category.updateOne({ _id: id }, { $set: { productCount: n } });
  }
}

async function main() {
  const uri = requireMongoUri();
  await mongoose.connect(uri);
  console.log('Connected — seeding placeholder catalog …');

  const categoryIdsToCount = [];

  for (const cat of CATALOG) {
    const shortLabel = cat.name.split('&')[0].trim().slice(0, 18);
    const categoryDoc = {
      name: cat.name,
      slug: cat.slug,
      parentId: null,
      image: PLACEHOLDER.image(shortLabel, cat.bgHex, cat.fgHex),
      icon: cat.icon,
      sortOrder: cat.sortOrder,
      isActive: true,
      productCount: 0,
    };

    const category = await upsertCategory(categoryDoc);
    categoryIdsToCount.push(category._id);
    console.log(`→ Category "${cat.name}" (${category._id})`);

    for (const p of cat.products) {
      const slug = slugify(p.name);
      const skuPrefix = slug.replace(/-/g, '').slice(0, 10) || 'PRD';

      const { variants, basePrice, comparePrice, discount, stock } = buildVariants(p, skuPrefix);

      const primaryLabel = typeof p.name === 'string' ? p.name.split(' ').slice(0, 4).join(' ') : slug;
      const images = [
        PLACEHOLDER.image(primaryLabel, cat.bgHex, cat.fgHex),
        PLACEHOLDER.image(`${slug}-b`, darkenHex(cat.bgHex), cat.fgHex),
      ];

      await upsertProduct({
        name: p.name,
        slug,
        categoryId: category._id,
        brand: p.brand ?? 'Generic',
        description: `${p.name} · ${cat.name}. Demo listing with placeholder art.`,
        images,
        variants,
        basePrice,
        comparePrice,
        discount,
        unit: p.unit || 'pc',
        stock,
        tags: p.tags || [],
        badge: p.badge ?? null,
        isActive: true,
        averageRating: 4 + Math.random(),
        reviewCount: Math.floor(Math.random() * 40),
        soldCount: Math.floor(Math.random() * 200),
      });
      console.log(`   • ${p.name}`);
    }
  }

  await syncCategoryCounts(categoryIdsToCount);
  console.log('Done — productCount synced per category.');
  await mongoose.disconnect();
}

/** Slightly darken hex (no #) for a second carousel image variation */
function darkenHex(hex) {
  const h = String(hex).replace(/#/g, '');
  if (h.length !== 6 || Number.isNaN(parseInt(h, 16))) return '1a2e22';
  const n = parseInt(h.slice(0, 2), 16);
  const n2 = parseInt(h.slice(2, 4), 16);
  const n3 = parseInt(h.slice(4, 6), 16);
  const d = (x) => Math.max(0, Math.round(x * 0.82)).toString(16).padStart(2, '0');
  return `${d(n)}${d(n2)}${d(n3)}`;
}

main().catch((e) => {
  console.error(e);
  mongoose.disconnect?.().finally(() => process.exit(1));
});
