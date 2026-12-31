import catalogData from "./catalog.json";
import { categoryContent } from "./category-content";
import { isVerifiedDrop, VERIFIED_DROP_MIN_PCT, VERIFIED_DROP_MIN_SAVING } from "../lib/deal-rules";

export { isVerifiedDrop, VERIFIED_DROP_MIN_PCT, VERIFIED_DROP_MIN_SAVING };

export type ProductBadge = "lowest" | "good" | "price-cut" | null;

export type PricePoint = [string, number];

export type Product = {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  pitch: string;
  image: string;
  images?: string[];
  alt: string;
  price: number | null;
  listPrice: number | null;
  discount: number;
  rating: number;
  sellerRating?: number | null;
  reviewCount: number;
  recentOrders?: number;
  badge: ProductBadge;
  checkedLabel: string;
  checkedAt?: string;
  firstSeenAt?: string | null;
  droppedLabel?: string;
  lowestPrice?: number | null;
  lowestPrice30?: number | null;
  averagePrice30?: number | null;
  historyPoints?: number;
  historyDays?: number;
  history?: PricePoint[];
  lastDropAt?: string | null;
  lastDropPct?: number | null;
  previousPrice?: number | null;
  category: string;
  categorySlug: string;
  featured?: boolean;
  /** Included in the curated index, sitemap and public listings. */
  indexable?: boolean;
  lastPriceChangeAt?: string | null;
};

export type Category = {
  name: string;
  slug: string;
  count: number;
  description?: string;
  image?: string;
};

export type Guide = {
  title: string;
  seoTitle?: string;
  navTitle?: string;
  slug: string;
  date: string;
  published?: string;
  tag: string;
  excerpt: string;
  image: string;
  author: string;
};

export const site = {
  name: "DealProven",
  domain: "dealproven.com",
  description:
    "Verified AliExpress deals, price history, price drops and buying guides for well-rated gadgets and home tech.",
  email: "hello@dealproven.com",
  currency: "USD",
  country: "USA",
  countryCode: "US",
  lastPriceCheck: "17 Dec 2026",
  lastCheckedAt: "2026-12-17T06:08:39.349Z",
  priceDrops7d: 526,
  productsTracked: 4112,
  updatedLabel: "17 Dec 2026",
};

export const navCategories = [
  { name: "All", href: "/categories" },
  { name: "Projectors", href: "/categories/projectors" },
  { name: "TV & Audio", href: "/categories/tv-audio" },
  { name: "Coffee Makers", href: "/categories/coffee-makers" },
  { name: "Vacuums", href: "/categories/vacuums-floor-care" },
  { name: "Outdoor", href: "/categories/outdoor-patio" },
  { name: "Gaming", href: "/categories/gaming" },
  { name: "Car Tech", href: "/categories/car-tech" },
  { name: "Smart Speakers", href: "/categories/smart-speakers" },
];

export const CATEGORY_TIER: Record<string, "focus" | "curate"> = {
  "projectors": "focus",
  "outdoor-patio": "focus",
  "tv-audio": "focus",
  "coffee-makers": "focus",
  "vacuums-floor-care": "focus",
  "smart-speakers": "focus",
  "streaming-devices": "focus",
  "gaming": "curate",
  "car-tech": "curate",
  "security-cameras": "curate",
  "e-readers": "curate",
  "fitness-wellness": "curate",
  "pet-tech": "curate",
  "air-climate": "curate",
  "kitchen-appliances": "curate",
  "toys-hobby": "curate",
  "air-fryers": "curate",
  "home-office": "curate",
  "baby-kids": "curate",
  "cleaning-organization": "curate",
  "smart-home": "curate",
  "personal-care": "curate",
  "phone-accessories": "curate",
  "kitchen-gadgets": "curate",
};

export const homeCategories: Category[] = [
  { name: "Coffee Makers & Espresso", slug: "coffee-makers", count: 84, image: "/fixtures/products/ninja-ce251.jpg" },
  { name: "Air Fryers & Toaster Ovens", slug: "air-fryers", count: 11, image: "/fixtures/products/ninja-dz950.jpg" },
  { name: "Smart Speakers", slug: "smart-speakers", count: 170, image: "/fixtures/products/monster-soundbar.jpg" },
  { name: "Security Cameras & Doorbells", slug: "security-cameras", count: 105, image: "/fixtures/products/switchbot.jpg" },
  { name: "Streaming Devices", slug: "streaming-devices", count: 48, image: "/fixtures/products/monster-soundbar.jpg" },
  { name: "E-Readers & Accessories", slug: "e-readers", count: 51, image: "/fixtures/products/switchbot.jpg" },
  { name: "Vacuums & Floor Care", slug: "vacuums-floor-care", count: 74, image: "/fixtures/products/shark-av2501s.jpg" },
  { name: "Air Purifiers & Climate", slug: "air-climate", count: 98, image: "/fixtures/products/knka.jpg" },
  { name: "Personal Care & Grooming", slug: "personal-care", count: 117, image: "/fixtures/products/hot-tools.jpg" },
  { name: "TV & Audio", slug: "tv-audio", count: 324, image: "/fixtures/products/hero-soundbar.jpg" },
  { name: "Kitchen Appliances", slug: "kitchen-appliances", count: 137, image: "/fixtures/products/ninja-bn601.jpg" },
  { name: "Home Office & Desk", slug: "home-office", count: 246, image: "/fixtures/products/phomemo.jpg" },
  { name: "Smart Home & Lighting", slug: "smart-home", count: 252, image: "/fixtures/products/dazzle.jpg" },
  { name: "Outdoor & Patio", slug: "outdoor-patio", count: 163, image: "/fixtures/products/greenworks.jpg" },
  { name: "Car & Auto Gadgets", slug: "car-tech", count: 559, image: "/fixtures/products/switchbot.jpg" },
  { name: "Pet Tech & Supplies", slug: "pet-tech", count: 162, image: "/fixtures/products/switchbot.jpg" },
  { name: "Gaming & Controllers", slug: "gaming", count: 366, image: "/fixtures/products/monster-soundbar.jpg" },
  { name: "Projectors & Home Cinema", slug: "projectors", count: 102, image: "/fixtures/products/hero-soundbar.jpg" },
  { name: "Phone & Charging", slug: "phone-accessories", count: 141, image: "/fixtures/products/switchbot.jpg" },
  { name: "Kitchen Gadgets", slug: "kitchen-gadgets", count: 293, image: "/fixtures/products/ninja-bn601.jpg" },
  { name: "Cleaning & Organization", slug: "cleaning-organization", count: 166, image: "/fixtures/products/shark.jpg" },
  { name: "Baby & Kids", slug: "baby-kids", count: 213, image: "/fixtures/products/switchbot.jpg" },
  { name: "Toys & Hobby", slug: "toys-hobby", count: 136, image: "/fixtures/products/hero-soundbar.jpg" },
  { name: "Fitness & Wellness", slug: "fitness-wellness", count: 94, image: "/fixtures/products/mountrax.jpg" },
];

for (const category of homeCategories) {
  const content = categoryContent[category.slug];
  if (content) category.description = content.summary;
}

export const visibleCategories = homeCategories;

