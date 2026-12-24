import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { computePriceSignals } from "./lib/price-metrics.mjs";
import { selectDiscoveredButExcludedIds, selectProductsToWrite, selectStaleProductIds, shouldFullSync } from "./lib/sync-plan.mjs";
import { loadCuratedProducts } from "./lib/curation.mjs";

if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(".env");
  } catch {
    // .env is optional when the variables are already exported.
  }
}

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const prefixed = args.find((arg) => arg.startsWith(`--${name}=`));
  return prefixed ? prefixed.slice(name.length + 3) : fallback;
};
const API = "https://api-sg.aliexpress.com/sync";
const APP_KEY = process.env.ALIEXPRESS_APP_KEY || process.env.AE_APP_KEY || "";
const APP_SECRET = process.env.ALIEXPRESS_APP_SECRET || process.env.AE_APP_SECRET || "";
const TRACKING_ID = process.env.ALIEXPRESS_TRACKING_ID || process.env.AE_TRACKING_ID || "";
const CF_ACCOUNT = process.env.CF_ACCOUNT_ID || "";
const CF_D1 = process.env.CF_D1_DATABASE_ID || "";
const CF_TOKEN = process.env.CF_API_TOKEN || "";
const DRY = args.includes("--dry") || args.includes("--api-only");
const AUDIT = args.includes("--audit");
const PROBE = argValue("probe", "");
const FROM_CATALOG = args.includes("--from-catalog");
const CURATED_ONLY = args.includes("--curated-only");
const MERGE = args.includes("--merge");
const CURATED_BATCH_SIZE = 20;
const CURATED_REQUEST_INTERVAL_MS = 1200;
const CATEGORY_CAPS = { "car-tech": 400, default: 250 };
const PAGES = Math.max(1, Math.min(10, Number(argValue("pages", "3")) || 3));
const ONLY_COLLECTION = argValue("collection", "");
const CATALOG_OUT = process.env.CATALOG_OUT || "catalog.json";
const STALE_PRODUCT_DAYS = Math.max(1, Number(process.env.STALE_PRODUCT_DAYS || 7) || 7);

if (!APP_KEY || !APP_SECRET || !TRACKING_ID) {
  console.error(
    "Missing AliExpress credentials. Use ALIEXPRESS_APP_KEY / ALIEXPRESS_APP_SECRET / ALIEXPRESS_TRACKING_ID or AE_APP_KEY / AE_APP_SECRET / AE_TRACKING_ID.",
  );
  process.exit(1);
}
if (!DRY && !AUDIT && !PROBE && (!CF_ACCOUNT || !CF_D1 || !CF_TOKEN)) {
  console.error("Missing CF_ACCOUNT_ID / CF_D1_DATABASE_ID / CF_API_TOKEN. Use --dry to test without D1.");
  process.exit(1);
}

const collections = [
  {
    slug: "coffee-makers",
    name: "Coffee Makers & Espresso",
    keywords: ["coffee maker", "espresso machine", "drip coffee maker", "coffee grinder", "coffee machine", "single serve coffee maker", "cold brew coffee maker"],
  },
  {
    slug: "air-fryers",
    name: "Air Fryers & Smart Ovens",
    keywords: [
      "air fryer",
      "air fryer 5l",
      "air fryer 6l",
      "air fryer 8l",
      "air fryer 4l",
      "air fryer 7l",
      "air fryer 10l",
      "air fryer 12l",
      "digital air fryer",
      "glass air fryer",
      "air fryer oven",
      "airfryer",
      "toaster oven",
      "countertop oven",
      "convection oven",
    ],
  },
  {
    slug: "smart-speakers",
    name: "Smart Speakers & Displays",
    keywords: ["smart speaker", "bluetooth speaker", "smart display", "soundbar", "portable speaker", "party speaker"],
  },
  {
    slug: "security-cameras",
    name: "Security Cameras & Doorbells",
    keywords: ["security camera", "video doorbell", "indoor camera", "outdoor camera", "wifi camera", "ptz camera", "solar security camera", "doorbell camera", "4k security camera"],
  },
  {
    slug: "streaming-devices",
    name: "Streaming Devices",
    keywords: ["tv box", "streaming stick", "android tv", "android tv box", "google tv box", "tv box 4k"],
  },
  {
    slug: "e-readers",
    name: "E-Readers & Accessories",
    keywords: ["e reader", "e ink tablet", "ebook reader", "e ink notebook", "digital paper"],
  },
  {
    slug: "vacuums-floor-care",
    name: "Vacuums & Floor Care",
    keywords: ["robot vacuum", "cordless vacuum", "steam mop", "carpet cleaner", "wet dry vacuum", "pet hair vacuum", "handheld vacuum", "robot vacuum mop", "cordless stick vacuum"],
  },
  {
    slug: "air-climate",
    name: "Air Purifiers & Climate",
    keywords: ["air purifier", "humidifier", "dehumidifier", "electric fan", "air circulator", "tower fan", "space heater", "air quality monitor", "evaporative cooler"],
  },
  {
    slug: "personal-care",
    name: "Personal Care & Grooming",
    keywords: ["electric shaver", "hair dryer", "hair straightener", "massage gun", "electric toothbrush", "hair curler", "body trimmer", "facial cleanser", "foot massager"],
  },
  {
    slug: "tv-audio",
    name: "TV & Audio",
    keywords: ["soundbar", "tv speaker", "bluetooth earbuds", "home theater", "bluetooth speaker", "bookshelf speakers", "subwoofer", "av receiver"],
  },
  {
    slug: "kitchen-appliances",
    name: "Kitchen Appliances",
    keywords: ["food processor", "stand mixer", "electric kettle", "blender", "rice cooker", "electric grill", "vacuum sealer", "ice maker"],
  },
  {
    slug: "home-office",
    name: "Home Office & Desk",
    keywords: ["desk lamp", "mechanical keyboard", "usb c hub", "monitor stand", "gaming mouse", "webcam", "microphone", "laptop stand", "monitor light bar"],
  },
  {
    slug: "smart-home",
    name: "Smart Home & Lighting",
    keywords: [
      "smart bulb",
      "wifi bulb",
      "smart plug",
      "smart socket",
      "smart switch",
      "smart lock",
      "led strip",
      "smart sensor",
      "zigbee",
      "smart curtain",
      "smart thermostat",
      "rgbic light",
      "outdoor smart light",
      "smart water sensor",
    ],
  },
  {
    slug: "outdoor-patio",
    name: "Outdoor & Patio",
    keywords: [
      "camping light",
      "camping lantern",
      "portable power station",
      "solar panel",
      "patio light",
      "solar light",
      "garden tool",
      "pressure washer",
      "leaf blower",
      "camping stove",
      "mosquito killer",
      "patio heater",
      "portable fridge",
      "camping chair",
      "solar charger",
    ],
  },
  {
    slug: "car-tech",
    name: "Car & Auto Gadgets",
    keywords: [
      "dash cam",
      "car phone holder",
      "jump starter",
      "tire inflator",
      "car vacuum cleaner",
      "obd2 scanner",
      "carplay adapter",
      "car led light",
      "car cleaning gel",
      "car headlight",
      "car dash camera",
      "portable air compressor",
      "car interior light",
    ],
  },
  {
    slug: "pet-tech",
    name: "Pet Tech & Supplies",
    keywords: [
      "smart pet feeder",
      "pet water fountain",
      "pet camera",
      "dog grooming vacuum",
      "automatic cat litter box",
      "pet gps tracker",
      "dog clipper",
      "pet hair remover",
      "pet vacuum",
      "dog camera",
      "cat toy",
      "pet feeder camera",
    ],
  },
  {
    slug: "gaming",
    name: "Gaming & Controllers",
    keywords: [
      "game controller",
      "gaming mouse",
      "mechanical keyboard",
      "gaming headset",
      "retro handheld",
      "gamepad",
      "capture card",
      "vr headset",
      "gaming keyboard",
      "arcade stick",
    ],
  },
  {
    slug: "projectors",
    name: "Projectors & Home Cinema",
    keywords: [
      "mini projector",
      "portable projector",
      "projector 1080p",
      "home projector",
      "projector 4k",
      "smart projector",
      "laser projector",
      "projector screen",
    ],
  },
  {
    slug: "phone-accessories",
    name: "Phone & Charging",
    keywords: [
      "gan charger",
      "power bank",
      "magsafe charger",
      "usb c cable",
      "wireless charger",
      "car charger",
      "charging station",
      "phone stand",
      "usb c hub",
      "65w charger",
    ],
  },
  {
    slug: "kitchen-gadgets",
    name: "Kitchen Gadgets",
    keywords: [
      "oil sprayer",
      "kitchen thermometer",
      "knife sharpener",
      "vegetable chopper",
      "kitchen scale",
      "milk frother",
      "sous vide",
      "can opener",
      "kitchen organizer",
      "food storage",
    ],
  },
  {
    slug: "cleaning-organization",
    name: "Cleaning & Organization",
    keywords: [
      "electric spin scrubber",
      "steam cleaner",
      "cordless mop",
      "vacuum storage bag",
      "storage organizer",
      "shoe rack",
      "cleaning brush",
      "window cleaner",
      "drain cleaner",
      "laundry basket",
    ],
  },
  {
    slug: "baby-kids",
    name: "Baby & Kids",
    keywords: [
      "baby monitor",
      "bottle warmer",
      "baby night light",
      "white noise machine",
      "stroller fan",
      "baby thermometer",
      "breast pump",
      "baby swing",
      "diaper bag",
      "kids camera",
    ],
  },
  {
    slug: "toys-hobby",
    name: "Toys & Hobby",
    keywords: [
      "rc car",
      "drone",
      "building blocks",
      "3d printer",
      "diamond painting",
      "rc plane",
      "robot toy",
      "model kit",
      "fpv drone",
      "kids toy",
    ],
  },
  {
    slug: "fitness-wellness",
    name: "Fitness & Wellness",
    keywords: [
      "smart scale",
      "massage gun",
      "posture corrector",
      "red light therapy",
      "foot massager",
      "resistance bands",
      "ems stimulator",
      "sleep aid",
      "fitness tracker",
      "smart ring",
    ],
  },
];

