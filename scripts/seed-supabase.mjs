#!/usr/bin/env node
/**
 * Seed the GramKala Supabase project with the same demo data as the local SQLite build.
 *
 * Usage:
 *   node scripts/seed-supabase.mjs            # seed an empty project
 *   node scripts/seed-supabase.mjs --reset    # wipe marketplace tables first, then re-seed
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the environment,
 * falling back to .env.local / .env. The service-role key is used ONLY by this script —
 * never expose it to the browser. The schema migration must be applied first
 * (supabase/migrations/20261229000000_init.sql).
 *
 * Creates the demo accounts with Supabase Auth Admin API (password: demo1234) and then
 * inserts profiles, artisans, categories, products, addresses, orders and reviews
 * through PostgREST. No extra npm dependencies required (Node 18+ global fetch).
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvFile(relativePath) {
  const file = path.join(rootDir, relativePath);
  if (!existsSync(file)) return;
  for (const rawLine of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[match[1]] === undefined) process.env[match[1]] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const RESET = process.argv.includes("--reset");
const DEMO_PASSWORD = "demo1234";

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n" +
      "Add them to .env.local (or the environment) and run again. See .env.example.",
  );
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Tiny PostgREST / Auth Admin client
// ---------------------------------------------------------------------------
async function api(pathname, { method = "GET", body, prefer } = {}) {
  const headers = {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;

  const response = await fetch(`${SUPABASE_URL}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!response.ok) {
    const detail = typeof data === "object" && data !== null ? JSON.stringify(data) : text;
    throw new Error(`${method} ${pathname} failed (${response.status}): ${detail}`);
  }
  return data;
}

async function insert(table, rows) {
  const payload = Array.isArray(rows) ? rows : [rows];
  return api(`/rest/v1/${table}`, {
    method: "POST",
    body: payload,
    prefer: "return=representation",
  });
}

async function insertOne(table, row) {
  const rows = await insert(table, row);
  return rows[0];
}

async function upsert(table, rows, conflictColumn) {
  return api(`/rest/v1/${table}?on_conflict=${conflictColumn}`, {
    method: "POST",
    body: rows,
    prefer: "resolution=merge-duplicates,return=representation",
  });
}

// ---------------------------------------------------------------------------
// Demo data (mirrors src/lib/db.ts)
// ---------------------------------------------------------------------------
const now = Date.now();
const ago = (days) => new Date(now - days * 86_400_000).toISOString();
const year = new Date(now).getFullYear();

const USERS = [
  { key: "admin", name: "Ananya Rao", email: "admin@gramkala.test", role: "admin", daysAgo: 60 },
  { key: "kavya", name: "Kavya Sharma", email: "buyer@gramkala.test", role: "buyer", daysAgo: 30 },
  { key: "rohan", name: "Rohan Mehta", email: "rohan@gramkala.test", role: "buyer", daysAgo: 20 },
  { key: "lakshmi", name: "Lakshmi Mahapatra", email: "lakshmi@gramkala.test", role: "seller", daysAgo: 45 },
  { key: "meera", name: "Meera Devi", email: "meera@gramkala.test", role: "seller", daysAgo: 42 },
  { key: "sunita", name: "Sunita Rathore", email: "sunita@gramkala.test", role: "seller", daysAgo: 38 },
  { key: "rukmini", name: "Rukmini Jha", email: "rukmini@gramkala.test", role: "seller", daysAgo: 36 },
  { key: "kamala", name: "Kamala Nair", email: "kamala@gramkala.test", role: "seller", daysAgo: 34 },
  { key: "ganga", name: "Ganga Devi", email: "ganga@gramkala.test", role: "seller", daysAgo: 32 },
  { key: "priya", name: "Priya Rawat", email: "priya@gramkala.test", role: "seller", daysAgo: 1 },
];

const SELLERS = [
  {
    key: "lakshmi",
    shopName: "Lakshmi Handloom",
    slug: "lakshmi-handloom",
    craftType: "Handloom Weaving",
    village: "Patnagarh",
    district: "Balangir",
    state: "Odisha",
    story:
      "I learnt to weave on my grandmother's pit loom when I was twelve. Today, six women from my village work with me, dyeing yarn with turmeric, indigo and madder root. Every saree and stole carries the rhythm of our looms and the colours of western Odisha.",
    photoUrl: "/images/artisans/a-weaving-woman.jpg",
    coverUrl: "/images/products/p-handloom.jpg",
    verificationStatus: "approved",
    verifiedDaysAgo: 40,
    createdDaysAgo: 45,
  },
  {
    key: "meera",
    shopName: "Meera's Clay Studio",
    slug: "meeras-clay-studio",
    craftType: "Terracotta & Pottery",
    village: "Bishnupur",
    district: "Bankura",
    state: "West Bengal",
    story:
      "Our family has shaped the red soil of Bishnupur for four generations. I make pots, bowls and vases the way my mother taught me — on the wheel, by hand, and baked in a traditional open kiln. Each piece is a little different, just like the hands that made it.",
    photoUrl: "/images/artisans/a-clay.jpg",
    coverUrl: "/images/products/p-pots.jpg",
    verificationStatus: "approved",
    verifiedDaysAgo: 37,
    createdDaysAgo: 42,
  },
  {
    key: "sunita",
    shopName: "Sunita Silver & Beads",
    slug: "sunita-jewelry",
    craftType: "Handmade Jewellery",
    village: "Sanganer",
    district: "Jaipur",
    state: "Rajasthan",
    story:
      "I grew up watching the women in my mohalla string beads and set stones for wedding jewellery. I started my own small workshop with three neighbours. We use brass, glass beads, pearls and hand-cut stones to make pieces that feel festive and can still be worn every day.",
    photoUrl: "/images/artisans/a-jewelry-seller.jpg",
    coverUrl: "/images/products/p-necklace2.jpg",
    verificationStatus: "approved",
    verifiedDaysAgo: 33,
    createdDaysAgo: 38,
  },
  {
    key: "rukmini",
    shopName: "Rukmini Folk Art",
    slug: "rukmini-folk-art",
    craftType: "Madhubani Painting",
    village: "Jitwarpur",
    district: "Madhubani",
    state: "Bihar",
    story:
      "In Mithila, women paint the walls of their homes with stories of trees, birds, fish and festivals. I paint the same stories on handmade paper so they can travel to new homes. My daughters now draw the borders while I fill in the details.",
    photoUrl: "/images/artisans/a-madhubani.jpg",
    coverUrl: "/images/products/p-madhubani2.jpg",
    verificationStatus: "approved",
    verifiedDaysAgo: 31,
    createdDaysAgo: 36,
  },
  {
    key: "kamala",
    shopName: "Kamala's Weave & Basket",
    slug: "kamalas-weave-basket",
    craftType: "Basketry & Weaves",
    village: "Meppadi",
    district: "Wayanad",
    state: "Kerala",
    story:
      "I weave baskets from sabai grass and jute with a self-help group of twelve women in Wayanad. We collect the grass responsibly, dry it in the sun and colour it with natural dyes. Every basket takes a day or two to weave, and every sale helps a woman in our group send her children to school.",
    photoUrl: "/images/artisans/a-basket.jpg",
    coverUrl: "/images/products/p-basket.jpg",
    verificationStatus: "approved",
    verifiedDaysAgo: 29,
    createdDaysAgo: 34,
  },
  {
    key: "ganga",
    shopName: "Ganga's Herbal Corner",
    slug: "gangas-herbal-corner",
    craftType: "Herbal Soaps & Honey",
    village: "Bhimtal",
    district: "Nainital",
    state: "Uttarakhand",
    story:
      "I live in the hills above Bhimtal, where my family keeps traditional bee boxes and grows neem, turmeric and mustard. With eight women from my village, I make cold-processed soaps and collect wild forest honey. Nothing is mass-produced — everything is made in small batches.",
    photoUrl: "/images/artisans/a-ganga.jpg",
    coverUrl: "/images/products/p-honey.jpg",
    verificationStatus: "approved",
    verifiedDaysAgo: 27,
    createdDaysAgo: 32,
  },
  {
    key: "priya",
    shopName: "Priya's Pahadi Pantry",
    slug: "priyas-pahadi-pantry",
    craftType: "Natural Products",
    village: "Chamba",
    district: "Chamba",
    state: "Uttarakhand",
    story:
      "I make pickles, preserves and herbal balms from family recipes in Chamba. I am waiting for my application to be verified so I can start listing my products on GramKala.",
    photoUrl: null,
    coverUrl: "/images/products/p-honey.jpg",
    verificationStatus: "pending",
    verifiedDaysAgo: null,
    createdDaysAgo: 1,
  },
];

const CATEGORIES = [
  {
    key: "textiles",
    name: "Handloom & Textiles",
    slug: "handloom-textiles",
    emoji: "🧵",
    description: "Sarees, stoles and shawls woven on traditional looms.",
    imageUrl: "/images/products/p-handloom.jpg",
  },
  {
    key: "pottery",
    name: "Pottery & Clay",
    slug: "pottery-clay",
    emoji: "🏺",
    description: "Wheel-thrown and hand-built terracotta pieces from village kilns.",
    imageUrl: "/images/products/p-pots.jpg",
  },
  {
    key: "jewelry",
    name: "Jewelry & Accessories",
    slug: "jewelry-accessories",
    emoji: "📿",
    description: "Handcrafted necklaces, earrings and festive sets.",
    imageUrl: "/images/products/p-necklace2.jpg",
  },
  {
    key: "paintings",
    name: "Paintings & Art",
    slug: "paintings-art",
    emoji: "🎨",
    description: "Folk paintings and hand-painted art that carry a living tradition.",
    imageUrl: "/images/products/p-madhubani2.jpg",
  },
  {
    key: "decor",
    name: "Home Decor",
    slug: "home-decor",
    emoji: "🧺",
    description: "Woven baskets, jute bags and handmade decor accents.",
    imageUrl: "/images/products/p-basket.jpg",
  },
  {
    key: "natural",
    name: "Natural Products",
    slug: "natural-products",
    emoji: "🌿",
    description: "Small-batch soaps, honey and herbal essentials from the hills.",
    imageUrl: "/images/products/p-soap.jpg",
  },
];

const PRODUCTS = [
  {
    key: "saree",
    sellerKey: "lakshmi",
    categoryKey: "textiles",
    title: "Sambalpuri Ikat Handwoven Saree",
    slug: "sambalpuri-ikat-handwoven-saree",
    description:
      "A soft cotton-silk saree woven on a pit loom in Patnagarh. The tie-and-dye ikat motifs are dyed by hand using natural indigo and madder, so no two pieces are exactly alike. Comes with an unstitched matching blouse piece.",
    pricePaise: 349000,
    mrpPaise: 429000,
    stock: 6,
    imageUrl: "/images/products/p-saree.jpg",
    status: "approved",
    daysAgo: 28,
  },
  {
    key: "stole",
    sellerKey: "lakshmi",
    categoryKey: "textiles",
    title: "Handwoven Cotton Stole — Indigo",
    slug: "handwoven-cotton-stole-indigo",
    description:
      "A lightweight handwoven stole in a deep indigo stripe, finished with hand-knotted tassels. Woven from breathable kala cotton by Lakshmi and five women from her village. Perfect over a kurta or a plain white shirt.",
    pricePaise: 89900,
    mrpPaise: 109900,
    stock: 17,
    imageUrl: "/images/products/p-textiles.jpg",
    status: "approved",
    daysAgo: 22,
  },
  {
    key: "shawl",
    sellerKey: "lakshmi",
    categoryKey: "textiles",
    title: "Kala Cotton Handloom Shawl",
    slug: "kala-cotton-handloom-shawl",
    description:
      "A warm, textured shawl woven in bright stripes of hand-dyed kala cotton. The extra weft technique gives it a soft, fluffy feel that gets better with every wash. Size 70 × 200 cm.",
    pricePaise: 189900,
    mrpPaise: 229900,
    stock: 9,
    imageUrl: "/images/products/p-handloom.jpg",
    status: "approved",
    daysAgo: 18,
  },
  {
    key: "bowl",
    sellerKey: "meera",
    categoryKey: "pottery",
    title: "Hand-painted Terracotta Serving Bowl",
    slug: "hand-painted-terracotta-serving-bowl",
    description:
      "A generous serving bowl shaped on the wheel and painted with a soft terracotta glaze. Food-safe and perfect for curries, salads or a bowl of fruit on the dining table. Each piece is finished by hand, so expect gentle variations.",
    pricePaise: 74900,
    mrpPaise: 89900,
    stock: 13,
    imageUrl: "/images/products/p-pottery.jpg",
    status: "approved",
    daysAgo: 26,
  },
  {
    key: "waterpots",
    sellerKey: "meera",
    categoryKey: "pottery",
    title: "Stacked Clay Water Pots (Set of 3)",
    slug: "stacked-clay-water-pots-set-of-three",
    description:
      "Three earthen pots in graduated sizes, fired in a traditional open kiln. Use them for water, plants or as a warm, earthy centrepiece. The set has a weathered, kiln-fired finish that is full of character.",
    pricePaise: 129900,
    mrpPaise: 159900,
    stock: 7,
    imageUrl: "/images/products/p-pots.jpg",
    status: "approved",
    daysAgo: 20,
  },
  {
    key: "vases",
    sellerKey: "meera",
    categoryKey: "pottery",
    title: "Terracotta Vase Trio",
    slug: "terracotta-vase-trio",
    description:
      "A trio of matte, unglazed vases with gentle hand-thrown curves. Style them together with dried flowers or split them across your home. Tallest vase is 18 cm.",
    pricePaise: 159900,
    mrpPaise: 189900,
    stock: 5,
    imageUrl: "/images/products/p-vases.jpg",
    status: "approved",
    daysAgo: 12,
  },
  {
    key: "necklace-set",
    sellerKey: "sunita",
    categoryKey: "jewelry",
    title: "Kundan Style Festive Necklace Set",
    slug: "kundan-style-festive-necklace-set",
    description:
      "A statement necklace and matching jhumka earrings in a kundan-inspired setting with coloured stones and pearl drops. Hand-assembled by Sunita's workshop in Sanganer for weddings and festivals.",
    pricePaise: 279900,
    mrpPaise: 329900,
    stock: 4,
    imageUrl: "/images/products/p-necklace2.jpg",
    status: "approved",
    daysAgo: 24,
  },
  {
    key: "choker",
    sellerKey: "sunita",
    categoryKey: "jewelry",
    title: "Beaded Heritage Choker",
    slug: "beaded-heritage-choker",
    description:
      "A rich gold-tone choker with red and green beadwork and delicate pearl clusters. Lightweight enough for long functions, and beautiful with both sarees and lehengas.",
    pricePaise: 119900,
    mrpPaise: null,
    stock: 11,
    imageUrl: "/images/products/p-necklace.jpg",
    status: "approved",
    daysAgo: 16,
  },
  {
    key: "earrings",
    sellerKey: "sunita",
    categoryKey: "jewelry",
    title: "Pearl Drop Earrings",
    slug: "pearl-drop-earrings",
    description:
      "Classic pearl drop earrings with a warm gold-tone finish. Feather-light, nickel-free and easy to wear from office to dinner. Packed in a reusable cotton pouch.",
    pricePaise: 64900,
    mrpPaise: 79900,
    stock: 15,
    imageUrl: "/images/products/p-jewelry.jpg",
    status: "approved",
    daysAgo: 21,
  },
  {
    key: "forest-song",
    sellerKey: "rukmini",
    categoryKey: "paintings",
    title: "Madhubani Painting — Forest Song",
    slug: "madhubani-painting-forest-song",
    description:
      "An original hand-painted Madhubani artwork on acid-free handmade paper. Rukmini paints a lively forest of trees, deer, birds and fish using natural pigments and fine nib pens. Unframed; 38 × 56 cm.",
    pricePaise: 249900,
    mrpPaise: 299900,
    stock: 3,
    imageUrl: "/images/products/p-madhubani.jpg",
    status: "approved",
    daysAgo: 27,
  },
  {
    key: "village",
    sellerKey: "rukmini",
    categoryKey: "paintings",
    title: "Madhubani Painting — Village Celebration",
    slug: "madhubani-painting-village-celebration",
    description:
      "A detailed Mithila painting of a village festival, filled with musicians, dancers and flowering trees. Painted over several days with natural colours on handmade paper. Unframed; 30 × 42 cm.",
    pricePaise: 189900,
    mrpPaise: null,
    stock: 4,
    imageUrl: "/images/products/p-madhubani2.jpg",
    status: "approved",
    daysAgo: 15,
  },
  {
    key: "wall-plate",
    sellerKey: "rukmini",
    categoryKey: "paintings",
    title: "Hand-painted Folk Art Wall Plate",
    slug: "hand-painted-folk-art-wall-plate",
    description:
      "A decorative wall plate painted in the traditional Mithila style with a red and ochre border. Comes with a sawtooth hanger on the back, ready to brighten a wall. Diameter 30 cm.",
    pricePaise: 99900,
    mrpPaise: 119900,
    stock: 8,
    imageUrl: "/images/products/p-folkart.jpg",
    status: "approved",
    daysAgo: 10,
  },
  {
    key: "basket",
    sellerKey: "kamala",
    categoryKey: "decor",
    title: "Handwoven Sabai Grass Basket",
    slug: "handwoven-sabai-grass-basket",
    description:
      "A roomy, handwoven basket made from sabai grass and natural jute rope, with sturdy handles. Use it for laundry, toys, plants or market trips. Approximately 38 × 32 cm; each basket is unique.",
    pricePaise: 84900,
    mrpPaise: 99900,
    stock: 11,
    imageUrl: "/images/products/p-basket.jpg",
    status: "approved",
    daysAgo: 25,
  },
  {
    key: "jute-tote",
    sellerKey: "kamala",
    categoryKey: "decor",
    title: "Upcycled Jute Market Tote",
    slug: "upcycled-jute-market-tote",
    description:
      "A sturdy everyday tote hand-stitched from natural jute with a roomy inner pocket. Fits a laptop, a water bottle and your weekly vegetable haul. Reinforced handles and a flat base.",
    pricePaise: 54900,
    mrpPaise: null,
    stock: 19,
    imageUrl: "/images/products/p-jute-bag.jpg",
    status: "approved",
    daysAgo: 14,
  },
  {
    key: "diya-set",
    sellerKey: "kamala",
    categoryKey: "decor",
    title: "Terracotta Diya Set of 12",
    slug: "terracotta-diya-set-of-twelve",
    description:
      "Twelve handmade clay diyas, ready for festivals, poojas and warm evenings. Each diya is shaped by hand and sun-dried, with a wide enough bowl for ghee or oil.",
    pricePaise: 39900,
    mrpPaise: 49900,
    stock: 25,
    imageUrl: "/images/products/p-diya.jpg",
    status: "approved",
    daysAgo: 9,
  },
  {
    key: "soap-trio",
    sellerKey: "ganga",
    categoryKey: "natural",
    title: "Handmade Neem & Turmeric Soap Trio",
    slug: "handmade-neem-turmeric-soap-trio",
    description:
      "Three cold-processed soap bars made with neem leaf powder, turmeric and cold-pressed mustard oil. Gentle on the skin, free of synthetic fragrance and palm oil. Each bar is approximately 100 g.",
    pricePaise: 34900,
    mrpPaise: 39900,
    stock: 28,
    imageUrl: "/images/products/p-soap.jpg",
    status: "approved",
    daysAgo: 19,
  },
  {
    key: "soap-bars",
    sellerKey: "ganga",
    categoryKey: "natural",
    title: "Cold-Pressed Mustard Oil Soap Bars",
    slug: "cold-pressed-mustard-oil-soap-bars",
    description:
      "A pack of two moisturising bathing bars made from cold-pressed mustard oil and wild turmeric. Hand-cut and cured for six weeks in the hills of Bhimtal. Suitable for dry and sensitive skin.",
    pricePaise: 29900,
    mrpPaise: null,
    stock: 22,
    imageUrl: "/images/products/p-soap2.jpg",
    status: "approved",
    daysAgo: 13,
  },
  {
    key: "honey",
    sellerKey: "ganga",
    categoryKey: "natural",
    title: "Wild Forest Honey — 500g",
    slug: "wild-forest-honey-500g",
    description:
      "Raw, unprocessed honey collected from traditional bee boxes in the forests around Bhimtal. Floral, thick and never heated or blended. Comes in a reusable glass jar; 500 g.",
    pricePaise: 44900,
    mrpPaise: 49900,
    stock: 14,
    imageUrl: "/images/products/p-honey.jpg",
    status: "approved",
    daysAgo: 23,
  },
  {
    key: "table-runner",
    sellerKey: "lakshmi",
    categoryKey: "textiles",
    title: "Handloom Cotton Table Runner",
    slug: "handloom-cotton-table-runner",
    description:
      "A handwoven table runner in off-white and rust stripes with knotted tassels at both ends. Size 32 × 180 cm. Newly listed and waiting for admin approval.",
    pricePaise: 74900,
    mrpPaise: null,
    stock: 10,
    imageUrl: "/images/products/p-weave-frame.jpg",
    status: "pending",
    daysAgo: 0.3,
  },
];

const ADDRESSES = [
  {
    key: "kavya",
    userKey: "kavya",
    label: "Home",
    fullName: "Kavya Sharma",
    phone: "9876543210",
    line1: "Flat 302, Lotus Residency",
    line2: "Baner Road",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411045",
  },
  {
    key: "rohan",
    userKey: "rohan",
    label: "Home",
    fullName: "Rohan Mehta",
    phone: "9812345678",
    line1: "12, Rose Villa",
    line2: "Koregaon Park",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
  },
];

const ORDERS = [
  {
    suffix: 1001,
    buyerKey: "kavya",
    addressKey: "kavya",
    daysAgo: 12,
    paymentMethod: "demo_upi",
    paymentStatus: "paid",
    subOrders: [
      {
        sellerKey: "lakshmi",
        status: "delivered",
        items: [
          {
            productKey: "stole",
            quantity: 1,
            review: {
              rating: 5,
              body: "The colours are even lovelier in person. You can feel the care in every weave — and I loved reading Lakshmi's story.",
            },
          },
        ],
      },
      {
        sellerKey: "meera",
        status: "delivered",
        items: [{ productKey: "bowl", quantity: 1 }],
      },
    ],
  },
  {
    suffix: 1002,
    buyerKey: "rohan",
    addressKey: "rohan",
    daysAgo: 6,
    paymentMethod: "cod",
    paymentStatus: "paid",
    subOrders: [
      {
        sellerKey: "sunita",
        status: "delivered",
        items: [
          {
            productKey: "earrings",
            quantity: 1,
            review: {
              rating: 5,
              body: "Lightweight, elegant and beautifully packed. Perfect for everyday wear.",
            },
          },
        ],
      },
      {
        sellerKey: "kamala",
        status: "delivered",
        items: [
          {
            productKey: "basket",
            quantity: 1,
            review: {
              rating: 4,
              body: "Sturdy, roomy and looks lovely on my console table. Delivery took a day longer than expected.",
            },
          },
        ],
      },
      {
        sellerKey: "ganga",
        status: "delivered",
        items: [
          {
            productKey: "honey",
            quantity: 1,
            review: {
              rating: 5,
              body: "Tastes rich and floral — nothing like the honey from the supermarket. Will reorder.",
            },
          },
        ],
      },
    ],
  },
  {
    suffix: 1003,
    buyerKey: "rohan",
    addressKey: "rohan",
    daysAgo: 1,
    paymentMethod: "cod",
    paymentStatus: "pending",
    subOrders: [
      {
        sellerKey: "ganga",
        status: "pending",
        items: [{ productKey: "soap-trio", quantity: 2 }],
      },
      {
        sellerKey: "kamala",
        status: "accepted",
        items: [{ productKey: "jute-tote", quantity: 1 }],
      },
    ],
  },
];

const SETTINGS = [
  { key: "commission_rate", value: "0.1" },
  { key: "flat_shipping_paise", value: "4900" },
  { key: "free_shipping_threshold_paise", value: "99900" },
];

// Shipping rules used to seed the historical orders (must match place_order()).
function calcShippingPaise(subtotalPaise) {
  return subtotalPaise >= 99900 ? 0 : 4900;
}
function calcCommissionPaise(subtotalPaise) {
  return Math.round(subtotalPaise * 0.1);
}

// ---------------------------------------------------------------------------
// Connectivity check + optional reset
// ---------------------------------------------------------------------------
async function checkSchema() {
  try {
    await api("/rest/v1/settings?select=key&limit=1");
    await api("/rest/v1/profiles?select=id&limit=1");
  } catch (error) {
    console.error(
      "Could not read GramKala tables from Supabase.\n" +
        "Apply supabase/migrations/20261229000000_init.sql in the Supabase SQL Editor first.\n" +
        `Details: ${error.message}`,
    );
    process.exit(1);
  }
}

async function resetMarketplaceData() {
  console.log("Resetting marketplace tables...");
  const deletes = [
    ["reviews", "id=gt.0"],
    ["order_items", "id=gt.0"],
    ["sub_orders", "id=gt.0"],
    ["orders", "id=gt.0"],
    ["cart_items", "user_id=not.is.null"],
    ["addresses", "id=gt.0"],
    ["products", "id=gt.0"],
    ["sellers", "id=gt.0"],
    ["categories", "id=gt.0"],
  ];
  for (const [table, filter] of deletes) {
    await api(`/rest/v1/${table}?${filter}`, { method: "DELETE" });
  }
}

// ---------------------------------------------------------------------------
// Seeding
// ---------------------------------------------------------------------------
async function ensureAuthUsers() {
  const listing = await api("/auth/v1/admin/users?page=1&perPage=1000");
  const existingByEmail = new Map(
    (listing.users ?? []).map((user) => [String(user.email ?? "").toLowerCase(), user]),
  );
  const idByKey = {};

  for (const user of USERS) {
    const existing = existingByEmail.get(user.email);
    const metadata = { name: user.name, role: user.role };
    if (existing) {
      await api(`/auth/v1/admin/users/${existing.id}`, {
        method: "PUT",
        body: { password: DEMO_PASSWORD, email_confirm: true, user_metadata: metadata },
      });
      idByKey[user.key] = existing.id;
    } else {
      const created = await api("/auth/v1/admin/users", {
        method: "POST",
        body: {
          email: user.email,
          password: DEMO_PASSWORD,
          email_confirm: true,
          user_metadata: metadata,
        },
      });
      const id = created.id ?? created.user?.id;
      if (!id) throw new Error(`Auth admin API did not return an id for ${user.email}`);
      idByKey[user.key] = id;
    }
  }
  return idByKey;
}

async function main() {
  console.log(`Seeding GramKala → ${SUPABASE_URL}`);
  await checkSchema();

  const existingCategories = await api("/rest/v1/categories?select=id&limit=1");
  if (existingCategories.length > 0) {
    if (!RESET) {
      console.error(
        "The database already contains categories. Re-run with --reset to replace the demo data:\n" +
          "  node scripts/seed-supabase.mjs --reset",
      );
      process.exit(1);
    }
    await resetMarketplaceData();
  }

  console.log("1/6 Demo accounts (Supabase Auth)...");
  const userIdByKey = await ensureAuthUsers();

  console.log("2/6 Profiles...");
  await upsert(
    "profiles",
    USERS.map((user) => ({
      id: userIdByKey[user.key],
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: ago(user.daysAgo),
    })),
    "id",
  );

  console.log("3/6 Artisans + categories...");
  const sellerRows = await insert(
    "sellers",
    SELLERS.map((seller) => ({
      user_id: userIdByKey[seller.key],
      shop_name: seller.shopName,
      slug: seller.slug,
      craft_type: seller.craftType,
      village: seller.village,
      district: seller.district,
      state: seller.state,
      story: seller.story,
      photo_url: seller.photoUrl,
      cover_url: seller.coverUrl,
      verification_status: seller.verificationStatus,
      verified_at: seller.verifiedDaysAgo === null ? null : ago(seller.verifiedDaysAgo),
      created_at: ago(seller.createdDaysAgo),
    })),
  );
  const userKeyById = Object.fromEntries(
    Object.entries(userIdByKey).map(([key, id]) => [id, key]),
  );
  const sellerIdByKey = {};
  for (const row of sellerRows) {
    const key = userKeyById[row.user_id];
    if (key) sellerIdByKey[key] = row.id;
  }
  if (Object.keys(sellerIdByKey).length !== SELLERS.length) {
    throw new Error("Unexpected seller rows returned while seeding sellers.");
  }

  const categoryRows = await insert(
    "categories",
    CATEGORIES.map((category, index) => ({
      name: category.name,
      slug: category.slug,
      emoji: category.emoji,
      description: category.description,
      image_url: category.imageUrl,
      sort_order: index + 1,
      created_at: ago(50),
    })),
  );
  const categoryKeyBySlug = Object.fromEntries(CATEGORIES.map((category) => [category.slug, category.key]));
  const categoryIdByKey = {};
  for (const row of categoryRows) {
    const key = categoryKeyBySlug[row.slug];
    if (key) categoryIdByKey[key] = row.id;
  }
  if (Object.keys(categoryIdByKey).length !== CATEGORIES.length) {
    throw new Error("Unexpected category rows returned while seeding categories.");
  }

  console.log("4/6 Products...");
  const productRows = await insert(
    "products",
    PRODUCTS.map((product) => ({
      seller_id: sellerIdByKey[product.sellerKey],
      category_id: categoryIdByKey[product.categoryKey],
      title: product.title,
      slug: product.slug,
      description: product.description,
      price_paise: product.pricePaise,
      mrp_paise: product.mrpPaise,
      stock: product.stock,
      image_url: product.imageUrl,
      status: product.status,
      created_at: ago(product.daysAgo),
      updated_at: ago(Math.max(0, product.daysAgo - 1)),
    })),
  );
  const productKeyBySlug = Object.fromEntries(PRODUCTS.map((product) => [product.slug, product.key]));
  const productByKey = {};
  for (const row of productRows) {
    const key = productKeyBySlug[row.slug];
    if (key) productByKey[key] = row;
  }
  if (Object.keys(productByKey).length !== PRODUCTS.length) {
    throw new Error("Unexpected product rows returned while seeding products.");
  }

  console.log("5/6 Addresses...");
  const addressRows = await insert(
    "addresses",
    ADDRESSES.map((address) => ({
      user_id: userIdByKey[address.userKey],
      label: address.label,
      full_name: address.fullName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      is_default: true,
    })),
  );
  const addressByKey = {};
  for (const row of addressRows) {
    const userKey = userKeyById[row.user_id];
    if (userKey) addressByKey[userKey] = row;
  }

  console.log("6/6 Orders, sub-orders, items, reviews + settings...");
  let reviewCount = 0;
  for (const seedOrder of ORDERS) {
    const groups = seedOrder.subOrders.map((group) => {
      const items = group.items.map((item) => {
        const product = productByKey[item.productKey];
        return {
          ...item,
          product,
          lineTotalPaise: product.price_paise * item.quantity,
        };
      });
      const subtotalPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0);
      const shippingFeePaise = calcShippingPaise(subtotalPaise);
      const commissionPaise = calcCommissionPaise(subtotalPaise);
      return {
        ...group,
        items,
        subtotalPaise,
        shippingFeePaise,
        commissionPaise,
        sellerEarningPaise: subtotalPaise - commissionPaise,
      };
    });

    const subtotalPaise = groups.reduce((sum, group) => sum + group.subtotalPaise, 0);
    const shippingTotalPaise = groups.reduce((sum, group) => sum + group.shippingFeePaise, 0);
    const address = addressByKey[seedOrder.addressKey];

    const order = await insertOne("orders", {
      order_number: `GK-${year}-${seedOrder.suffix}`,
      buyer_id: userIdByKey[seedOrder.buyerKey],
      subtotal_paise: subtotalPaise,
      shipping_total_paise: shippingTotalPaise,
      total_paise: subtotalPaise + shippingTotalPaise,
      payment_method: seedOrder.paymentMethod,
      payment_status: seedOrder.paymentStatus,
      address_json: {
        label: address.label,
        fullName: address.full_name,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      },
      created_at: ago(seedOrder.daysAgo),
    });

    for (const group of groups) {
      const subOrder = await insertOne("sub_orders", {
        order_id: order.id,
        seller_id: sellerIdByKey[group.sellerKey],
        status: group.status,
        subtotal_paise: group.subtotalPaise,
        shipping_fee_paise: group.shippingFeePaise,
        commission_paise: group.commissionPaise,
        seller_earning_paise: group.sellerEarningPaise,
        created_at: ago(seedOrder.daysAgo),
        updated_at: ago(Math.max(0, seedOrder.daysAgo - 3)),
      });

      for (const item of group.items) {
        const orderItem = await insertOne("order_items", {
          sub_order_id: subOrder.id,
          product_id: item.product.id,
          title_snapshot: item.product.title,
          image_snapshot: item.product.image_url,
          unit_price_paise: item.product.price_paise,
          quantity: item.quantity,
          line_total_paise: item.lineTotalPaise,
        });

        if (item.review) {
          await insertOne("reviews", {
            order_item_id: orderItem.id,
            product_id: item.product.id,
            buyer_id: userIdByKey[seedOrder.buyerKey],
            rating: item.review.rating,
            body: item.review.body,
            created_at: ago(Math.max(0, seedOrder.daysAgo - 2)),
          });
          reviewCount += 1;
        }
      }
    }
  }

  await upsert("settings", SETTINGS, "key");

  console.log("\nDone! Seeded:");
  console.log(`  • ${USERS.length} demo accounts (password: ${DEMO_PASSWORD})`);
  console.log(`  • ${SELLERS.length} artisans (${SELLERS.filter((s) => s.verificationStatus === "approved").length} approved, 1 pending)`);
  console.log(`  • ${CATEGORIES.length} categories, ${PRODUCTS.length} products (1 pending)`);
  console.log(`  • ${ORDERS.length} orders, ${ORDERS.reduce((n, o) => n + o.subOrders.length, 0)} sub-orders, ${reviewCount} reviews`);
  console.log("\nDemo logins:");
  for (const user of USERS.filter((u) => ["admin", "kavya", "lakshmi", "priya"].includes(u.key))) {
    console.log(`  ${user.role.padEnd(6)} ${user.email}  /  ${DEMO_PASSWORD}`);
  }
}

main().catch((error) => {
  console.error(`\nSeed failed: ${error.message}`);
  process.exit(1);
});