const homeCategoryGridSlugs = [
  "coffee-makers",
  "air-fryers",
  "car-tech",
  "pet-tech",
  "vacuums-floor-care",
  "smart-home",
  "security-cameras",
  "tv-audio",
  "personal-care",
  "home-office",
  "outdoor-patio",
  "gaming",
  "projectors",
  "phone-accessories",
  "kitchen-gadgets",
  "cleaning-organization",
  "baby-kids",
  "toys-hobby",
  "fitness-wellness",
  "e-readers",
  "streaming-devices",
  "smart-speakers",
  "air-climate",
  "kitchen-appliances",
];

export const homeCategoryGrid = homeCategoryGridSlugs
  .map((slug) => homeCategories.find((category) => category.slug === slug))
  .filter((category): category is Category => Boolean(category));

const product = (
  data: Omit<Product, "image" | "alt" | "reviewCount"> & {
    image: string;
    alt?: string;
    reviewCount?: number;
  },
): Product => ({
  ...data,
  alt: data.alt ?? data.title,
  reviewCount: data.reviewCount ?? 180,
});

const fixtureHeroProduct = product({
  id: "hero-aowoka",
  slug: "aowoka-2-in-1-sound-bar",
  title: "aowoka 2-in-1 Sound Bar",
  shortTitle: "aowoka 2-in-1 Sound Bar",
  pitch:
    "A soundbar that splits into two floor speakers when you want a wider stereo sound around your TV.",
  image: "/fixtures/products/hero-soundbar.jpg",
  alt: "aowoka 2-in-1 Detachable Sound Bar for Smart TV 80W",
  price: 59.99,
  listPrice: 159.99,
  discount: 63,
  rating: 4.3,
  reviewCount: 198,
  badge: "price-cut",
  checkedLabel: "3 hours ago",
  droppedLabel: "3 hours ago",
  category: "TV & Audio",
  categorySlug: "tv-audio",
});