const filters = {
  "coffee-makers": {
    include: [/coffee maker/i, /espresso/i, /coffee machine/i, /drip coffee/i, /coffee grinder/i, /pour over/i, /french press/i, /moka/i, /cold brew/i],
    exclude: [/mat/i, /paper/i, /filter/i, /tamper/i, /portafilter/i, /pitcher/i, /knock box/i, /distribution/i, /distributor/i, /stirrer/i, /needle/i, /wdt/i, /dosing/i, /funnel/i, /cleaning/i, /brush/i, /sticker/i, /organizer/i, /holder/i, /stand/i, /rack/i, /scale/i, /thermometer/i, /frother/i],
    minPrice: 15,
  },
  "air-fryers": {
    include: [/air ?fryer/i, /airfryer/i, /smart oven/i, /toaster oven/i, /countertop oven/i, /convection oven/i],
    exclude: [/liner/i, /paper/i, /parchment/i, /rack/i, /mat/i, /brush/i, /replacement/i, /part/i, /accessor/i, /skewer/i, /mold/i, /cover/i, /bag/i, /filter/i, /compatible/i, /\bfor (ninja|cosori|philips|tefal|instant|chefman|gourmia|nuwave|dash)\b/i, /thermometer/i, /mitt/i, /glove/i],
    minPrice: 20,
  },
  "smart-speakers": {
    include: [/speaker/i, /soundbar/i, /smart display/i],
    exclude: [/cable/i, /aux/i, /adapter/i, /mount/i, /stand/i, /case/i, /cover/i, /remote/i, /bracket/i, /charger/i, /battery/i, /splitter/i, /glasses/i, /sunglasses/i, /development board/i, /module/i, /esp32/i, /raspberry/i, /diy/i, /motorcycle/i, /helmet/i, /intercom/i, /motorbike/i, /headphone/i, /earbuds/i, /earphone/i],
    minPrice: 15,
  },
  "security-cameras": {
    include: [/camera/i, /doorbell/i, /surveillance/i, /nvr/i],
    exclude: [/mount/i, /bracket/i, /cable/i, /adapter/i, /charger/i, /cover/i, /case/i, /card/i, /power/i, /solar/i, /panel/i, /stand/i, /dash ?cam/i, /\bcar\b/i, /motorcycle/i, /digital camera/i, /endoscope/i, /mouth/i, /flash/i, /action camera/i, /body ?cam/i, /baby monitor/i, /glasses/i, /vlog/i, /camcorder/i, /drone/i],
    minPrice: 15,
  },
  "streaming-devices": {
    include: [/tv box/i, /streaming stick/i, /media player/i, /android tv/i, /tv stick/i],
    exclude: [/cable/i, /adapter/i, /remote/i, /case/i, /cover/i, /mount/i, /bracket/i, /splitter/i, /monitor/i, /display/i, /tablet/i, /laptop/i, /projector/i],
    minPrice: 15,
  },
  "e-readers": {
    include: [/e reader/i, /e-reader/i, /e ink/i, /ebook/i, /electronic book/i],
    exclude: [/case/i, /cover/i, /sleeve/i, /protector/i, /stand/i, /holder/i, /light/i, /charger/i, /cable/i, /bag/i],
    minPrice: 25,
  },
  "vacuums-floor-care": {
    include: [/robot vacuum/i, /vacuum cleaner/i, /cordless vacuum/i, /stick vacuum/i, /steam mop/i, /carpet cleaner/i, /wet dry/i],
    exclude: [/filter/i, /brush/i, /roller/i, /pad/i, /bag/i, /accessor/i, /replacement/i, /part/i, /dock/i, /hepa/i, /blade/i, /window/i, /glass/i, /keyboard/i, /\bcar\b/i, /auto/i, /vehicle/i, /motorcycle/i, /truck/i, /air duster/i, /blower/i, /compressed air/i, /jet/i],
    minPrice: 30,
  },
  "air-climate": {
    include: [/air purifier/i, /humidifier/i, /dehumidifier/i, /electric fan/i, /heater/i, /air cooler/i],
    exclude: [/filter/i, /replacement/i, /refill/i, /cover/i, /remote/i, /stand/i, /part/i, /accessor/i],
    minPrice: 15,
  },
  "personal-care": {
    include: [/shaver/i, /hair dryer/i, /straightener/i, /curler/i, /trimmer/i, /massage gun/i, /epilator/i, /electric toothbrush/i],
    exclude: [/blade/i, /replacement/i, /head/i, /case/i, /cover/i, /charger/i, /cable/i, /stand/i, /holder/i, /comb/i, /accessor/i, /part/i, /lint/i, /fabric/i, /clothes/i, /garment/i],
    minPrice: 8,
  },
  "tv-audio": {
    include: [/soundbar/i, /speaker/i, /earbuds/i, /headphone/i, /home theater/i, /amplifier/i, /subwoofer/i],
    exclude: [/cable/i, /mount/i, /bracket/i, /stand/i, /case/i, /cover/i, /adapter/i, /remote/i, /accessor/i],
    minPrice: 15,
  },
  "kitchen-appliances": {
    include: [/food processor/i, /stand mixer/i, /electric kettle/i, /blender/i, /toaster/i, /microwave/i, /pressure cooker/i, /rice cooker/i, /juicer/i],
    exclude: [/liner/i, /paper/i, /replacement/i, /part/i, /accessor/i, /mat/i, /cover/i, /bag/i, /filter/i, /blade/i, /whisk/i, /attachment/i, /tray/i, /base/i, /holder/i],
    minPrice: 15,
  },
  "home-office": {
    include: [/desk lamp/i, /monitor/i, /keyboard/i, /mouse/i, /usb c hub/i, /docking station/i, /webcam/i, /microphone/i],
    exclude: [/cable/i, /adapter/i, /keycap/i, /mouse pad/i, /wrist/i, /cover/i, /case/i, /bag/i, /holder/i, /acrylic/i, /base/i],
    minPrice: 8,
  },
  "smart-home": {
    include: [/\b(bulb|plug|socket|switch|strip|lock|sensor|curtain|thermostat|relay|dimmer|gateway)\b/i],
    exclude: [/holder/i, /mount/i, /adapter/i, /remote/i, /battery/i, /charger/i, /cable/i, /cover/i, /controller/i, /accessor/i, /network/i, /ethernet/i, /gigabit/i, /poe/i, /soap/i, /trash/i, /headlamp/i, /flashlight/i, /watch/i, /phone/i, /camera/i, /doorbell/i, /usb/i, /dock/i, /laptop/i, /keyboard/i, /mouse/i, /hdmi/i, /kvm/i, /parking/i, /tpms/i, /pick/i, /\bcar\b/i, /trunk/i, /motorcycle/i, /vehicle/i, /automotive/i, /truck/i],
    minPrice: 5,
  },
  "outdoor-patio": {
    include: [/camping light/i, /camping lantern/i, /power station/i, /solar panel/i, /solar light/i, /patio light/i, /garden tool/i, /pressure washer/i, /leaf blower/i, /camping stove/i, /mosquito killer/i, /patio heater/i, /solar generator/i, /garden sprinkler/i, /string light/i],
    exclude: [/replacement/i, /part/i, /cover/i, /bag/i, /stand/i, /extension/i, /adapter/i, /controller/i, /remote/i, /mount/i, /bracket/i, /cable/i, /connector/i],
    minPrice: 15,
  },
  "car-tech": {
    include: [/dash ?cam/i, /phone holder/i, /jump starter/i, /tire inflator/i, /air compressor/i, /car vacuum/i, /obd/i, /carplay/i, /car led/i, /cleaning gel/i, /headlight/i, /car charger/i],
    exclude: [/toy/i, /model/i, /sticker/i, /decal/i, /floor mat/i, /seat cover/i, /steering wheel/i, /sunshade/i, /key case/i, /keychain/i, /dash ?cam (mount|holder|bracket|cable|charger)/i, /phone holder (pad|clip)/i, /replacement/i],
    minPrice: 10,
  },
  "pet-tech": {
    include: [/pet feeder/i, /(cat|dog|pet) water fountain/i, /pet camera/i, /(dog|pet) grooming vacuum/i, /(cat|automatic) litter box/i, /(pet|dog|cat) gps/i, /dog clipper/i, /pet hair/i, /deshedding/i, /pet dryer/i, /pet vacuum/i, /dog camera/i, /cat toy/i],
    exclude: [/filter/i, /replacement/i, /accessor/i, /bag/i, /sticker/i, /toy/i, /cable/i, /charger/i],
    minPrice: 10,
  },
  gaming: {
    include: [/controller/i, /gamepad/i, /gaming mouse/i, /gaming keyboard/i, /mechanical keyboard/i, /gaming headset/i, /headset/i, /handheld/i, /capture card/i, /vr headset/i, /arcade stick/i, /joystick/i],
    exclude: [/replacement/i, /keycap/i, /mouse ?pad/i, /skin/i, /sticker/i, /case/i, /cover/i, /cable/i, /charger/i, /stand/i, /holder/i, /grip/i, /thumb/i, /dust/i, /chair/i, /desk/i, /table/i, /fan/i],
    minPrice: 10,
  },
  projectors: {
    include: [/projector/i],
    exclude: [/screen/i, /mount/i, /stand/i, /bracket/i, /remote/i, /case/i, /bag/i, /lens/i, /filter/i, /replacement/i, /tripod/i, /replacement lamp/i, /lamp bulb/i, /\bfor (hy300|magcubic|xiaomi|wanbo|yaber|xgimi)\b/i, /galaxy/i, /star projector/i, /night light/i, /planetarium/i, /star light/i],
    minPrice: 30,
  },
  "phone-accessories": {
    include: [/charger/i, /power bank/i, /charging station/i, /magsafe/i, /usb ?c cable/i, /wireless charger/i, /car charger/i, /phone stand/i, /phone holder/i, /usb ?c hub/i],
    exclude: [/replacement/i, /case/i, /cover/i, /screen protector/i, /cable organizer/i, /\b(aa|aaa|18650|c18650)\b/i],
    minPrice: 5,
  },
  "kitchen-gadgets": {
    include: [/oil sprayer/i, /thermometer/i, /knife sharpener/i, /sharpener/i, /chopper/i, /kitchen scale/i, /milk frother/i, /sous vide/i, /can opener/i, /kitchen organizer/i, /food storage/i, /measuring cup/i, /peeler/i, /grater/i, /strainer/i],
    exclude: [/replacement/i, /part/i, /brush/i, /\bfor (ninja|thermomix)\b/i, /cover/i, /bag/i, /medical/i, /ear/i, /forehead/i, /baby/i, /body/i, /bathroom/i],
    minPrice: 5,
  },
  "cleaning-organization": {
    include: [/spin scrubber/i, /steam cleaner/i, /steam mop/i, /cordless mop/i, /vacuum storage/i, /storage organizer/i, /shoe rack/i, /laundry basket/i, /cleaning brush/i, /window cleaner/i, /drain/i, /mop/i, /scrubber/i],
    exclude: [/replacement/i, /refill/i, /replacement pad/i, /refill pad/i, /pad only/i, /mopping pads/i, /filter/i, /\bfor (dyson|tineco|shark)\b/i, /part/i, /liquid/i, /detergent/i, /spray bottle/i, /paper/i, /towel/i, /nose hair/i, /trimmer/i, /shaver/i, /makeup/i, /personal/i],
    minPrice: 10,
  },
  "baby-kids": {
    include: [/baby monitor/i, /bottle warmer/i, /night light/i, /white noise/i, /stroller fan/i, /baby thermometer/i, /breast pump/i, /baby swing/i, /diaper bag/i, /kids camera/i, /baby camera/i],
    exclude: [/replacement/i, /part/i, /cover/i, /bag only/i, /clothes/i, /shoes/i, /toy/i, /bottle only/i],
    minPrice: 10,
  },
  "toys-hobby": {
    include: [/rc car/i, /rc truck/i, /drone/i, /building block/i, /3d printer/i, /diamond painting/i, /rc plane/i, /robot toy/i, /model kit/i, /fpv/i, /kids toy/i, /diecast/i],
    exclude: [/replacement/i, /part/i, /battery/i, /charger/i, /propeller/i, /blade/i, /case/i, /bag/i, /sticker/i, /filament/i, /resin/i, /\bfor (dji|dji mini)\b/i, /landing gear/i, /build plate/i, /pei/i, /nozzle/i, /hotend/i, /wire kit/i, /\bfor (bambu|prusa|ender|creality)\b/i, /extruder/i, /thermistor/i],
    minPrice: 10,
  },
  "fitness-wellness": {
    include: [/smart scale/i, /body fat scale/i, /massage gun/i, /posture corrector/i, /red light/i, /foot massager/i, /resistance band/i, /ems/i, /sleep aid/i, /fitness tracker/i, /smart ring/i, /massager/i],
    exclude: [/replacement/i, /part/i, /replacement pad/i, /gel pad/i, /cover/i, /\bfor (theragun|hypervolt)\b/i, /medical/i, /oil/i, /mat/i, /yoga/i, /bathroom/i],
    minPrice: 10,
  },
  "ai-gadgets": {
    include: [/translator/i, /translation/i, /voice recorder/i, /recording device/i, /interpreter/i, /transcribe/i, /transcription/i],
    exclude: [/dictionary book/i, /sticker/i, /case/i, /cover/i, /replacement/i, /part/i, /cable/i, /charger/i, /stand only/i, /software/i, /subscription/i, /toy/i, /kids learning/i, /pen refill/i],
    minPrice: 25,
  },
};

