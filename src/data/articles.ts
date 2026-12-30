import { products, curatedProducts, type Guide, type Product } from "./site";

export type ArticleSection = {
  id: string;
  title: string;
  paragraphs: string[];
  productIds?: string[];
};

const featuredPicks: Record<string, string[]> = {
  "best-dash-cams-under-100": [
    "3256806026621433",
    "3256806910727749",
    "3256806026503408",
  ],
  "best-pet-cameras": ["3256807290351894", "3256806062054518", "3256812236305069"],
  "best-vacuums-under-300": ["3256811914945094", "3256810304505714", "3256812354695692"],
  "best-air-fryers-small-kitchens": [
    "3256805929057048",
    "3256811561487878",
    "3256808137977519",
  ],
  "coffee-makers-under-100": ["3256809026243081", "3256807131189574", "3256806942905980"],
  "smart-bulbs-that-work-everywhere": [
    "3256808139573710",
    "3256811824978250",
    "3256812509963560",
  ],
  "budget-security-cameras-renters": [
    "3256810520752305",
    "3256805893651817",
    "3256809445720020",
  ],
  "best-soundbars-small-living-rooms": [
    "3256811872389256",
    "3256808917990654",
    "3256812039047359",
  ],
  "best-portable-power-stations-under-300": ["3256812235097914", "3256811512041383"],
  "best-massage-guns-under-50": ["3256807157643251", "3256807988861518", "3256808311204287"],
  "mechanical-keyboards-under-80": ["3256812990171960", "3256809729895014", "3256806824200421"],
  "best-mini-projectors-under-150": [
    "3256811494221175",
    "3256812727886397",
    "3256811512009648",
  ],
  "best-e-readers-under-150": [
    "3256813089527379",
    "3256812949162105",
    "3256812467078560",
  ],
  "best-coffee-grinders-under-50": [
    "3256806462407735",
    "3256811506325470",
    "3256811827123547",
  ],
  "usb-c-chargers-power-banks": [
    "3256812800337808",
    "3256809167868265",
    "3256810338444975",
  ],
  "best-desk-gadgets-under-50": [
    "3256809902947291",
    "3256807276568007",
    "3256806809025457",
  ],
  "best-blenders-smoothies-under-60": [
    "3256806943336252",
    "3256812354645812",
    "3256811846721649",
  ],
  "electric-shavers-sensitive-skin": [
    "3256806491627096",
    "3256805466915595",
    "3256810270105041",
  ],
  "best-small-soundbars": [
    "3256808917990654",
    "3256812039047359",
    "3256811872389256",
  ],
  "best-4k-8mp-poe-ip-cameras": [
    "3256802624432191",
    "3256808696695926",
    "3256812541681458",
  ],
  "best-wireless-carplay-adapters": [
    "3256812188143840",
    "3256811371161275",
    "3256813224496623",
  ],
};

const categoryByTag: Record<string, string> = {
  Vacuums: "vacuums-floor-care",
  "Air Fryers": "air-fryers",
  Kitchen: "kitchen-appliances",
  Coffee: "coffee-makers",
  "Smart Home": "smart-home",
  Security: "security-cameras",
  "Home Security": "security-cameras",
  "TV & Audio": "tv-audio",
  Outdoor: "outdoor-patio",
  "Personal Care": "personal-care",
  "Home Office": "home-office",
  Projectors: "projectors",
  "Pet Tech": "pet-tech",
  "Car Tech": "car-tech",
  Reading: "e-readers",
  "Air & Climate": "air-climate",
  Tech: "phone-accessories",
  "How-To": "home-office",
};

const orderCount = (product: Product) => product.recentOrders ?? product.reviewCount ?? 0;

export const categorySlugForTag = (tag: string) => categoryByTag[tag];

export const productById = (id: string): Product =>
  products.find((product) => product.id === id) ?? products[0];

export const picksForGuide = (guide: Guide): Product[] => {
  const explicit = featuredPicks[guide.slug];
  if (explicit) {
    const found = explicit
      .map((id) => products.find((product) => product.id === id))
      .filter((product): product is Product => Boolean(product));
    if (found.length >= 2) return found;
  }

  const categorySlug = categoryByTag[guide.tag] ?? "home-office";
  return curatedProducts
    .filter((product) => product.categorySlug === categorySlug && product.price != null)
    .sort((a, b) => orderCount(b) - orderCount(a) || b.rating - a.rating)
    .slice(0, 3);
};

export const sectionsForGuide = (guide: Guide): ArticleSection[] => {
  const picks = picksForGuide(guide);
  const first = picks[0];
  const second = picks[1];
  const third = picks[2] ?? first;

  return [
    {
      id: "what-matters",
      title: "What actually matters",
      paragraphs: [
        guide.excerpt,
        `The useful starting point is not the biggest number on the listing. It is whether the product fits the way you will use it: the space it takes up, the parts or accessories you need in the box, and how easy it is to live with day to day. A ${guide.tag.toLowerCase()} product that is slightly slower but simpler to live with often wins over a cheaper one that adds friction every day.`,
      ],
    },
    {
      id: "short-list",
      title: "The short list",
      paragraphs: [
        `These are the current picks we would compare first. Prices move on AliExpress, so treat the figure as the price at the last check and confirm it on the listing before you buy.`,
      ],
      productIds: [first.id, second.id, third.id],
    },
    {
      id: "what-to-skip",
      title: "What to skip",
      paragraphs: [
        `Skip listings that hide the positive evaluation rate, use a generic product photo with no model number, or promise a specification that does not appear anywhere in the description. A very low price on a product with almost no order history is not a deal until the seller can show that they have shipped it before.`,
        `Also check the plug type, voltage and included accessories. A cheaper bundle that is missing the filter, tray or cable you need is rarely the better buy once you add the missing part.`,
      ],
    },
    {
      id: "price-check",
      title: "How we checked prices",
      paragraphs: [
        `We compare the current selling price with the list price shown on the listing and with the last price we recorded. A discount is only interesting if it is a real move from a price the product has actually sold at. The "Lowest we've seen" and "Good price" labels on the cards are based on that history, not on the size of the banner.`,
        `Every card shows when it was checked. AliExpress changes prices, coupons and shipping costs often, so the final amount is always the one shown on the retailer's checkout page.`,
      ],
    },
    {
      id: "faq",
      title: "FAQ",
      paragraphs: [
        `Do you sell these products? No. We link to AliExpress and the seller handles payment, delivery and returns.`,
        `Are the ratings real? We show AliExpress's positive evaluation rate and recent order count as marketplace signals, separate from our own editorial judgement. We do not invent customer reviews or star scores.`,
        `What if the price changes? We re-check prices with every sync, and each product page shows the last check time plus our tracked history. There is no price-alert feature right now, so compare the current listing with the tracked average and lowest price before buying.`,
      ],
    },
  ];
};