const fixtureProducts: Product[] = [
  product({
    id: "phomemo-m110",
    slug: "phomemo-m110-label-maker",
    title: "Phomemo M110 Label Maker",
    shortTitle: "Phomemo M110 Label Maker",
    pitch: "A pocket label maker that prints from your phone and sticks to almost anything.",
    image: "/fixtures/products/phomemo.jpg",
    price: 33.21,
    listPrice: 36.99,
    discount: 10,
    rating: 4.6,
    reviewCount: 197,
    badge: null,
    checkedLabel: "2 hours ago",
    category: "Home Office & Desk",
    categorySlug: "home-office",
  }),
  product({
    id: "homedics-foot-massager",
    slug: "homedics-foot-massager",
    title: "HoMedics Foot Massager",
    shortTitle: "HoMedics Foot Massager",
    pitch: "Heat and vibration in a compact foot massager that fits under a desk.",
    image: "/fixtures/products/homedics.jpg",
    price: 24.94,
    listPrice: 39.99,
    discount: 38,
    rating: 4.3,
    reviewCount: 152,
    badge: null,
    checkedLabel: "5 hours ago",
    droppedLabel: "5 hours ago",
    category: "Personal Care & Grooming",
    categorySlug: "personal-care",
  }),
  product({
    id: "dazzle-smart-lights",
    slug: "dazzle-bright-smart-led-lights",
    title: "Dazzle Bright Smart LED Lights",
    shortTitle: "Dazzle Bright Smart LED Lights",
    pitch: "A long colour-changing light strip with an app and remote in the box.",
    image: "/fixtures/products/dazzle.jpg",
    price: 21.99,
    listPrice: 23.99,
    discount: 8,
    rating: 4.3,
    reviewCount: 188,
    badge: null,
    checkedLabel: "5 hours ago",
    category: "Smart Home & Lighting",
    categorySlug: "smart-home",
  }),
  product({
    id: "switchbot-doorbell",
    slug: "switchbot-2k-doorbell-camera",
    title: "SwitchBot 2K Doorbell Camera",
    shortTitle: "SwitchBot 2K Doorbell Camera",
    pitch: "A 2K doorbell with a small indoor monitor, so you can see who is there without a phone.",
    image: "/fixtures/products/switchbot.jpg",
    price: 119.99,
    listPrice: 159.99,
    discount: 25,
    rating: 4.5,
    reviewCount: 155,
    badge: null,
    checkedLabel: "5 hours ago",
    category: "Security Cameras & Doorbells",
    categorySlug: "security-cameras",
  }),
  product({
    id: "ninja-cm371",
    slug: "ninja-cm371-coffee-maker",
    title: "Ninja CM371 Coffee Maker",
    shortTitle: "Ninja CM371 Coffee Maker",
    pitch: "A 12-cup brewer with a rapid cold-brew setting for hotter afternoons.",
    image: "/fixtures/products/ninja-cm371.jpg",
    price: 139.95,
    listPrice: 159.99,
    discount: 13,
    rating: 4.2,
    reviewCount: 212,
    badge: "lowest",
    checkedLabel: "1 day ago",
    droppedLabel: "1 day ago",
    category: "Coffee Makers & Espresso",
    categorySlug: "coffee-makers",
  }),
  product({
    id: "ninja-dz950",
    slug: "ninja-dualzone-dz950",
    title: "Ninja DualZone DZ950",
    shortTitle: "Ninja DualZone DZ950",
    pitch: "Two independent air-fryer drawers that finish a main and a side at the same time.",
    image: "/fixtures/products/ninja-dz950.jpg",
    price: 148.49,
    listPrice: 269.99,
    discount: 45,
    rating: 4.3,
    reviewCount: 206,
    badge: "lowest",
    checkedLabel: "3 hours ago",
    category: "Air Fryers & Smart Ovens",
    categorySlug: "air-fryers",
  }),
  product({
    id: "ninja-ce251",
    slug: "ninja-fresh-brew-ce251",
    title: "Ninja Fresh Brew CE251",
    shortTitle: "Ninja Fresh Brew CE251",
    pitch: "A straightforward 12-cup drip brewer with a glass carafe and reusable filter.",
    image: "/fixtures/products/ninja-ce251.jpg",
    price: 69.99,
    listPrice: 89.99,
    discount: 22,
    rating: 4.2,
    reviewCount: 231,
    badge: "good",
    checkedLabel: "3 hours ago",
    category: "Coffee Makers & Espresso",
    categorySlug: "coffee-makers",
  }),
  product({
    id: "ninja-bn601",
    slug: "ninja-food-processor-bn601",
    title: "Ninja Food Processor BN601",
    shortTitle: "Ninja Food Processor BN601",
    pitch: "A 9-cup processor with a dough blade and a feed chute that saves prep time.",
    image: "/fixtures/products/ninja-bn601.jpg",
    price: 88.99,
    listPrice: 129.99,
    discount: 32,
    rating: 4.2,
    reviewCount: 290,
    badge: "lowest",
    checkedLabel: "31 min ago",
    category: "Kitchen Appliances",
    categorySlug: "kitchen-appliances",
  }),
  product({
    id: "ninja-double-oven",
    slug: "ninja-double-oven-pro-xl",
    title: "Ninja Double Oven Pro XL",
    shortTitle: "Ninja Double Oven Pro XL",
    pitch: "Two oven compartments in one countertop footprint, with smart cook settings.",
    image: "/fixtures/products/ninja-double-oven.jpg",
    price: 279.99,
    listPrice: 399.99,
    discount: 30,
    rating: 4.2,
    reviewCount: 98,
    badge: "lowest",
    checkedLabel: "31 min ago",
    category: "Air Fryers & Smart Ovens",
    categorySlug: "air-fryers",
  }),
  product({
    id: "ninja-fit-blender",
    slug: "ninja-fit-personal-blender",
    title: "Ninja Fit Personal Blender",
    shortTitle: "Ninja Fit Personal Blender",
    pitch: "A compact 700W blender with two cups for smoothies you can take with you.",
    image: "/fixtures/products/ninja-blender.jpg",
    price: 44.99,
    listPrice: 69.99,
    discount: 36,
    rating: 4.8,
    reviewCount: 165,
    badge: null,
    checkedLabel: "4 days ago",
    droppedLabel: "4 days ago",
    category: "Kitchen Appliances",
    categorySlug: "kitchen-appliances",
  }),
  product({
    id: "hamilton-beach-2-way",
    slug: "hamilton-beach-2-way-coffee-maker",
    title: "Hamilton Beach 2-Way Coffee Maker",
    shortTitle: "Hamilton Beach 2-Way Coffee Maker",
    pitch: "Brew a full pot or a single cup from the same machine, without swapping carafes.",
    image: "/fixtures/products/hamilton-beach.jpg",
    price: 59.95,
    listPrice: 88.95,
    discount: 33,
    rating: 4.3,
    reviewCount: 150,
    badge: "lowest",
    checkedLabel: "3 days ago",
    droppedLabel: "3 days ago",
    category: "Coffee Makers & Espresso",
    categorySlug: "coffee-makers",
  }),
  product({
    id: "ganiza-food-processor",
    slug: "ganiza-food-processor",
    title: "Ganiza Food Processor",
    shortTitle: "Ganiza Food Processor",
    pitch: "A dual-bowl chopper that keeps strong flavours from ending up in dessert.",
    image: "/fixtures/products/ganiza.jpg",
    price: 59.99,
    listPrice: 69.99,
    discount: 17,
    rating: 3.8,
    reviewCount: 201,
    badge: null,
    checkedLabel: "3 hours ago",
    category: "Kitchen Appliances",
    categorySlug: "kitchen-appliances",
  }),
  product({
    id: "chef-iq-minioven",
    slug: "chef-iq-minioven",
    title: "CHEF iQ MiniOven",
    shortTitle: "CHEF iQ MiniOven",
    pitch: "An 11-in-1 countertop oven that air-fries, bakes and roasts with guided settings.",
    image: "/fixtures/products/chef-iq.jpg",
    price: 499.99,
    listPrice: 599.99,
    discount: 17,
    rating: 4.2,
    reviewCount: 121,
    badge: null,
    checkedLabel: "3 hours ago",
    category: "Air Fryers & Smart Ovens",
    categorySlug: "air-fryers",
  }),
  product({
    id: "shark-av2501s",
    slug: "shark-av2501s-robot-vacuum",
    title: "Shark AV2501S Robot Vacuum",
    shortTitle: "Shark AV2501S Robot Vacuum",
    pitch: "A self-emptying robot vacuum that handles pet hair and hard floors on a schedule.",
    image: "/fixtures/products/shark-av2501s.jpg",
    price: 399.99,
    listPrice: 549.99,
    discount: 27,
    rating: 4.2,
    reviewCount: 98,
    badge: null,
    checkedLabel: "31 min ago",
    category: "Vacuums & Floor Care",
    categorySlug: "vacuums-floor-care",
  }),
  product({
    id: "roomba-105",
    slug: "irobot-roomba-105",
    title: "iRobot Roomba 105 Vac",
    shortTitle: "iRobot Roomba 105 Vac",
    pitch: "A simple LiDAR robot vacuum that maps a room and gets under the low furniture.",
    image: "/fixtures/products/roomba-105.jpg",
    price: 139,
    listPrice: 299.99,
    discount: 54,
    rating: 4.0,
    reviewCount: 131,
    badge: "lowest",
    checkedLabel: "5 days ago",
    droppedLabel: "5 days ago",
    category: "Vacuums & Floor Care",
    categorySlug: "vacuums-floor-care",
  }),
  product({
    id: "monster-soundbar",
    slug: "monster-72w-soundbar",
    title: "Monster 72W Sound Bar",
    shortTitle: "Monster 72W Sound Bar",
    pitch: "A slim 72W soundbar with Bluetooth and HDMI ARC for a clearer TV mix.",
    image: "/fixtures/products/monster-soundbar.jpg",
    price: 89.99,
    listPrice: 149.99,
    discount: 40,
    rating: 3.8,
    reviewCount: 74,
    badge: null,
    checkedLabel: "31 min ago",
    category: "TV & Audio",
    categorySlug: "tv-audio",
  }),
  product({
    id: "greenworks-leaf-blower",
    slug: "greenworks-40v-leaf-blower",
    title: "Greenworks 40V Leaf Blower",
    shortTitle: "Greenworks 40V Leaf Blower",
    pitch: "A cordless blower with a 2.0Ah battery for quick clean-ups around the yard.",
    image: "/fixtures/products/greenworks.jpg",
    price: 89.99,
    listPrice: 149.99,
    discount: 40,
    rating: 4.9,
    reviewCount: 39,
    badge: null,
    checkedLabel: "5 hours ago",
    category: "Outdoor & Patio",
    categorySlug: "outdoor-patio",
  }),
  product({
    id: "hot-tools-flat-iron",
    slug: "hot-tools-black-gold-flat-iron",
    title: "Hot Tools Black Gold Flat Iron",
    shortTitle: "Hot Tools Black Gold Flat Iron",
    pitch: "A 1-inch ionic flat iron that heats fast and glides through thick hair.",
    image: "/fixtures/products/hot-tools.jpg",
    price: 69.04,
    listPrice: 149.99,
    discount: 54,
    rating: 5.0,
    reviewCount: 224,
    badge: "good",
    checkedLabel: "1 day ago",
    droppedLabel: "1 day ago",
    category: "Personal Care & Grooming",
    categorySlug: "personal-care",
  }),
  product({
    id: "knka-air-purifier",
    slug: "knka-aph4000-air-purifier",
    title: "KNKA APH4000 Air Purifier",
    shortTitle: "KNKA APH4000 Air Purifier",
    pitch: "A HEPA purifier with an air-quality display and a quiet night mode.",
    image: "/fixtures/products/knka.jpg",
    price: 119.99,
    listPrice: 259.99,
    discount: 54,
    rating: 4.1,
    reviewCount: 167,
    badge: null,
    checkedLabel: "5 hours ago",
    category: "Air Purifiers & Climate",
    categorySlug: "air-climate",
  }),
  product({
    id: "lefant-m210",
    slug: "lefant-m210-robot-vacuum",
    title: "Lefant M210 Robot Vacuum",
    shortTitle: "Lefant M210 Robot Vacuum",
    pitch: "A low-profile robot vacuum with app control and a useful edge-cleaning mode.",
    image: "/fixtures/products/lefant.jpg",
    price: 99.99,
    listPrice: 199.99,
    discount: 50,
    rating: 4.0,
    reviewCount: 163,
    badge: null,
    checkedLabel: "3 hours ago",
    category: "Vacuums & Floor Care",
    categorySlug: "vacuums-floor-care",
  }),
  product({
    id: "honeyuan-air-purifier",
    slug: "honeyuan-hy1800pro-air-purifier",
    title: "Honeyuan HY1800PRO Air Purifier",
    shortTitle: "Honeyuan HY1800PRO Air Purifier",
    pitch: "A compact H13 HEPA purifier sized for a bedroom or a small office.",
    image: "/fixtures/products/honeyuan.jpg",
    price: 38.99,
    listPrice: 84.99,
    discount: 54,
    rating: 4.4,
    reviewCount: 169,
    badge: null,
    checkedLabel: "5 hours ago",
    category: "Air Purifiers & Climate",
    categorySlug: "air-climate",
  }),
  product({
    id: "meater-plus",
    slug: "meater-plus-thermometer",
    title: "MEATER Plus Thermometer",
    shortTitle: "MEATER Plus Thermometer",
    pitch: "A wireless meat thermometer with an app that tracks doneness from the couch.",
    image: "/fixtures/products/meater.jpg",
    price: 69.99,
    listPrice: 99.99,
    discount: 30,
    rating: 4.3,
    reviewCount: 188,
    badge: null,
    checkedLabel: "Last seen 2 Dec 2026",
    category: "Kitchen Appliances",
    categorySlug: "kitchen-appliances",
  }),
  product({
    id: "ninja-flip-oven",
    slug: "ninja-flip-air-fryer-oven",
    title: "Ninja Flip Air Fryer Oven",
    shortTitle: "Ninja Flip Air Fryer Oven",
    pitch: "A flip-up air fryer that gives the counter back when it is not in use.",
    image: "/fixtures/products/ninja-flip.jpg",
    price: 169.99,
    listPrice: 199.99,
    discount: 15,
    rating: 4.3,
    reviewCount: 145,
    badge: null,
    checkedLabel: "Last seen 2 Dec 2026",
    category: "Air Fryers & Smart Ovens",
    categorySlug: "air-fryers",
  }),
];