const filterReason = (collection, item, price) => {
  const filter = filters[collection.slug];
  if (!filter) return null;
  const title = String(item.product_title || "");
  if (title.length < 15) return "short-title";
  if (filter.include && !filter.include.some((pattern) => pattern.test(title))) return "include";
  if (filter.exclude) {
    const hit = filter.exclude.find((pattern) => pattern.test(title));
    if (hit) return `exclude:${hit.source}`;
  }
  if (filter.minPrice && (price ?? 0) < filter.minPrice) return "price";
  const minRating = filter.minRating ?? 4.5;
  const rate = parseFloat(String(item.evaluate_rate || "").replace("%", ""));
  const sellerStars = Number.isFinite(rate) ? rate / 20 : 0;
  if (sellerStars < minRating) return "rating";
  if (Number(item.lastest_volume || 0) < 5) return "volume";
  return null;
};

const matchesFilter = (collection, item, price) => filterReason(collection, item, price) === null;

const imageKey = (url) => {
  const clean = String(url || "").split("?")[0];
  const file = clean.split("/").pop() || "";
  return file.replace(/\.(jpe?g|png|webp)$/i, "").toLowerCase();
};

const dedupeCatalog = (items) => {
  const byTitle = new Map();
  for (const item of items) {
    const key = item.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .slice(0, 80);
    const existing = byTitle.get(key);
    if (
      !existing ||
      (item.price ?? Number.POSITIVE_INFINITY) < (existing.price ?? Number.POSITIVE_INFINITY)
    ) {
      byTitle.set(key, item);
    }
  }
  const byImage = new Map();
  for (const item of byTitle.values()) {
    const key = imageKey(item.image);
    if (!key) {
      byImage.set(item.id, item);
      continue;
    }
    const existing = byImage.get(key);
    if (!existing || (item.recentOrders || 0) > (existing.recentOrders || 0)) {
      byImage.set(key, item);
    }
  }
  return [...byImage.values()];
};

