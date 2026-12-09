// Imports real, exportable European Shopify catalogues (public /products.json feeds)
// for the storefront categories that would otherwise be empty:
// garden, outdoor, decoration, organisation, interior, lighting.
//
// - Picks clean, distinct products per category (mixing suppliers).
// - Downloads and optimises images locally (WebP, max 1200px) so media never breaks.
// - Preserves the original EUR price in `comparePrice` and applies the 40% End-of-Year
//   new-customer discount. Stock is initialised to 10000.
// - Writes data/catalog/eu-suppliers-products.json and refreshes the shop categories
//   in data/catalog/storefront-catalog.json.
//
// Usage: node scripts/catalog/import-eu-suppliers.mjs [--offline]   (--offline reuses scratch/*.json feeds)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OFFLINE = process.argv.includes('--offline');
const DISCOUNT_FACTOR = 0.6; // 40% End-of-Year New-Customer discount
const PER_CATEGORY_MAX = 18;
const UA = 'Mozilla/5.0 (compatible; EcomCasaCatalogBot/1.0; +https://www.e-com.casa)';

const SUPPLIERS = [
  { key: 'calex', host: 'www.calex.eu', brandFallback: 'Calex' },
  { key: 'vibesdelmundo', host: 'vibesdelmundo.com', brandFallback: 'Vibes del Mundo' },
  { key: 'hannun', host: 'www.hannun.com', brandFallback: 'Hannun' },
];

const CATEGORIES = [
  { slug: 'garden', name: 'Jardim', subtitle: 'Exteriores com vida' },
  { slug: 'outdoor', name: 'Exterior', subtitle: 'Terraços, varandas e jardins' },
  { slug: 'decoration', name: 'Decoração', subtitle: 'Detalhes que dão personalidade' },
  { slug: 'organisation', name: 'Organização', subtitle: 'Arrumação com estilo' },
  { slug: 'interior', name: 'Interior', subtitle: 'Móveis e conforto para a casa' },
  { slug: 'lighting', name: 'Iluminação', subtitle: 'Luz para cada ambiente' },
];

// Ordered rules: first match wins. Applied to "type | title | tags".
const RULES = [
  ['garden', /macetero|planter|flower ?pot|garden|jard[ií]n|party lights|fairy|string light|light string|festoon|christmas lights|solar/i],
  ['outdoor', /sun ?bed|lantern|flood ?light|outdoor|exterior|terraza|patio|balcon/i],
  ['lighting', /table lamp|pendant|wall light|ceiling light|strip light|cabinet light|track light|pedestal|l[aá]mpara|lamp(?!\s*cable)|smart (ceiling|strip)/i],
  ['organisation', /estanter|shelf|shelving|basket|alacena|vitrina|almacenaje|aparador|recibidor|organi[sz]|storage|cabinet|sideboard/i],
  ['decoration', /vase|jarr[oó]n|objeto decorativo|decorat|throw|manta|cushion|kussen|candle|vela|home decoration|ornament/i],
  ['interior', /silla|chair|lounge|sof[aá]|sill[oó]n|butaca|mesa|table|coffee table|rug|alfombra|pouf|puff|taburete|stool|mirror|espejo|banco|bench|bed|cama/i],
];

const BLOCKED = /gift ?card|tarjeta regalo|sample|muestra|cable|socket|enchufe|power strip|camera|fan\b|ventilador|sensor|bulb|bombilla|lamp holder|accessor|gateway|bulkhead|batten|work ?light|\btube\b|\bT8\b|downlight|\(UK\)/i;