type CatalogRow = {
  id?: string;
  slug?: string;
  title?: string;
  shortTitle?: string;
  summary?: string;
  pitch?: string;
  image?: string;
  images?: string[];
  alt?: string;
  price?: number | null;
  listPrice?: number | null;
  discount?: number;
  rating?: number;
  sellerRating?: number | null;
  reviewCount?: number;
  recentOrders?: number;
  badge?: ProductBadge;
  checkedLabel?: string;
  checkedAt?: string;
  firstSeenAt?: string | null;
  droppedLabel?: string;
  lowestPrice?: number | null;
  lowestPrice30?: number | null;
  averagePrice30?: number | null;
  historyPoints?: number;
  historyDays?: number;
  history?: (string | number)[][];
  lastDropAt?: string | null;
  lastDropPct?: number | null;
  previousPrice?: number | null;
  category?: string;
  categorySlug?: string;
  featured?: boolean;
  indexable?: boolean;
  lastPriceChangeAt?: string | null;
};

const normalizeHistory = (value: unknown): PricePoint[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const byTime = new Map<string, PricePoint>();
  for (const entry of value) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const at = String(entry[0] ?? "");
    const price = Number(entry[1]);
    if (!at || !Number.isFinite(price) || price <= 0 || Number.isNaN(new Date(at).getTime())) continue;
    if (!byTime.has(at)) byTime.set(at, [at, price]);
  }
  const points = [...byTime.values()].sort(
    (a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime(),
  );
  return points.length > 0 ? points : undefined;
};

const liveProducts: Product[] = (Array.isArray(catalogData) ? (catalogData as CatalogRow[]) : [])
  .filter((row) => row?.id && row?.slug && row?.title)
  .map((row) => {
    const product: Product = {
      id: String(row.id),
      slug: String(row.slug),
      title: String(row.title),
      shortTitle: String(row.shortTitle || row.title),
      pitch: String(row.pitch || row.summary || "A current AliExpress pick."),
      image: String(row.image || "/fixtures/products/hero-soundbar.jpg"),
      images: Array.isArray(row.images) ? row.images.filter(Boolean).map(String) : undefined,
      alt: String(row.alt || row.title),
      price: row.price ?? null,
      listPrice: row.listPrice ?? null,
      discount: Number(row.discount || 0),
      rating: Number(row.rating || 0),
      sellerRating: row.sellerRating ?? null,
      reviewCount: Number(row.reviewCount || row.recentOrders || 0),
      recentOrders: Number(row.recentOrders ?? row.reviewCount ?? 0),
      badge: row.badge || null,
      checkedLabel: String(row.checkedLabel || "recently"),
      checkedAt: row.checkedAt,
      firstSeenAt: row.firstSeenAt ?? null,
      droppedLabel: row.droppedLabel,
      lowestPrice: row.lowestPrice ?? null,
      lowestPrice30: row.lowestPrice30 ?? null,
      averagePrice30: row.averagePrice30 ?? null,
      historyPoints: Number(row.historyPoints ?? 0),
      historyDays: Number(row.historyDays ?? 0),
      history: normalizeHistory(row.history),
      lastDropAt: row.lastDropAt ?? null,
      lastDropPct: row.lastDropPct ?? null,
      previousPrice: row.previousPrice ?? null,
      category: String(row.category || "Home Gadgets"),
      categorySlug: String(row.categorySlug || "home"),
      featured: Boolean(row.featured),
      indexable: row.indexable !== false,
      lastPriceChangeAt: row.lastPriceChangeAt ?? null,
    };
    // Also sanitize older D1 rows until the next sync clears their micro-drops.
    if (!isVerifiedDrop(product)) {
      product.droppedLabel = undefined;
      product.lastDropAt = null;
      product.lastDropPct = null;
      product.previousPrice = null;
    }
    return product;
  });

if (
  import.meta.env.PROD &&
  liveProducts.length === 0 &&
  import.meta.env.PUBLIC_ALLOW_FIXTURE_CATALOG !== "1"
) {
  throw new Error(
    "No live catalog products are available. Refusing a production build with fixture deals; export the D1 catalog first.",
  );
}

export const products: Product[] = liveProducts.length ? liveProducts : fixtureProducts;
export const curatedProducts: Product[] = products.filter((product) => product.indexable !== false);
const preferredHeroCategories = new Set([
  "coffee-makers",
  "air-fryers",
  "vacuums-floor-care",
  "kitchen-appliances",
  "air-climate",
]);
const heroPoolSource = curatedProducts.length ? curatedProducts : liveProducts;
const heroPool = heroPoolSource.filter(
  (product) =>
    preferredHeroCategories.has(product.categorySlug) &&
    product.image &&
    (product.price ?? 0) >= 25,
);
const heroScore = (product: Product) => {
  const tier = CATEGORY_TIER[product.categorySlug] ?? "curate";
  const tierWeight = tier === "focus" ? 1.4 : tier === "curate" ? 1 : 0.6;
  return dealScore(product) * tierWeight;
};
export const heroProduct: Product = liveProducts.length
  ? [...(heroPool.length ? heroPool : heroPoolSource)].sort((a, b) => heroScore(b) - heroScore(a))[0]
  : fixtureHeroProduct;
export const allProducts: Product[] = liveProducts.length
  ? liveProducts
  : [...fixtureProducts, fixtureHeroProduct];

