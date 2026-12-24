import { curatedProducts, type Product } from "../data/site";
import { selectGiftProducts } from "./gift-selection";

export const GIFT_CAMPAIGN = "holiday-2026";

export type GiftCollection = {
  id: string;
  title: string;
  description: string;
  placement: string;
  items: Product[];
};

export type GiftFaq = { q: string; a: string };
export type GiftLink = { label: string; href: string };

type GiftBand = Omit<GiftCollection, "items"> & {
  minPrice: number;
  maxPrice: number;
  pageTitle: string;
  pageDescription: string;
  intro: string;
  buyingNote: string;
  priorities: string[];
  faqs: GiftFaq[];
  relatedLinks: GiftLink[];
};

export const GIFT_HUB = {
  priorities: [
    "Set the budget first, then compare within it; the band pages use different eligibility ranges ($20–50, $50.01–100 and $100.01–250).",
    "Check the exact model, plug and bundle on the listing. A gift with the wrong plug is not a saving.",
    "Delivery estimates matter for a dated gift. We cannot guarantee arrival by a holiday.",
  ],
  faqs: [
    {
      q: "How are gift picks chosen?",
      a: "The same rules as the rest of the catalogue: a product rating of at least 4.6 out of 5, enough recent orders, a curated category and either a verified tracked-price drop or an eligible Lowest/Good price badge. We do not pad the list with weak products.",
    },
    {
      q: "Are these verified holiday discounts?",
      a: "Only the tracked-price savings are verified. We compare the current price with our own recorded prices; a seller's list-price percentage is not treated as proof.",
    },
    {
      q: "Do the picks change?",
      a: "Yes. Gift selections are rebuilt from the same catalogue and price history as the rest of the site, so a product can leave the list when its price or history changes.",
    },
  ],
  relatedLinks: [
    { label: "Verified price drops", href: "/price-drops" },
    { label: "Seller special offers", href: "/special-offers" },
    { label: "All categories", href: "/categories" },
    { label: "All buying guides", href: "/articles" },
  ],
};

