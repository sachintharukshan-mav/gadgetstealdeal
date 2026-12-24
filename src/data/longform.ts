import studyBody from "./longform/aliexpress-discounts-vs-verified-drops.md?raw";
import roundupBody from "./longform/verified-price-drops-17-december-2026.md?raw";

// Campaign tag applied to outbound affiliate links from articles.
export const ARTICLE_CAMPAIGN = "holiday-2026";

export type LongformPick = {
  heading: string;
  id: string;
  slug: string;
  /** Override the product page link; null hides it for listings removed from the catalogue. */
  detailsHref?: string | null;
  name: string;
  image: string;
  alt: string;
  price: number;
  previousPrice: number;
  saving: number;
  dropPct: number;
  badge: "lowest" | "good";
  sellerRating: number;
  orders: number;
  dropAt: string;
  checkedAt: string;
  placement: string;
  campaign: string;
};

export type LongformArticle = {
  body: string;
  picks: LongformPick[];
};

// Pick values are frozen at the article's 17 December 2026 snapshot so the
// cards and copy stay aligned after later catalogue syncs change live prices.
export const longformArticles: Record<string, LongformArticle> = {
  "aliexpress-discounts-vs-verified-drops": {
    body: studyBody,
    picks: [],
  },
  "verified-price-drops-17-december-2026": {
    body: roundupBody,
    picks: [
      {
        "heading": "OUKITEL P800 Portable Power Station — $239.09",
        "id": "3256812235097914",
        "slug": "oukitel-p800-portable-power-station-512wh-lifepo4-800w-pure-sine-wave-ac-output-097914",
        "name": "OUKITEL P800 Portable Power Station",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/Sb6da2d2b3ae6407c945dccde7c6e613cl.jpg",
        "alt": "OUKITEL P800 Portable Power Station product image",
        "price": 239.09,
        "previousPrice": 282.89,
        "saving": 43.8,
        "dropPct": 15.5,
        "badge": "lowest",
        "sellerRating": 98,
        "orders": 4367,
        "dropAt": "2026-12-16T18:10:58.413Z",
        "checkedAt": "2026-12-17T06:02:24.977Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "QOOVI 50,000mAh Power Bank (100W PD) — $68.28",
        "id": "3256809049734964",
        "slug": "qoovi-50000mah-power-bank-pd-100w-fast-charging-portable-large-battery-capacity-734964",
        "name": "QOOVI 50,000mAh Power Bank (100W PD)",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/S4e7710c6cb9041779af5d0124ceb210cd.jpg",
        "alt": "QOOVI 50,000mAh Power Bank (100W PD) product image",
        "price": 68.28,
        "previousPrice": 75.87,
        "saving": 7.59,
        "dropPct": 10,
        "badge": "lowest",
        "sellerRating": 95.6,
        "orders": 958,
        "dropAt": "2026-12-14T15:54:50.813Z",
        "checkedAt": "2026-12-17T06:02:24.977Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "AIYIMA S400 Active Bookshelf Speakers — $167.83",
        "id": "3256806391847089",
        "slug": "aiyima-upgrade-s400-audio-bookshelf-active-speakers-studio-monitor-3-inch-blueto-847089",
        "name": "AIYIMA S400 Active Bookshelf Speakers",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/S0bc087d7daba4cf693dfb9c9a59e8ffdJ.jpg",
        "alt": "AIYIMA S400 Active Bookshelf Speakers product image",
        "price": 167.83,
        "previousPrice": 254.29,
        "saving": 86.46,
        "dropPct": 34,
        "badge": "good",
        "sellerRating": 96.7,
        "orders": 208,
        "dropAt": "2026-12-15T12:55:01.603Z",
        "checkedAt": "2026-12-17T06:02:24.977Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "WIMIUS G1 4K Google TV Projector — $213.63",
        "id": "3256813561968826",
        "slug": "wimius-g1-4k-google-tv-projectors-auto-foucs-wifi-high-quality-full-hd-1080p-hom-968826",
        "name": "WIMIUS G1 4K Google TV Projector",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/S28fdd6ea05164c85b74c64ecd03f8a63h.jpg",
        "alt": "WIMIUS G1 4K Google TV Projector product image",
        "price": 213.63,
        "previousPrice": 276.36,
        "saving": 62.73,
        "dropPct": 22.7,
        "badge": "lowest",
        "sellerRating": 98,
        "orders": 252,
        "dropAt": "2026-12-11T09:04:03.688Z",
        "checkedAt": "2026-12-17T06:02:24.977Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "Global Version 70mai M310 Plus 4K Dash Cam — $54.99",
        "id": "3256807336626362",
        "slug": "global-version-70mai-dash-cam-m310-plus-4k-true-4k-2160p-wdr-voice-control-suppo-626362",
        "name": "Global Version 70mai M310 Plus 4K Dash Cam",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/Sd24ba7eba8ce447faa1c5b1a8e55ef314.jpg",
        "alt": "Global Version 70mai M310 Plus 4K Dash Cam product image",
        "price": 54.99,
        "previousPrice": 98.36,
        "saving": 43.37,
        "dropPct": 44.1,
        "badge": "lowest",
        "sellerRating": 95.8,
        "orders": 385,
        "dropAt": "2026-12-12T19:57:07.877Z",
        "checkedAt": "2026-12-17T06:02:24.977Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "Lexar Silver Plus MicroSD Card — $42.69",
        "id": "3256812914630391",
        "slug": "lexar-silver-plus-micro-sd-card-sdxc-a2-v30-u3-c10-4k-read-205mbs-tf-memory-card-630391",
        "name": "Lexar Silver Plus MicroSD Card",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/S7eca9f5cb2484cfc883d1763b633c0a1e.jpg",
        "alt": "Lexar Silver Plus MicroSD Card product image",
        "price": 42.69,
        "previousPrice": 57.99,
        "saving": 15.3,
        "dropPct": 26.4,
        "badge": "lowest",
        "sellerRating": 98,
        "orders": 866,
        "dropAt": "2026-12-10T13:07:49.904Z",
        "checkedAt": "2026-12-17T06:02:24.977Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "Anbernic RG DS Plus Retro Handheld — $127.79",
        "id": "3256813237478089",
        "slug": "anbernic-rg-ds-plus-retro-handheld-game-console-dual-screen-43-inch-ips-rk3568-l-478089",
        "name": "Anbernic RG DS Plus Retro Handheld",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/Sc33fe16a23244d31b64fdd9dd1adf569Z.jpg",
        "alt": "Anbernic RG DS Plus Retro Handheld product image",
        "price": 127.79,
        "previousPrice": 159.54,
        "saving": 31.75,
        "dropPct": 19.9,
        "badge": "good",
        "sellerRating": 98,
        "orders": 3431,
        "dropAt": "2026-12-12T19:57:07.877Z",
        "checkedAt": "2026-12-16T06:47:29.192Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "Wancle Electric Burr Coffee Grinder — $24.29",
        "id": "3256806462407735",
        "slug": "wancle-electric-burr-coffee-grinder-adjustable-burr-mill-conical-coffee-bean-gri-407735",
        "name": "Wancle Electric Burr Coffee Grinder",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/S796214860b904526824d18b105ceeed88.jpg",
        "alt": "Wancle Electric Burr Coffee Grinder product image",
        "price": 24.29,
        "previousPrice": 37.89,
        "saving": 13.6,
        "dropPct": 35.9,
        "badge": "good",
        "sellerRating": 95.1,
        "orders": 2238,
        "dropAt": "2026-12-12T19:57:07.877Z",
        "checkedAt": "2026-12-17T06:02:24.977Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "Double Sided Pet Grooming Glove — $12.02",
        "id": "3256811990845696",
        "slug": "double-sided-pet-grooming-glove-bathing-massage-brush-for-dog-cat-hair-removal-m-845696",
        "name": "Double Sided Pet Grooming Glove",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/S7ac1d51bfb8d418d8f1163ea05db6872D.jpg",
        "alt": "Double Sided Pet Grooming Glove product image",
        "price": 12.02,
        "previousPrice": 24.19,
        "saving": 12.17,
        "dropPct": 50.3,
        "badge": "lowest",
        "sellerRating": 98,
        "orders": 6329,
        "dropAt": "2026-12-11T09:04:03.688Z",
        "checkedAt": "2026-12-17T06:02:24.977Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "ONN TVR3 4K Streaming TV Stick — $29.19",
        "id": "3256812845186669",
        "slug": "onn-tvr3-4k-uhd-streaming-tv-stick-android11-allwinner-rk3228a-chip-8128gb-stora-186669",
        "detailsHref": null,
        "name": "ONN TVR3 4K Streaming TV Stick",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/S7414f4570d0f4273b06bf78fc295cd150.png",
        "alt": "ONN TVR3 4K Streaming TV Stick product image",
        "price": 29.19,
        "previousPrice": 32.19,
        "saving": 3,
        "dropPct": 9.3,
        "badge": "lowest",
        "sellerRating": 98,
        "orders": 973,
        "dropAt": "2026-12-15T12:55:01.603Z",
        "checkedAt": "2026-12-16T06:47:29.192Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      },
      {
        "heading": "Cordless Handheld Vacuum Cleaner — $59.78",
        "id": "3256805938312696",
        "slug": "cordless-handheld-vacuum-cleaner-power-clean-vacuum-cleaner-multi-function-dust-312696",
        "name": "Cordless Handheld Vacuum Cleaner",
        "image": "https://ae-pic-a1.aliexpress-media.com/kf/S710ae5ad2e0d442aa0d4fffdae9d6854J.png",
        "alt": "Cordless Handheld Vacuum Cleaner product image",
        "price": 59.78,
        "previousPrice": 62.93,
        "saving": 3.15,
        "dropPct": 5,
        "badge": "good",
        "sellerRating": 96,
        "orders": 535,
        "dropAt": "2026-12-15T12:55:01.603Z",
        "checkedAt": "2026-12-17T06:02:24.977Z",
        "placement": "roundup",
        "campaign": "holiday-2026"
      }
    ],
  },
};