if (liveProducts.length) {
  site.productsTracked = liveProducts.length;
  const latestCheck = liveProducts
    .map((product) => product.checkedAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);
  if (latestCheck) {
    site.lastCheckedAt = latestCheck;
    // Absolute server-rendered text stays truthful without JavaScript. The
    // header progressively enhances it into a relative "hours ago" label.
    site.updatedLabel = new Date(latestCheck).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
    site.lastPriceCheck = site.updatedLabel;
  }
  site.priceDrops7d = liveProducts.filter((product) => {
    if (!product.lastDropAt || !isVerifiedDrop(product)) return false;
    const age = Date.now() - new Date(product.lastDropAt).getTime();
    return age >= 0 && age <= 7 * 86_400_000;
  }).length;
  for (const category of homeCategories) {
    const matches = curatedProducts.filter((product) => product.categorySlug === category.slug);
    category.count = matches.length;
    if (matches.length > 0) category.image = matches[0].image;
  }
}

function orderCount(product: Product): number {
  return product.recentOrders ?? product.reviewCount ?? 0;
}

const byOrders = (a: Product, b: Product) =>
  orderCount(b) - orderCount(a) || b.rating - a.rating;

const diversify = (items: Product[], limit: number, maxPerCategory: number): Product[] => {
  const picked: Product[] = [];
  const counts = new Map<string, number>();
  for (const item of items) {
    const used = counts.get(item.categorySlug) ?? 0;
    if (used >= maxPerCategory) continue;
    counts.set(item.categorySlug, used + 1);
    picked.push(item);
    if (picked.length >= limit) break;
  }
  if (picked.length < limit) {
    const seen = new Set(picked.map((item) => item.id));
    for (const item of items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      picked.push(item);
      if (picked.length >= limit) break;
    }
  }
  return picked;
};

function dollarSaving(product: Product) {
  if (product.previousPrice != null && product.price != null) {
    return Math.max(0, product.previousPrice - product.price);
  }
  if (product.listPrice != null && product.price != null) {
    return Math.max(0, product.listPrice - product.price);
  }
  return 0;
}

function dealScore(product: Product) {
  const verifiedDrop = isVerifiedDrop(product) ? Number(product.lastDropPct ?? 0) : 0;
  const listDiscount = Number(product.discount ?? 0);
  const price = Number(product.price ?? 0);
  const saving = dollarSaving(product);
  const tier = CATEGORY_TIER[product.categorySlug] ?? "curate";
  const tierWeight = tier === "focus" ? 1.35 : tier === "curate" ? 1 : 0.55;
  const lowTicketPenalty = price > 0 && price < 20 ? 0.72 : 1;
  // Verified savings and demand lead; price/AOV also affects ordering and is
  // disclosed in the editorial policy because it can increase commission potential.
  return (
    (verifiedDrop > 0 ? verifiedDrop * 1.6 : listDiscount * 0.25) *
    Math.log10(orderCount(product) + 10) *
    (product.rating / 5) *
    (1 + Math.log10(price + 10) * 0.45 + Math.min(saving, 120) / 35) *
    tierWeight *
    lowTicketPenalty
  );
};

const sortedByOrders = [...curatedProducts].sort(byOrders);

export const hotProducts = diversify(sortedByOrders, 8, 1);

const isPromoted = (_product: Product) => true;

export const homepageDeals = diversify(
  sortedByOrders
    .filter(
      (product) =>
        product.price != null &&
        (isVerifiedDrop(product) || product.discount >= 20) &&
        (isPromoted(product) || (product.price ?? 0) >= 60),
    )
    .sort((a, b) => dealScore(b) - dealScore(a)),
  12,
  2,
);

export const homepageTopPicks = diversify(
  sortedByOrders.filter((p) => isPromoted(p) || (p.price ?? 0) >= 60),
  12,
  2,
);

export const bestSellers = sortedByOrders.slice(0, 100);

export const priceDrops = [...curatedProducts]
  .filter((product) => {
    if (!product.lastDropAt || !isVerifiedDrop(product)) return false;
    const age = Date.now() - new Date(product.lastDropAt).getTime();
    return age >= 0 && age <= 30 * 86_400_000;
  })
  .sort((a, b) => {
    const savingDiff = dollarSaving(b) - dollarSaving(a);
    if (savingDiff !== 0) return savingDiff;
    return (b.lastDropPct ?? 0) - (a.lastDropPct ?? 0);
  });

export const priceDropsByPercent = [...priceDrops].sort(
  (a, b) => (b.lastDropPct ?? 0) - (a.lastDropPct ?? 0) || dollarSaving(b) - dollarSaving(a),
);

// (drop window counts computed live after catalog load)

const hotIds = new Set<string>();
for (const category of homeCategories) {
  sortedByOrders
    .filter((product) => product.categorySlug === category.slug)
    .slice(0, 5)
    .forEach((product) => hotIds.add(product.id));
}
export const hotProductIds = hotIds;

const fixtureTrendingDeals = [
  {
    title: "Chamberlain myQ Video Doorbell",
    image: "/fixtures/products/chamberlain.jpg",
    price: 37.98,
    discount: 62,
  },
  {
    title: "Ring Indoor Cam 2K 2-Pack",
    image: "/fixtures/products/ring-indoor.jpg",
    price: 49.98,
    discount: 58,
  },
  {
    title: "MOUNTRAX Foot Massager",
    image: "/fixtures/products/mountrax.jpg",
    price: 75.04,
    discount: 58,
  },
  {
    title: "INEVIFIT EROS Body Fat Scale",
    image: "/fixtures/products/inevifit.jpg",
    price: 59.99,
    discount: 57,
  },
];

export const trendingDeals = liveProducts.length
  ? [...curatedProducts]
      .filter((item) => item.price != null && (isVerifiedDrop(item) || item.discount > 0))
      .sort((a, b) => {
        const aDrop = isVerifiedDrop(a) ? Number(a.lastDropPct ?? 0) : 0;
        const bDrop = isVerifiedDrop(b) ? Number(b.lastDropPct ?? 0) : 0;
        return bDrop * 2 + b.discount * 0.3 - (aDrop * 2 + a.discount * 0.3);
      })
      .slice(0, 4)
      .map((item) => ({
        title: item.shortTitle,
        image: item.image,
        price: item.price ?? 0,
        discount: isVerifiedDrop(item) ? Math.round(item.lastDropPct ?? 0) : item.discount,
        kind: isVerifiedDrop(item) ? "drop" : "off",
      }))
  : fixtureTrendingDeals;