const applyCategoryCaps = (items) => {
  const groups = new Map();
  for (const item of items) {
    const list = groups.get(item.categorySlug) || [];
    list.push(item);
    groups.set(item.categorySlug, list);
  }
  const capped = [];
  for (const [slug, group] of groups) {
    const cap = CATEGORY_CAPS[slug] ?? CATEGORY_CAPS.default;
    capped.push(
      ...group
        .sort((a, b) => (b.recentOrders || 0) - (a.recentOrders || 0))
        .slice(0, cap),
    );
  }
  return capped;
};

const isCatalogItemValid = (item) => {
  const collection = collections.find((entry) => entry.slug === item.categorySlug);
  if (!collection) return true;
  return (
    filterReason(
      collection,
      {
        product_title: item.title,
        target_sale_price: item.price,
        lastest_volume: item.recentOrders ?? item.reviewCount,
        evaluate_rate: item.sellerRating ?? (item.rating ? item.rating * 20 : 0),
      },
      item.price,
    ) === null
  );
};

const ACCESSORY_RE =
  /\b(liner|parchment|paper|mold|skewer|brush|replacement|accessor(?:y|ies)|cover|case|bag|stand|mount|holder|rack|mat|filter|basket)\b/i;

const fetchProducts = async (keyword, page) => {
  const result = await call("aliexpress.affiliate.product.query", {
    keywords: keyword,
    page_no: String(page),
    page_size: "50",
    target_currency: "USD",
    target_language: "EN",
    ship_to_country: "US",
    tracking_id: TRACKING_ID,
    sort: "LAST_VOLUME_DESC",
  });
  const rawProducts = result?.products?.product ?? [];
  return Array.isArray(rawProducts) ? rawProducts : [rawProducts];
};