function stripHtml(html) {
  return String(html ?? '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|br)>/gi, '. ')
    .replace(/<br\s*\/?>/gi, '. ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/(\.\s*){2,}/g, '. ')
    .trim();
}

function cleanTitle(title) {
  return String(title ?? '')
    .replace(/\s*[·|]\s*Outlet\b/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function baseKey(title) {
  return cleanTitle(title).toLowerCase().split(/\s[-–·|]\s/)[0].replace(/[^a-z0-9áéíóúñü ]/gi, '').split(' ').slice(0, 3).join(' ');
}

function slugify(value) {
  return String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/g, '');
}

function toCents(value) {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function classify(product) {
  const text = `${product.product_type ?? ''} | ${product.title ?? ''}`;
  if (BLOCKED.test(text)) return null;
  for (const [category, pattern] of RULES) if (pattern.test(text)) return category;
  return null;
}

async function loadFeed(supplier) {
  const cache = `scratch/${supplier.host}.json`;
  if (OFFLINE && existsSync(cache)) return JSON.parse(readFileSync(cache, 'utf8')).products;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const response = await fetch(`https://${supplier.host}/products.json?limit=250`, { headers: { 'user-agent': UA } });
    if (response.ok) return (await response.json()).products;
    if (response.status !== 429) throw new Error(`${supplier.host}: HTTP ${response.status}`);
    await new Promise((resolve) => setTimeout(resolve, 8000 * attempt));
  }
  throw new Error(`${supplier.host}: rate limited`);
}

function candidateFrom(supplier, raw) {
  const category = classify(raw);
  if (!category) return null;
  const variants = (raw.variants ?? []).filter((variant) => variant.available !== false && toCents(variant.price) > 0);
  const images = (raw.images ?? []).map((image) => image.src).filter((src) => src && !/\.gif(\?|$)/i.test(src));
  if (!variants.length || !images.length) return null;
  const description = stripHtml(raw.body_html);
  if (description.length < 40) return null;
  const baseCents = Math.min(...variants.map((variant) => toCents(variant.price)));
  if (baseCents < 500 || baseCents > 80000) return null;
  return { supplier, raw, category, variants, images, description, baseCents, title: cleanTitle(raw.title) };
}

function pick(candidates) {
  const byCategory = new Map(CATEGORIES.map((category) => [category.slug, []]));
  const seen = new Set();
  // Round-robin across suppliers so categories mix catalogues; prefer richer media.
  const queues = SUPPLIERS.map((supplier) => candidates
    .filter((candidate) => candidate.supplier.key === supplier.key)
    .sort((a, b) => b.images.length - a.images.length || b.variants.length - a.variants.length));
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const queue of queues) {
      while (queue.length) {
        const candidate = queue.shift();
        const list = byCategory.get(candidate.category);
        const key = `${candidate.supplier.key}:${baseKey(candidate.title)}`;
        if (list.length >= PER_CATEGORY_MAX || seen.has(key)) continue;
        seen.add(key);
        list.push(candidate);
        progressed = true;
        break;
      }
    }
  }
  return byCategory;
}

async function downloadImages(slug, urls) {
  const dir = path.join('public', 'images', 'catalog', 'suppliers', slug);
  await mkdir(dir, { recursive: true });
  const saved = [];
  for (const [index, url] of urls.slice(0, 3).entries()) {
    const target = path.join(dir, `${index}.webp`);
    try {
      if (!existsSync(target)) {
        const response = await fetch(url.startsWith('//') ? `https:${url}` : url, { headers: { 'user-agent': UA } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        await sharp(Buffer.from(await response.arrayBuffer())).rotate()
          .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82 }).toFile(target);
      }
      saved.push(`/images/catalog/suppliers/${slug}/${index}.webp`);
    } catch (error) {
      if (index === 0) throw new Error(`primary image failed for ${slug}: ${error.message}`);
    }
  }
  return saved;
}

function buildProduct(candidate, sortOrder, imagePaths) {
  const { supplier, raw, category, variants, description, baseCents, title } = candidate;
  const slug = `${supplier.key}-${slugify(raw.handle || title)}`.slice(0, 80).replace(/-+$/g, '');
  const priceCents = Math.max(1, Math.round(baseCents * DISCOUNT_FACTOR));
  const shown = variants.slice(0, 12);
  const multi = shown.length > 1;
  const optionName = (raw.options ?? [])[0]?.name ?? 'Opção';
  const productVariants = shown.map((variant, index) => {
    const deltaCents = Math.round((toCents(variant.price) - baseCents) * DISCOUNT_FACTOR);
    return {
      id: `${slug}-v${index + 1}`,
      type: multi ? 'option' : 'default',
      name: multi ? stripHtml(variant.title).slice(0, 80) : 'Standard',
      value: multi ? stripHtml(variant.title).slice(0, 80) : 'standard',
      priceDeltaCents: Math.max(0, deltaCents),
      availability: 'inStock',
      stock: 10000,
    };
  });
  void optionName;
  const short = description.length > 170 ? `${description.slice(0, 167).replace(/\s+\S*$/, '')}...` : description;
  return {
    id: `eu-${slug}`,
    slug,
    sku: `EC-EU-${supplier.key.toUpperCase()}-${slugify(raw.handle || title).toUpperCase().slice(0, 40)}`.replace(/-+$/g, ''),
    name: title.slice(0, 120),
    subtitle: short.slice(0, 90),
    shortDescription: short,
    description: description.slice(0, 1500),
    price: (priceCents / 100).toFixed(2),
    priceCents,
    comparePrice: (baseCents / 100).toFixed(2),
    currency: 'EUR',
    categorySlug: category,
    subcategorySlugs: slugify(raw.product_type || category),
    spaceSlugs: '',
    styleSlugs: '',
    collectionSlugs: category,
    image: imagePaths[0],
    hoverImage: imagePaths[1] ?? null,
    gallery: imagePaths.slice(1).join(','),
    imageStatus: 'SUPPLIER_EXPORT',
    badge: null,
    rating: 0,
    reviewCount: 0,
    stock: 10000,
    stockKnown: true,
    stockUnlimited: false,
    availability: 'inStock',
    isBestSeller: false,
    isNew: false,
    featured: false,
    materials: null,
    dimensions: null,
    weight: null,
    care: null,
    color: null,
    shippingClass: 'STANDARD',
    variants: productVariants,
    brand: raw.vendor || supplier.brandFallback,
    manufacturer: null,
    electrical: category === 'lighting',
    battery: false,
    complianceStatus: 'PENDING',
    documentationStatus: 'PENDING',
    reviewMode: 'live',
    safetyJson: null,
    requiresComplianceReview: true,
    isDemo: false,
    sourceResearchId: null,
    supplierKey: supplier.key,
    supplierProductId: String(raw.id),
    mediaRights: 'SUPPLIER_EXPORT_REVIEW_REQUIRED',
    sourceDomain: supplier.host.replace(/^www\./, ''),
    sourceUrl: `https://${supplier.host}/products/${raw.handle}`,
    createdAt: '2026-12-09T00:00:00.000Z',
    sortOrder,
  };
}

async function main() {
  const candidates = [];
  for (const supplier of SUPPLIERS) {
    const feed = await loadFeed(supplier);
    const usable = feed.map((raw) => candidateFrom(supplier, raw)).filter(Boolean);
    console.log(`${supplier.host}: ${feed.length} products, ${usable.length} usable`);
    candidates.push(...usable);
    if (!OFFLINE) await new Promise((resolve) => setTimeout(resolve, 4000));
  }

  const picked = pick(candidates);
  const products = [];
  let order = 2000;
  for (const category of CATEGORIES) {
    const list = picked.get(category.slug);
    console.log(`category ${category.slug}: ${list.length} products`);
    for (const candidate of list) {
      const slug = `${candidate.supplier.key}-${slugify(candidate.raw.handle || candidate.title)}`.slice(0, 80).replace(/-+$/g, '');
      const images = await downloadImages(slug, candidate.images);
      products.push(buildProduct(candidate, order += 1, images));
    }
  }

  const skus = new Set(products.map((product) => product.sku));
  const slugs = new Set(products.map((product) => product.slug));
  if (skus.size !== products.length || slugs.size !== products.length) throw new Error('Duplicate SKU/slug in EU supplier import');
  for (const category of CATEGORIES) {
    if (!products.some((product) => product.categorySlug === category.slug)) throw new Error(`No products for ${category.slug}`);
  }
  writeFileSync('data/catalog/eu-suppliers-products.json', `${JSON.stringify(products, null, 2)}\n`);

  const catalogFile = 'data/catalog/storefront-catalog.json';
  const catalog = JSON.parse(readFileSync(catalogFile, 'utf8'));
  const keep = catalog.categories.filter((category) => !CATEGORIES.some((entry) => entry.slug === category.slug));
  const refreshed = CATEGORIES.map((category, index) => ({
    id: `storefront-${category.slug}`,
    slug: category.slug,
    name: category.name,
    type: 'shop',
    image: products.find((product) => product.categorySlug === category.slug)?.image ?? null,
    subtitle: category.subtitle,
    sortOrder: 1100 + index,
  }));
  writeFileSync(catalogFile, `${JSON.stringify({ categories: [...keep, ...refreshed] }, null, 2)}\n`);
  console.log(`Imported ${products.length} EU supplier products.`);
}

await main();