export const latestGuides: Guide[] = [
  {
    title:
      "97.8% of the AliExpress Listings We Track Advertise a Discount. Only 13.9% Had a Verified Price Drop.",
    seoTitle: "AliExpress: 97.8% Advertise a Discount, 13.9% Had a Real Drop",
    navTitle: "Data study: 97.8% vs 13.9%",
    slug: "aliexpress-discounts-vs-verified-drops",
    date: "2026-12-17",
    tag: "Data Study",
    excerpt:
      "We compared the list-price discount on 4,112 AliExpress listings with our tracked history: 97.8% advertised a discount, but only 13.9% had a verified drop.",
    image: "/fixtures/articles/aliexpress-discounts-vs-verified-drops.jpg",
    author: "Editorial Team",
  },
  {
    title: "Verified AliExpress Price Drops This Week (17 December 2026)",
    seoTitle: "Verified AliExpress Price Drops: 17 December 2026",
    navTitle: "Verified drops: 17 Dec 2026",
    slug: "verified-price-drops-17-december-2026",
    date: "2026-12-17",
    tag: "Price Drops",
    excerpt:
      "Nine verified AliExpress price drops from our own price history, including a 70mai 4K dash cam at $54.99 and an OUKITEL P800 power station at $239.09.",
    image: "/fixtures/articles/verified-price-drops-17-december-2026.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Dash Cams Under $100",
    seoTitle: "Best Dash Cams Under $100: 1080p, 2K and 3-Camera Picks",
    slug: "best-dash-cams-under-100",
    date: "2027-01-01",
    published: "2026-12-05",
    tag: "Car Tech",
    excerpt:
      "We compared sub-$100 dash cams on video, heat resistance and seller history. See why the 70mai A210 is our pick, plus a 2K step-up and a 3-camera option.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/S63c7bdb9af6c4d3f8060a67a61012806x.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Vacuums Under $300",
    slug: "best-vacuums-under-300",
    date: "2026-12-03",
    tag: "Vacuums",
    excerpt:
      "Cordless vacuums are convenient, but runtime, weight and filter cost decide whether you actually use one.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/Sd3f708d62b7d4252a0d806b09ad5af14g.png",
    author: "Editorial Team",
  },
  {
    title: "Best Air Fryers for Small Kitchens",
    seoTitle: "Best Air Fryer for Small Spaces: 3 Compact Picks",
    slug: "best-air-fryers-small-kitchens",
    date: "2027-01-01",
    tag: "Air Fryers",
    excerpt:
      "Cooking in a small space? We compare the ROUNY 5L, an 8.5QT family air fryer and an 18L oven-style model on footprint, capacity and price.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/S70f16a01667d47339d81ebbc011e8adbg.jpg",
    author: "Editorial Team",
  },
];

export const popularGuides: Guide[] = [
  ...latestGuides,
  {
    title: "Best Coffee Makers Under $100",
    seoTitle: "Best Coffee Maker Under $100: Espresso & Capsule Picks",
    slug: "coffee-makers-under-100",
    date: "2027-01-01",
    published: "2026-11-26",
    tag: "Coffee",
    excerpt:
      "Three coffee makers under $100 compared: DENOKIN portable espresso, a wireless travel pick and a capsule-ready HiBREW, with price and seller history.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/Sb8248c8d0d3d4b4985a6ba0df594d72bj.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Pet Cameras and Camera Feeders",
    slug: "best-pet-cameras",
    date: "2026-12-04",
    tag: "Pet Tech",
    excerpt:
      "A standalone camera is for watching; a camera feeder is for watching and feeding. Pick the job before the feature list.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/Se6d754fd4c9c4efb9e5b94a30da26421T.png",
    author: "Editorial Team",
  },
  {
    title: "Best Security Cameras Without a Subscription",
    slug: "budget-security-cameras-renters",
    date: "2026-12-02",
    tag: "Security",
    excerpt:
      "No drilling, no contract, and no camera that stops recording when the free trial ends.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/Sbc0a0f503bef4da38aa8afb66892d1a6j.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Smart Bulbs for Alexa",
    seoTitle: "Best Smart Bulbs for Alexa: Wi-Fi, Matter or Zigbee?",
    slug: "smart-bulbs-that-work-everywhere",
    date: "2027-01-01",
    tag: "Smart Home",
    excerpt:
      "Yeelight W3, a budget Tuya colour bulb and an Ewelink Matter bulb compared on Alexa setup, hubs, colour and price.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/Sa1c8e29563df4168a2856dbd493f145dL.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Soundbars for Small Living Rooms",
    seoTitle: "Best Soundbar for a Small Living Room: 3 Picks Compared",
    slug: "best-soundbars-small-living-rooms",
    date: "2027-01-01",
    published: "2026-11-29",
    tag: "TV & Audio",
    excerpt:
      "We compare three soundbars for small living rooms on HDMI and USB inputs, size, subwoofer and price, from a budget bar to a 2.1 setup.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/S30e5fa5dcd2d443e9d3528e5377fec44I.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Mechanical Keyboards Under $80",
    seoTitle: "Best Mechanical Keyboard Under $80: 3 Picks Compared",
    slug: "mechanical-keyboards-under-80",
    date: "2026-12-28",
    tag: "Home Office",
    excerpt:
      "Three mechanical keyboards under $80 compared: a 75% hot-swap board, a compact 60% model and a budget hot-swap mini, on layout, build and price.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/S22b84400e497480ca7502ed3be67aa9aw.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Portable Power Stations Under $300",
    slug: "best-portable-power-stations-under-300",
    date: "2026-12-01",
    tag: "Outdoor",
    excerpt:
      "Watt-hours decide how long it runs; watts decide what it can start. A 500Wh station is a weekend tool, not a whole-home backup.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/Sb6da2d2b3ae6407c945dccde7c6e613cl.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Massage Guns Under $50",
    seoTitle: "Best Massage Gun Under $50: 3 Picks Compared (2026)",
    slug: "best-massage-guns-under-50",
    date: "2026-12-28",
    tag: "Personal Care",
    excerpt:
      "Three massage guns under $50 compared on amplitude, stall force, noise and battery — including a light budget pick and a stronger 2026 model.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/S5a405c21c45e48299e80fa82fff25987G.jpeg",
    author: "Editorial Team",
  },
  {
    title: "Best Portable Projectors Under $150",
    seoTitle: "Best Projector Under $150: 3 Portable Picks Compared",
    slug: "best-mini-projectors-under-150",
    date: "2027-01-01",
    published: "2026-11-24",
    tag: "Projectors",
    excerpt:
      "Three portable projectors under $150 compared on native resolution, ANSI brightness, auto keystone and throw distance, from budget to 900 ANSI.",
    image:
      "https://ae-pic-a1.aliexpress-media.com/kf/Se3c91ab1866c4f00975d2126e3b1cb46v.jpeg",
    author: "Editorial Team",
  },
  {
    title: "Smart Speakers vs Smart Displays: Which Belongs in Your Kitchen?",
    seoTitle: "Smart Speaker vs Smart Display: Which Is Better?",
    slug: "smart-speakers-vs-displays",
    date: "2026-12-21",
    published: "2026-11-16",
    tag: "Smart Home",
    excerpt:
      "For most kitchens a smart speaker wins: smaller, cheaper and no screen to clean. A smart display is worth it only if you will use recipes, calls or cameras.",
    image: "/fixtures/articles/bose.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best E-Readers Under $150",
    seoTitle: "Best E-Reader Under $150: 3 Pocket Picks for 2026",
    slug: "best-e-readers-under-150",
    date: "2027-01-01",
    published: "2026-11-08",
    tag: "Reading",
    excerpt:
      "We compare the XTEINK X4 Classic, X3 and X4 on screen size, storage, battery and tracked AliExpress price to find the best pocket e-reader under $150.",
    image: "/fixtures/articles/survival.jpg",
    author: "Editorial Team",
  },
  {
    title: "How to Spot a Real AliExpress Deal",
    seoTitle: "How to Spot a Real AliExpress Deal: 5 Checks Before Buying",
    slug: "how-to-spot-a-real-aliexpress-deal",
    date: "2026-12-28",
    published: "2026-11-04",
    tag: "How-To",
    excerpt:
      "97.8% of tracked AliExpress listings advertised a discount, but only 13.9% had a verified drop. Run these five checks before you buy.",
    image: "/fixtures/articles/bose.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Desk Gadgets Under $50",
    seoTitle: "Best Desk Gadgets Under $50: 3 Picks Compared",
    slug: "best-desk-gadgets-under-50",
    date: "2026-12-28",
    tag: "Home Office",
    excerpt: "Three desk upgrades under $50: a clamp desk lamp, a 10Gbps USB-C hub and a monitor light bar, compared on price and seller history.",
    image: "/fixtures/articles/webcam.jpg",
    author: "Editorial Team",
  },
  {
    title: "Air Purifiers for Small Bedrooms",
    seoTitle: "Air Purifiers for Small Bedrooms: CADR, Filters & Noise",
    slug: "air-purifiers-small-bedrooms",
    date: "2026-12-28",
    tag: "Air & Climate",
    excerpt: "What CADR, HEPA filters, noise and replacement costs mean for a small bedroom — and what to check before buying.",
    image: "/fixtures/articles/survival.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Blenders for Smoothies Under $60",
    seoTitle: "Best Blenders for Smoothies Under $60: 3 Picks Compared",
    slug: "best-blenders-smoothies-under-60",
    date: "2026-12-28",
    tag: "Kitchen",
    excerpt: "Three blenders for smoothies under $60 compared: an 1800W countertop model and two portable USB-rechargeable blenders, on capacity, cleanup and price.",
    image: "/fixtures/articles/bose.jpg",
    author: "Editorial Team",
  },
  {
    title: "USB-C Chargers and Power Banks Worth Buying",
    seoTitle: "USB-C Chargers and Power Banks Worth Buying",
    slug: "usb-c-chargers-power-banks",
    date: "2026-12-28",
    tag: "Tech",
    excerpt:
      "Look for USB-PD and a real wattage rating. We compare a 240W GaN charger, a 67W travel charger and a 25,000mAh power bank.",
    image: "/fixtures/articles/webcam.jpg",
    author: "Editorial Team",
  },
  {
    title: "Electric Shavers for Sensitive Skin",
    seoTitle: "Electric Shavers for Sensitive Skin: 3 Picks Compared",
    slug: "electric-shavers-sensitive-skin",
    date: "2026-12-28",
    tag: "Personal Care",
    excerpt: "A foil shaver, an IPX7 wet/dry shaver and a budget rechargeable shaver compared — plus what to check before buying for sensitive skin.",
    image: "/fixtures/articles/bose.jpg",
    author: "Editorial Team",
  },
  {
    title: "How to Read AliExpress Seller Ratings",
    seoTitle: "How to Read AliExpress Seller Ratings: What the % Means",
    slug: "how-to-read-aliexpress-seller-ratings",
    date: "2026-12-28",
    tag: "How-To",
    excerpt: "A 95% positive rating means something different on a store with 40 orders than one with 40,000. Read the percentage, order count and item reviews together.",
    image: "/fixtures/articles/webcam.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Coffee Grinders Under $50",
    seoTitle: "Best Coffee Grinder Under $50: Burr Picks Compared",
    slug: "best-coffee-grinders-under-50",
    date: "2026-12-28",
    tag: "Coffee",
    excerpt:
      "Electric or manual, burr beats blade for even grounds. Compare the Wancle electric burr mill, Havmore portable grinder and a 2-in-1 pick under $50.",
    image: "/fixtures/articles/bose.jpg",
    author: "Editorial Team",
  },
  {
    title: "Robot Vacuum Maintenance Checklist",
    seoTitle: "Robot Vacuum Maintenance Checklist: 5-Minute Routine",
    slug: "robot-vacuum-maintenance-checklist",
    date: "2026-12-28",
    tag: "Vacuums",
    excerpt: "A five-minute routine to keep a robot vacuum from smearing dust: empty the bin, clear the brushes, check the sensors and rinse the mop pads.",
    image: "/fixtures/articles/survival.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Small Soundbars for Small Rooms",
    seoTitle: "Best Small Soundbar: 3 Compact Picks Compared",
    slug: "best-small-soundbars",
    date: "2027-01-01",
    tag: "TV & Audio",
    excerpt:
      "Three small soundbars compared: two USB-powered mini sound bars for a desk or small TV and a 240W 2.1 model with a wireless subwoofer.",
    image: "https://ae-pic-a1.aliexpress-media.com/kf/See0cf89db0e24c84ad83caf1233499a32.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best 4K 8MP PoE IP Cameras on AliExpress",
    seoTitle: "Best 4K 8MP PoE IP Camera: 3 Picks Compared",
    slug: "best-4k-8mp-poe-ip-cameras",
    date: "2027-01-01",
    tag: "Security",
    excerpt:
      "Three tracked PoE IP cameras compared on 4K/8MP options, two-way audio, H.265 and ONVIF support, plus seller history and what to check before buying.",
    image: "https://ae-pic-a1.aliexpress-media.com/kf/S023241256ed84c0fb4b00156f3426a552.jpg",
    author: "Editorial Team",
  },
  {
    title: "Best Wireless CarPlay Adapters for iPhone",
    seoTitle: "Best Wireless CarPlay Adapter: 3 Picks Compared",
    slug: "best-wireless-carplay-adapters",
    date: "2026-12-30",
    tag: "Car Tech",
    excerpt:
      "Three wireless CarPlay adapters compared: a plug-and-play USB/USB-C dongle, a dual CarPlay and Android Auto adapter, and an Android 15 AI box.",
    image: "https://ae-pic-a1.aliexpress-media.com/kf/S074d7615a04741959de973d9433d616fN.jpg",
    author: "Editorial Team",
  },
];