const formatReasons = (reasons) =>
  Object.entries(reasons)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([reason, count]) => `${reason}=${count}`)
    .join(", ");

const auditQueries = async (onlyCollection) => {
  const active = onlyCollection
    ? collections.filter((collection) => collection.slug === onlyCollection)
    : collections;
  if (active.length === 0) throw new Error(`Unknown collection "${onlyCollection}".`);
  console.log(`Auditing ${active.length} collections, page 1 only...\n`);
  const rows = [];
  for (const collection of active) {
    const stats = { total: 0, passed: 0, accessories: 0, reasons: {} };
    for (const keyword of collection.keywords) {
      try {
        const items = await fetchProducts(keyword, 1);
        for (const item of items) {
          stats.total += 1;
          const title = String(item.product_title || "");
          if (ACCESSORY_RE.test(title)) stats.accessories += 1;
          const price = Number(item.target_sale_price || item.sale_price || 0) || null;
          const reason = filterReason(collection, item, price);
          if (!reason) stats.passed += 1;
          else stats.reasons[reason] = (stats.reasons[reason] || 0) + 1;
        }
      } catch (error) {
        console.warn(`probe failed (${collection.slug}/${keyword}): ${String(error.message || error)}`);
      }
      await sleep(220);
    }
    rows.push({ slug: collection.slug, ...stats });
  }
  const pad = (value, width) => String(value).padEnd(width);
  console.log(pad("collection", 24), pad("seen", 6), pad("pass", 6), pad("pass%", 7), pad("acc%", 7), "top rejection reasons");
  for (const row of rows) {
    const passRate = row.total ? ((row.passed / row.total) * 100).toFixed(0) : "0";
    const accRate = row.total ? ((row.accessories / row.total) * 100).toFixed(0) : "0";
    console.log(
      pad(row.slug, 24),
      pad(row.total, 6),
      pad(row.passed, 6),
      pad(`${passRate}%`, 7),
      pad(`${accRate}%`, 7),
      formatReasons(row.reasons),
    );
  }
};

const probeKeywords = async (collection, keywords) => {
  if (!collection) throw new Error("Pass --collection=<slug> with --probe.");
  console.log(`Probing ${keywords.length} keywords against "${collection.slug}" filter...\n`);
  for (const keyword of keywords) {
    try {
      const items = await fetchProducts(keyword, 1);
      const passed = [];
      const reasons = {};
      for (const item of items) {
        const price = Number(item.target_sale_price || item.sale_price || 0) || null;
        const reason = filterReason(collection, item, price);
        if (!reason) passed.push(item);
        else reasons[reason] = (reasons[reason] || 0) + 1;
      }
      console.log(
        `${keyword.padEnd(30)} seen=${String(items.length).padStart(3)} pass=${String(passed.length).padStart(3)}  ${formatReasons(reasons)}`,
      );
      passed
        .slice(0, 3)
        .forEach((item) =>
          console.log(`   ok: ${String(item.product_title || "").slice(0, 90)} | $${item.target_sale_price || item.sale_price}`),
        );
    } catch (error) {
      console.warn(`${keyword}: ${String(error.message || error)}`);
    }
    await sleep(220);
  }
};

const md5 = (value) => createHash("md5").update(value, "utf8").digest("hex").toUpperCase();

const signParams = (params, secret) => {
  const keys = Object.keys(params).sort();
  const base = `${secret}${keys.map((key) => `${key}${params[key]}`).join("")}${secret}`;
  return md5(base);
};

const cleanShortTitle = (title) => {
  const first = title.split(/[,|]/)[0].trim();
  const base = first.length >= 8 ? first : title;
  if (base.length <= 60) return base;
  const cut = base.slice(0, 60);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim();
};

const slugify = (value) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const call = async (method, extra = {}) => {
  const params = {
    app_key: APP_KEY,
    method,
    timestamp: String(Date.now()),
    format: "json",
    v: "2.0",
    sign_method: "md5",
    ...extra,
  };
  params.sign = signParams(params, APP_SECRET);

  const response = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: new URLSearchParams(params),
  });
  if (!response.ok) throw new Error(`AliExpress HTTP ${response.status}`);
  const json = await response.json();
  if (process.env.AE_DEBUG === "1") {
    console.log("AE_DEBUG", method, JSON.stringify(json).slice(0, 2000));
  }
  const key = `${method.replaceAll(".", "_")}_response`;
  const payload = json[key];
  if (!payload) {
    if (json.error_response) {
      throw new Error(`${json.error_response.code}: ${json.error_response.msg || "AliExpress error"}`);
    }
    throw new Error(`Unexpected AliExpress response for ${method}`);
  }
  const resp = payload.resp_result;
  if (resp?.resp_code && Number(resp.resp_code) !== 200) {
    throw new Error(`${resp.resp_code}: ${resp.resp_msg || "AliExpress error"}`);
  }
  return resp?.result ?? resp;
};

const queryProducts = async () => {
  const byId = new Map();
  const activeCollections = ONLY_COLLECTION
    ? collections.filter((collection) => collection.slug === ONLY_COLLECTION)
    : collections;
  if (activeCollections.length === 0) {
    throw new Error(`Unknown collection "${ONLY_COLLECTION}".`);
  }
  for (const collection of activeCollections) {
    for (const keyword of collection.keywords) {
      for (let page = 1; page <= PAGES; page++) {
        try {
          const items = await fetchProducts(keyword, page);
          for (const item of items) {
            const id = String(item.product_id);
            if (!byId.has(id)) {
              byId.set(id, { ...item, _collection: collection });
            }
          }
          console.log(`${collection.slug} / ${keyword} page ${page}: ${items.length}`);
          if (items.length < 50) break;
        } catch (error) {
          console.warn(`Query failed (${collection.slug}/${keyword}/p${page}): ${String(error.message || error)}`);
          break;
        }
        await sleep(220);
      }
    }
  }
  return [...byId.values()];
};