export const GIFT_BANDS: Record<string, GiftBand> = {
  "under-50": {
    id: "under-50",
    title: "Useful gifts under $50",
    description: "Small, useful picks where a real deal signal matters more than the size of the discount.",
    placement: "gift_under_50",
    minPrice: 20,
    maxPrice: 50,
    pageTitle: "Gifts Under $50",
    pageDescription: "Useful AliExpress gifts under $50 with verified price drops and strong marketplace evaluation.",
    intro: "Affordable gifts without the usual cheap filler. Every pick has a strong order history and either a verified drop or an eligible price badge.",
    buyingNote: "Small gifts are easy to get wrong. Check the exact model, plug, bundle and delivery estimate rather than choosing only by the discount.",
    priorities: [
      "Check the exact model and bundle: a cheap gift missing its plug or a key part is not a gift.",
      "Prefer a strong order history over a big list-price percentage; the percentage is a seller claim.",
      "At this price, delivery time can matter more than a few dollars of saving.",
    ],
    faqs: [
      {
        q: "What makes a good gift under $50?",
        a: "A useful small item with a clear model number and enough order history to judge. Avoid mystery bundles and listings that hide what is included.",
      },
      {
        q: "Are these picks verified price drops?",
        a: "Only some. A card carries a tracked drop or an eligible Lowest/Good price badge when our history supports it; otherwise the gift is included on its other signals.",
      },
    ],
    relatedLinks: [
      { label: "Best desk gadgets under $50", href: "/articles/best-desk-gadgets-under-50" },
      { label: "Best massage guns under $50", href: "/articles/best-massage-guns-under-50" },
      { label: "Phone & charging category", href: "/categories/phone-accessories" },
      { label: "Kitchen gadgets category", href: "/categories/kitchen-gadgets" },
    ],
  },
  "under-100": {
    id: "under-100",
    title: "Easy upgrades under $100",
    description: "The middle band: enough budget for a meaningful upgrade without a big commitment.",
    placement: "gift_under_100",
    minPrice: 50.01,
    maxPrice: 100,
    pageTitle: "Gifts Under $100",
    pageDescription: "Gift-worthy tech and home upgrades under $100, selected using tracked prices and product signals.",
    intro: "This is the sweet spot for a useful gift: enough budget for a meaningful upgrade, with tracked savings and demand to guide the shortlist.",
    buyingNote: "Compare the bundle carefully. A slightly cheaper listing can exclude the accessory, plug or size that makes the gift useful.",
    priorities: [
      "Compare included accessories and plug type; bundles differ between listings of the same product.",
      "A verified drop of a few dollars matters less than whether the recipient will use the item.",
      "Check the seller's returns terms if the gift may need exchanging.",
    ],
    faqs: [
      {
        q: "Is under $100 enough for a meaningful tech gift?",
        a: "Yes for many accessories and small appliances. The exact model and included parts matter more than the category, so open the listing before deciding.",
      },
      {
        q: "How do I avoid a bundle that only looks cheaper?",
        a: "Compare what is in the box, not just the price. A missing filter, cable, tray or charger can cost more than the difference.",
      },
    ],
    relatedLinks: [
      { label: "Best coffee makers under $100", href: "/articles/coffee-makers-under-100" },
      { label: "Best dash cams under $100", href: "/articles/best-dash-cams-under-100" },
      { label: "Coffee makers category", href: "/categories/coffee-makers" },
      { label: "Car & auto gadgets category", href: "/categories/car-tech" },
    ],
  },
  "under-250": {
    id: "under-250",
    title: "Bigger gifts under $250",
    description: "Higher-ticket gifts where a verified drop matters in dollars, not just percentage.",
    placement: "gift_under_250",
    minPrice: 100.01,
    maxPrice: 250,
    pageTitle: "Gifts Under $250",
    pageDescription: "Bigger gifts under $250 with verified savings, strong marketplace evaluation and recent order history.",
    intro: "Higher-ticket gifts where a real price drop matters in dollars, not just percentages. A bigger budget buys more capability, but also more ways to get the model wrong.",
    buyingNote: "For a bigger gift, verify the exact model, warranty/returns terms and delivery estimate. A large seller-list discount is not evidence on its own.",
    priorities: [
      "Verify the exact model and generation before ordering; similar names can hide different specs.",
      "Check warranty and returns terms, not just the discount.",
      "A large list-price discount is not proof of a good price; compare it with our tracked history.",
    ],
    faqs: [
      {
        q: "What should I check on a bigger gift?",
        a: "The exact model, plug/voltage, what is in the box, warranty and returns terms, and the delivery estimate. Those matter more than a banner percentage.",
      },
      {
        q: "Why is the list-price discount so large?",
        a: "The list price is set by the seller. We show it separately from our tracked history because it is a claim, not a price the product necessarily sold at.",
      },
    ],
    relatedLinks: [
      { label: "Best power stations under $300", href: "/articles/best-portable-power-stations-under-300" },
      { label: "Best vacuums under $300", href: "/articles/best-vacuums-under-300" },
      { label: "Best mini projectors under $150", href: "/articles/best-mini-projectors-under-150" },
      { label: "Outdoor & patio category", href: "/categories/outdoor-patio" },
      { label: "Projectors category", href: "/categories/projectors" },
    ],
  },
};

export const getGiftBandPage = (slug: string) => {
  const band = GIFT_BANDS[slug];
  if (!band) return null;
  return {
    ...band,
    items: selectGiftProducts(curatedProducts, {
      minPrice: band.minPrice,
      maxPrice: band.maxPrice,
      limit: 12,
      maxPerCategory: 3,
    }),
  };
};

export const getGiftHubCollections = (): GiftCollection[] => {
  const usedIds = new Set<string>();
  return Object.values(GIFT_BANDS).map((band) => {
    const items = selectGiftProducts(curatedProducts, {
      minPrice: band.minPrice,
      maxPrice: band.maxPrice,
      limit: 8,
      maxPerCategory: 2,
      excludeIds: usedIds,
    });
    for (const item of items) usedIds.add(item.id);
    return {
      id: band.id,
      title: band.title,
      description: band.description,
      placement: band.placement,
      items,
    };
  });
};