const featuredGuideOrder = [
  "aliexpress-discounts-vs-verified-drops",
  "verified-price-drops-17-december-2026",
  "best-dash-cams-under-100",
  "best-pet-cameras",
  "best-vacuums-under-300",
  "best-air-fryers-small-kitchens",
  "coffee-makers-under-100",
  "smart-bulbs-that-work-everywhere",
  "budget-security-cameras-renters",
  "best-soundbars-small-living-rooms",
  "best-portable-power-stations-under-300",
  "best-massage-guns-under-50",
  "mechanical-keyboards-under-80",
  "best-mini-projectors-under-150",
  "best-small-soundbars",
  "best-4k-8mp-poe-ip-cameras",
  "best-wireless-carplay-adapters",
];

export const homepageGuides = [...popularGuides].sort((a, b) => {
  const aIndex = featuredGuideOrder.indexOf(a.slug);
  const bIndex = featuredGuideOrder.indexOf(b.slug);
  return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
});

export const faqs = [
  {
    q: "How do you choose what to recommend?",
    a: "We compare products on price, positive evaluation rate, recent orders and what the listing actually includes. We favour clear specifications and enough order history to judge. A seller's list-price discount alone is not enough.",
  },
  {
    q: "Do you sell these yourself?",
    a: "No. We recommend what is worth buying and send you to AliExpress, so you check out on a platform you already use. We never take payment or handle delivery.",
  },
  {
    q: "How do you make money?",
    a: "Some links on this site are affiliate links. If you buy through one we may earn a small commission, and it costs you nothing extra. That commission never changes the price you pay.",
  },
  {
    q: "Are the prices here current?",
    a: "We check prices on a schedule, and every listing shows when it was last checked. AliExpress changes prices and coupons constantly, so treat the figure as a guide and confirm it on the retailer page.",
  },
  {
    q: "Why is a popular product missing?",
    a: "Usually because it did not earn a place. A shortlist that includes everything is a catalogue, and a catalogue is not a recommendation. We leave out products with weak order history, unclear specs or prices that are not actually competitive.",
  },
];