const fetchCuratedProducts = async (entries) => {
  const byId = new Map(entries.map((entry) => [String(entry.id), entry]));
  const ids = [...byId.keys()];
  const items = [];
  if (ids.length > 0) await sleep(CURATED_REQUEST_INTERVAL_MS);
  for (let i = 0; i < ids.length; i += CURATED_BATCH_SIZE) {
    const batch = ids.slice(i, i + CURATED_BATCH_SIZE);
    let batchItems = [];
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const result = await call("aliexpress.affiliate.productdetail.get", {
          product_ids: batch.join(","),
          tracking_id: TRACKING_ID,
          target_currency: "USD",
          target_language: "EN",
          ship_to_country: "US",
        });
        const rawProducts = result?.products?.product;
        batchItems = Array.isArray(rawProducts) ? rawProducts : rawProducts ? [rawProducts] : [];
        break;
      } catch (error) {
        console.warn(
          `Curated batch ${i + 1}-${i + batch.length} attempt ${attempt} failed: ${String(error.message || error)}`,
        );
        if (attempt === 4) break;
        await sleep(2000 * attempt);
      }
    }
    for (const item of batchItems) {
      if (!item || !item.product_id) continue;
      const entry = byId.get(String(item.product_id));
      if (!entry) continue;
      const collection = collections.find((entryItem) => entryItem.slug === entry.category);
      if (!collection) continue;
      items.push({ ...item, _collection: collection });
    }
    console.log(
      `Curated refresh ${Math.min(i + batch.length, ids.length)}/${ids.length}: ${batchItems.length} returned`,
    );
    if (i + CURATED_BATCH_SIZE < ids.length) await sleep(CURATED_REQUEST_INTERVAL_MS);
  }
  return items;
};

const toProduct = (item) => {
  const title = String(item.product_title || "").replace(/\s+/g, " ").trim();
  const id = String(item.product_id);
  const sale = Number(item.target_sale_price || item.sale_price || 0) || null;
  const original = Number(item.target_original_price || item.original_price || 0) || null;
  const category = item._collection;
  if (!matchesFilter(category, item, sale)) return null;
  const discount =
    Number(String(item.discount || "").replace("%", "")) ||
    (sale && original && original > sale ? Math.round((1 - sale / original) * 100) : 0);
  const evaluate = parseFloat(String(item.evaluate_rate || "").replace("%", ""));
  const rating = Number.isFinite(evaluate) ? Math.min(5, Math.round((evaluate / 20) * 10) / 10) : 0;
  const orders = Number(item.lastest_volume || 0) || 0;
  const rawSmallImages = item.product_small_image_urls?.string ?? item.product_small_image_urls;
  const smallImages = Array.isArray(rawSmallImages)
    ? rawSmallImages
    : rawSmallImages
      ? [rawSmallImages]
      : [];
  const images = [item.product_main_image_url, ...smallImages].filter(Boolean);
  const slugBase = slugify(title) || `product-${id}`;
  const slug = `${slugBase}-${id.slice(-6)}`;
  return {
    id,
    slug,
    title,
    shortTitle: cleanShortTitle(title),
    summary: `A ${category.name} pick from AliExpress, checked for price and seller history.`,
    category: category.name,
    categorySlug: category.slug,
    image: images[0] || "",
    images,
    price: sale,
    listPrice: original,
    discount,
    rating,
    reviewCount: orders,
    recentOrders: orders,
    sellerRating: evaluate || null,
    affiliateUrl: /^https?:\/\//i.test(item.promotion_link || "")
      ? item.promotion_link
      : item.product_detail_url || "",
    aliExpressUrl: item.product_detail_url || "",
    checkedLabel: "just now",
    badge: null,
    droppedLabel: null,
    checkedAt: new Date().toISOString(),
    lowestPrice: null,
    lowestPrice30: null,
    averagePrice30: null,
    historyPoints: 0,
    historyDays: 0,
    lastDropAt: null,
    lastDropPct: null,
    previousPrice: null,
  };
};

const sqlValue = (value) => {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
};

const d1Query = async (sql) => {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/d1/database/${CF_D1}/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CF_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql }),
    },
  );
  const json = await response.json();
  if (!json.success) {
    throw new Error(`D1 error: ${JSON.stringify(json.errors || json)}`);
  }
  return json.result;
};

const d1Rows = async (sql) => {
  const result = await d1Query(sql);
  return result?.[0]?.results ?? [];
};

const readPreviousPrices = async () => {
  const rows = await d1Rows(
    "SELECT id, price, last_checked_at, last_drop_at, last_drop_pct, last_drop_from_price FROM products WHERE status = 'active'",
  );
  return new Map(rows.map((row) => [String(row.id), row]));
};

const readHistoryAggregates = async () => {
  const rows = await d1Rows(`
    SELECT product_id,
      MIN(price) AS lowest_price,
      MIN(CASE WHEN datetime(recorded_at) >= datetime('now','-30 days') THEN price END) AS lowest_price_30,
      AVG(CASE WHEN datetime(recorded_at) >= datetime('now','-30 days') THEN price END) AS average_price_30,
      AVG(price) AS average_price,
      COUNT(DISTINCT recorded_at) AS history_points,
      MIN(recorded_at) AS first_seen
    FROM price_history
    GROUP BY product_id
  `);
  return new Map(rows.map((row) => [String(row.product_id), row]));
};

const upsertProducts = async (items) => {
  const batchSize = 20;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const columns = [
      "id",
      "slug",
      "title",
      "short_title",
      "summary",
      "category_slug",
      "main_image_url",
      "images_json",
      "price",
      "original_price",
      "currency",
      "discount",
      "rating",
      "rating_count",
      "recent_orders",
      "seller_rating",
      "badge",
      "dropped_label",
      "lowest_price",
      "lowest_price_30",
      "average_price_30",
      "last_drop_at",
      "last_drop_pct",
      "last_drop_from_price",
      "history_points",
      "history_days",
      "affiliate_url",
      "ali_express_url",
      "last_checked_at",
      "synced_at",
      "status",
    ];
    const rows = batch.map((item) => {
      const values = [
        item.id,
        item.slug,
        item.title,
        item.shortTitle,
        item.summary,
        item.categorySlug,
        item.image,
        JSON.stringify(item.images),
        item.price,
        item.listPrice,
        "USD",
        item.discount,
        item.rating,
        item.reviewCount,
        item.recentOrders,
        item.sellerRating,
        item.badge,
        item.droppedLabel,
        item.lowestPrice,
        item.lowestPrice30,
        item.averagePrice30,
        item.lastDropAt,
        item.lastDropPct,
        item.previousPrice,
        item.historyPoints,
        item.historyDays,
        item.affiliateUrl,
        item.aliExpressUrl,
        item.checkedAt,
        item.checkedAt,
        "active",
      ];
      return `(${values.map(sqlValue).join(",")})`;
    });
    const sql = `INSERT INTO products (${columns.join(",")}) VALUES ${rows.join(",")}
      ON CONFLICT(id) DO UPDATE SET
        slug = excluded.slug, title = excluded.title, short_title = excluded.short_title,
        summary = excluded.summary, category_slug = excluded.category_slug,
        main_image_url = excluded.main_image_url, images_json = excluded.images_json,
        price = excluded.price, original_price = excluded.original_price, currency = excluded.currency,
        discount = excluded.discount, rating = excluded.rating, rating_count = excluded.rating_count,
        recent_orders = excluded.recent_orders, seller_rating = excluded.seller_rating,
        badge = excluded.badge, dropped_label = excluded.dropped_label,
        lowest_price = excluded.lowest_price, lowest_price_30 = excluded.lowest_price_30,
        average_price_30 = excluded.average_price_30, last_drop_at = excluded.last_drop_at,
        last_drop_pct = excluded.last_drop_pct, last_drop_from_price = excluded.last_drop_from_price,
        history_points = excluded.history_points, history_days = excluded.history_days,
        affiliate_url = excluded.affiliate_url, ali_express_url = excluded.ali_express_url,
        last_checked_at = excluded.last_checked_at, synced_at = excluded.synced_at,
        status = excluded.status,
        last_price_change_at = CASE
          WHEN products.price IS NOT NULL AND excluded.price IS NOT NULL AND products.price != excluded.price
          THEN excluded.synced_at
          ELSE products.last_price_change_at
        END`;
    await d1Query(sql);

    const historyRows = batch.map((item) => {
      const values = [item.id, item.price, item.listPrice, item.discount, item.checkedAt];
      return `(${values.map(sqlValue).join(",")})`;
    });
    await d1Query(
      `INSERT INTO price_history (product_id, price, original_price, discount, recorded_at) VALUES ${historyRows.join(",")}`,
    ).catch((error) => console.warn("price_history insert failed:", String(error.message || error)));
    console.log(`Upserted ${Math.min(i + batchSize, items.length)} / ${items.length}`);
  }
};

const readLastFullSync = async () => {
  try {
    const rows = await d1Rows("SELECT value FROM settings WHERE key = 'last_full_sync'");
    return rows[0]?.value ? String(rows[0].value) : null;
  } catch {
    return null;
  }
};

const retireStaleProducts = async (previousPrices, seenIds, now) => {
  const staleIds = selectStaleProductIds(previousPrices, seenIds, now, STALE_PRODUCT_DAYS);
  const batchSize = 100;
  for (let i = 0; i < staleIds.length; i += batchSize) {
    const ids = staleIds.slice(i, i + batchSize).map(sqlValue).join(",");
    await d1Query(
      `UPDATE products SET status = 'inactive', synced_at = ${sqlValue(now)} WHERE status = 'active' AND id IN (${ids})`,
    );
  }
  if (staleIds.length > 0) {
    console.log(`Retired ${staleIds.length} products unseen for more than ${STALE_PRODUCT_DAYS} days.`);
  }
  return staleIds.length;
};

const retireExcludedProducts = async (previousPrices, discoveredIds, publishedIds, now) => {
  const excludedIds = selectDiscoveredButExcludedIds(previousPrices, discoveredIds, publishedIds);
  const batchSize = 100;
  for (let i = 0; i < excludedIds.length; i += batchSize) {
    const ids = excludedIds.slice(i, i + batchSize).map(sqlValue).join(",");
    await d1Query(
      `UPDATE products SET status = 'inactive', synced_at = ${sqlValue(now)} WHERE status = 'active' AND id IN (${ids})`,
    );
  }
  if (excludedIds.length > 0) {
    console.log(`Deactivated ${excludedIds.length} discovered products removed by caps or validation.`);
  }
  return excludedIds.length;
};