export const brands = [
  {
    name: "Anker",
    slug: "anker",
    count: 0,
    description: "No current title matches for Anker chargers, power banks or audio.",
    matchNote:
      "No tracked listing currently has Anker as a whole word in its title. Compatible cables or chargers that name Anker only in body copy are not counted.",
  },
  {
    name: "Baseus",
    slug: "baseus",
    count: 0,
    description:
      "Chargers, cables, power banks, car chargers, air pumps, dash cams, earbuds and speakers whose titles carry the Baseus name.",
    matchNote:
      "Matched by the whole word Baseus in the listing title. These are Baseus-branded listings, but a title match is not a check of authenticity or stock.",
  },
  {
    name: "Ugreen",
    slug: "ugreen",
    count: 0,
    description:
      "USB-C hubs and docks, chargers, capture cards, webcams, car mounts and a tire inflator whose titles name UGREEN.",
    matchNote:
      "Matched by the whole word UGREEN in the listing title. Counts include every tracked listing naming UGREEN, not only a single product line.",
  },
  {
    name: "Xiaomi",
    slug: "xiaomi",
    count: 0,
    description:
      "Xiaomi and Mijia listings plus compatible accessories and chargers whose titles name Xiaomi or Mijia.",
    matchNote:
      "Matched by the whole words Xiaomi or Mijia in the listing title. The count includes genuine Xiaomi/Mijia ecosystem items such as toothbrushes, pumps, light bars and vacuums, as well as third-party chargers, cables and holders that mention Xiaomi for compatibility.",
  },
  {
    name: "Roborock",
    slug: "roborock",
    count: 0,
    description: "No current title matches for Roborock robot vacuums or accessories.",
    matchNote:
      "No tracked listing currently has Roborock as a whole word in its title. Robot vacuums from other names are listed under Vacuums & Floor Care.",
  },
  {
    name: "JBL",
    slug: "jbl",
    count: 0,
    description:
      "Two JBL-branded portable speakers plus third-party replacement drivers and repair parts whose titles say they are for JBL models.",
    matchNote:
      "Matched by the whole word JBL in the listing title. Most matches are third-party speaker parts described as compatible with JBL models, not JBL-manufactured products; check the seller and listing before assuming a part is genuine.",
  },
  {
    name: "Dreame",
    slug: "dreame",
    count: 0,
    description:
      "Two accessories for Dreame vacuums: a floor-cleaning solution and a pet-hair brush kit.",
    matchNote:
      "Matched by the whole word Dreame in the listing title. Both current matches are accessories for Dreame vacuums rather than complete Dreame machines, and one is a cleaning solution.",
  },
  {
    name: "TP-Link",
    slug: "tp-link",
    count: 0,
    description:
      "One baby-monitor floor stand whose title lists TP-Link among compatible brands; it is not a TP-Link networking product.",
    matchNote:
      "Matched by TP-Link or TP Link in the listing title. The single current match is a third-party floor stand that names TP-Link as one compatible baby-monitor brand, not a TP-Link router, plug or camera.",
  },
];

const brandAliases: Record<string, string[]> = {
  "tp-link": ["tp-link", "tp link"],
  "xiaomi": ["xiaomi", "mijia"],
};

const brandPattern = (value: string) =>
  new RegExp(`\\b${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[\\s-]+")}\\b`, "i");

const brandPatterns: Record<string, RegExp[]> = Object.fromEntries(
  brands.map((brand) => [
    brand.slug,
    (brandAliases[brand.slug] ?? [brand.name]).map(brandPattern),
  ]),
);

export const productsForBrand = (slug: string): Product[] => {
  const patterns = brandPatterns[slug];
  if (!patterns) return [];
  return curatedProducts.filter((product) => patterns.some((pattern) => pattern.test(product.title)));
};

for (const brand of brands) brand.count = productsForBrand(brand.slug).length;
export const activeBrands = brands.filter((brand) => brand.count > 0);
export const inactiveBrands = brands.filter((brand) => brand.count === 0);

export const brandsForProduct = (product: Product): typeof brands =>
  activeBrands.filter((brand) =>
    (brandPatterns[brand.slug] ?? []).some((pattern) => pattern.test(product.title)),
  );

export const footerGroups = [
  {
    title: "About the feed",
    links: [
      { label: "Special Offers", href: "/special-offers" },
      { label: "All Products", href: "/products" },
      { label: "About", href: "/about" },
      { label: "Editorial Policy", href: "/editorial-policy" },
      { label: "Editorial Team", href: "/authors/editorial-team" },
      { label: "Data & Research", href: "/data" },
      { label: "Contact Page", href: "/contact" },
      { label: "Our Newsletter", href: "/newsletter" },
    ],
  },
  {
    title: "Browse",
    links: [
      { label: "Best Sellers", href: "/best-sellers" },
      { label: "Price Drops", href: "/price-drops" },
      { label: "Gift Deals", href: "/gifts" },
      ...visibleCategories.slice(0, 6).map((c) => ({ label: c.name, href: `/categories/${c.slug}` })),
      { label: "All categories", href: "/categories" },
    ],
  },
  {
    title: "By brand",
    links: [
      ...activeBrands.slice(0, 6).map((brand) => ({ label: brand.name, href: `/brands/${brand.slug}` })),
      { label: "All brands", href: "/brands" },
    ],
  },
  {
    title: "Guides",
    links: [
      ...latestGuides.slice(0, 5).map((g) => ({ label: g.navTitle ?? g.title, href: `/articles/${g.slug}` })),
      ...popularGuides
        .slice(latestGuides.length, latestGuides.length + 1)
        .map((g) => ({ label: g.navTitle ?? g.title, href: `/articles/${g.slug}` })),
      { label: "All articles", href: "/articles" },
    ],
  },
];

export const formatMoney = (value: number | null) =>
  value == null
    ? "Check price"
    : value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

export const formatDate = (iso: string) => {
  const date = new Date(iso.includes("T") ? iso : `${iso}T12:00:00Z`);
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

export const formatShortDate = (iso: string) => {
  const date = new Date(`${iso}T12:00:00Z`);
  return {
    day: date.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" }),
    year: date.toLocaleDateString("en-US", { year: "numeric", timeZone: "UTC" }),
  };
};

// Near-duplicate marketplace listings can share a short title. Keep the
// concise title when it is unique, and add a factual differentiator only when
// it is not: the full listing title if that is unique, then the tracked price,
// then the listing id. No product is renamed or merged.
const shortTitleCounts = new Map<string, number>();
for (const product of allProducts) {
  shortTitleCounts.set(product.shortTitle, (shortTitleCounts.get(product.shortTitle) ?? 0) + 1);
}

export const productSeoTitle = (product: Product): string => {
  if ((shortTitleCounts.get(product.shortTitle) ?? 0) <= 1) return product.shortTitle;
  const group = allProducts.filter((item) => item.shortTitle === product.shortTitle);
  if (group.filter((item) => item.title === product.title).length === 1) return product.title;
  if (
    product.price != null &&
    group.filter((item) => item.price === product.price).length === 1
  ) {
    return `${product.shortTitle} · ${formatMoney(product.price)}`;
  }
  return `${product.shortTitle} · ${product.id.slice(-6)}`;
};