const main = async () => {
  if (AUDIT) {
    await auditQueries(ONLY_COLLECTION);
    console.log("\nAudit complete; nothing was written.");
    return;
  }
  if (PROBE) {
    const collection = collections.find((item) => item.slug === ONLY_COLLECTION);
    await probeKeywords(
      collection,
      PROBE.split("|")
        .map((keyword) => keyword.trim())
        .filter(Boolean),
    );
    console.log("\nProbe complete; nothing was written.");
    return;
  }
  if (FROM_CATALOG) {
    const catalog = JSON.parse(await readFile(CATALOG_OUT, "utf8"));
    if (!Array.isArray(catalog) || catalog.length === 0) {
      throw new Error(`No products found in ${CATALOG_OUT}.`);
    }
    console.log(`Importing ${catalog.length} products from ${CATALOG_OUT} into D1...`);
    await d1Query("UPDATE products SET status = 'inactive'").catch(() => undefined);
    await upsertProducts(catalog);
    await d1Query(
      "UPDATE categories SET product_count = (SELECT COUNT(*) FROM products WHERE status = 'active' AND products.category_slug = categories.slug)",
    ).catch(() => undefined);
    const finishedAt = new Date().toISOString();
    await d1Query(
      `UPDATE settings SET value = ${sqlValue(finishedAt)} WHERE key = 'last_price_check'`,
    ).catch(() => undefined);
    await d1Query(
      `INSERT INTO sync_log (started_at, finished_at, products_seen, products_upserted) VALUES (${sqlValue(
        finishedAt,
      )}, ${sqlValue(finishedAt)}, ${catalog.length}, ${catalog.length})`,
    ).catch(() => undefined);
    console.log("Catalog import complete.");
    return;
  }

  if (CURATED_ONLY) {
    const curatedEntries = await loadCuratedProducts();
    const curatedItems = await fetchCuratedProducts(curatedEntries);
    const mappedCurated = curatedItems.map(toProduct).filter((item) => item && item.title && item.image);
    const mappedIds = new Set(mappedCurated.map((item) => String(item.id)));
    const missing = curatedEntries.filter((entry) => !mappedIds.has(String(entry.id)));
    console.log(
      `Curated-only probe: ${mappedCurated.length}/${curatedEntries.length} curated products mapped; ${missing.length} missing or filtered.`,
    );
    if (missing.length > 0) {
      console.log("Missing curated ids:", missing.slice(0, 20).map((entry) => `${entry.id}:${entry.category}`).join(", "));
    }
    return;
  }
  console.log("Querying AliExpress Affiliate API…");
  const raw = await queryProducts();
  const curatedEntries = await loadCuratedProducts().catch((error) => {
    console.warn("Curated allowlist could not be loaded:", String(error.message || error));
    return [];
  });
  const curatedIds = new Set(curatedEntries.map((entry) => String(entry.id)));
  const curatedItems = curatedEntries.length ? await fetchCuratedProducts(curatedEntries) : [];
  for (const item of curatedItems) {
    const id = String(item.product_id);
    if (!id) continue;
    const existingIndex = raw.findIndex((entry) => String(entry.product_id) === id);
    if (existingIndex >= 0) raw[existingIndex] = item;
    else raw.push(item);
  }
  const mapped = raw.map(toProduct).filter((item) => item && item.title && item.image);
  const curatedMappedById = new Map();
  for (const item of mapped) {
    const id = String(item.id);
    if (curatedIds.has(id) && !curatedMappedById.has(id)) curatedMappedById.set(id, item);
  }
  const curatedMapped = [...curatedMappedById.values()];
  const discoveredCatalog = dedupeCatalog(mapped);
  // A curated product that is currently live proves discovery even if caps or
  // dedupe remove it from the public catalog; it is restored below.
  const discoveredIds = new Set(discoveredCatalog.map((item) => String(item.id)));
  for (const item of curatedMapped) discoveredIds.add(String(item.id));
  console.log(`Curated allowlist: ${curatedIds.size} ids, ${curatedMapped.length} live and mapped.`);
  let catalog = discoveredCatalog;
  if (MERGE) {
    try {
      const existing = JSON.parse(await readFile(CATALOG_OUT, "utf8"));
      if (Array.isArray(existing) && existing.length > 0) {
        const byId = new Map(existing.map((item) => [item.id, item]));
        for (const item of catalog) byId.set(item.id, item);
        catalog = dedupeCatalog([...byId.values()]);
        console.log(`Merged ${catalog.length} products with the existing catalog.`);
      }
    } catch {
      // No existing catalog to merge.
    }
  }
  catalog = applyCategoryCaps(catalog);
  catalog = catalog.filter(isCatalogItemValid);
  const publishedBeforeCurated = new Set(catalog.map((item) => String(item.id)));
  const missingCurated = curatedMapped.filter((item) => !publishedBeforeCurated.has(String(item.id)));
  if (missingCurated.length > 0) {
    catalog = [...catalog, ...missingCurated];
    console.log(`Restored ${missingCurated.length} curated products dropped by caps, dedupe or filters.`);
  }
  const publishedIds = new Set(catalog.map((item) => String(item.id)));

  const now = new Date().toISOString();
  let previousPrices = new Map();
  let historyAggregates = new Map();
  if (CF_ACCOUNT && CF_D1 && CF_TOKEN) {
    [previousPrices, historyAggregates] = await Promise.all([
      readPreviousPrices(),
      readHistoryAggregates(),
    ]);
  }
  catalog = catalog.map((item) => {
    // A merge-retained row was not verified in this run. Keep its original
    // timestamps and signals instead of fabricating a fresh check/history point.
    if (MERGE && !discoveredIds.has(String(item.id))) return item;
    return {
      ...item,
      ...computePriceSignals({
        price: item.price,
        previous: previousPrices.get(item.id),
        aggregate: historyAggregates.get(item.id),
        now,
      }),
    };
  });
  console.log(
    `Price signals: ${previousPrices.size} previous prices, ${historyAggregates.size} history aggregates.`,
  );

  await writeFile(CATALOG_OUT, JSON.stringify(catalog, null, 2), "utf8");
  console.log(`Wrote ${catalog.length} products to ${CATALOG_OUT}`);

  // D1's free tier caps daily row writes. One full write per UTC day refreshes
  // every timestamp and keeps one history point per product; the other runs only
  // persist products whose price actually changed.
  const lastFullSync = await readLastFullSync();
  const isFullRun = !MERGE || shouldFullSync(lastFullSync, now);
  const toWrite = selectProductsToWrite(catalog, previousPrices, isFullRun, discoveredIds);
  console.log(
    isFullRun
      ? `Full refresh: writing all ${toWrite.length} freshly discovered products.`
      : `Incremental refresh: ${toWrite.length} of ${discoveredCatalog.length} discovered products changed price.`,
  );

  if (DRY) {
    console.log("Dry run complete; nothing was written to D1.");
    return;
  }
  if (catalog.length === 0) {
    throw new Error(
      "AliExpress returned zero products. Check the app permissions, tracking ID and API response before deploying an empty catalog.",
    );
  }
  if (!MERGE) {
    await d1Query("UPDATE products SET status = 'inactive'").catch(() => undefined);
  }
  if (toWrite.length > 0) await upsertProducts(toWrite);
  const excludedCount = await retireExcludedProducts(previousPrices, discoveredIds, publishedIds, now);
  const retiredCount = await retireStaleProducts(previousPrices, discoveredIds, now);
  if (isFullRun) {
    await d1Query(
      `INSERT INTO settings (key, value) VALUES ('last_full_sync', ${sqlValue(now)})
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    ).catch((error) =>
      console.warn("last_full_sync update failed:", String(error.message || error)),
    );
  }
  await d1Query(
    "UPDATE categories SET product_count = (SELECT COUNT(*) FROM products WHERE status = 'active' AND products.category_slug = categories.slug)",
  ).catch(() => undefined);
  const finishedAt = new Date().toISOString();
  await d1Query(
    `UPDATE settings SET value = ${sqlValue(finishedAt)} WHERE key = 'last_price_check'`,
  ).catch(() => undefined);
  await d1Query(
    `INSERT INTO sync_log (started_at, finished_at, products_seen, products_upserted) VALUES (${sqlValue(
      finishedAt,
    )}, ${sqlValue(finishedAt)}, ${catalog.length}, ${toWrite.length})`,
  ).catch(() => undefined);
  // Optimization: skip rebuild/deploy when nothing changed on an incremental run.
  // Retirements must still publish because they remove stale public products.
  const skipDeploy = !isFullRun && toWrite.length === 0 && excludedCount === 0 && retiredCount === 0;
  await writeFile(".sync-no-deploy", skipDeploy ? "1" : "0", "utf8");
  console.log(skipDeploy ? "No price changes; build/deploy can be skipped." : "Sync complete.");
  if (skipDeploy) console.log("SYNC_NO_DEPLOY=1");
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

