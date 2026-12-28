import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import {
  DEMO_PASSWORD,
  FLAT_SHIPPING_PAISE,
  FREE_SHIPPING_THRESHOLD_PAISE,
  COMMISSION_RATE,
} from "./constants";
import { calcCommissionPaise, calcShippingPaise } from "./format";
import { hashPassword } from "./password";

const DB_PATH =
  process.env.GRAMKALA_DB_PATH ?? path.join(process.cwd(), ".data", "gramkala.db");

type DbParam = SQLInputValue;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('buyer', 'seller', 'admin')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sellers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  shop_name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  craft_type TEXT NOT NULL,
  village TEXT,
  district TEXT,
  state TEXT NOT NULL,
  story TEXT NOT NULL,
  photo_url TEXT,
  cover_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  verified_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  emoji TEXT NOT NULL DEFAULT '🧶',
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id INTEGER NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  price_paise INTEGER NOT NULL CHECK (price_paise > 0),
  mrp_paise INTEGER CHECK (mrp_paise IS NULL OR mrp_paise >= price_paise),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'archived')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cart_items (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  added_at TEXT NOT NULL,
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home',
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  line1 TEXT NOT NULL,
  line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  buyer_id INTEGER NOT NULL REFERENCES users(id),
  subtotal_paise INTEGER NOT NULL,
  shipping_total_paise INTEGER NOT NULL,
  total_paise INTEGER NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cod', 'demo_upi')),
  payment_status TEXT NOT NULL CHECK (payment_status IN ('pending', 'paid')),
  address_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sub_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  seller_id INTEGER NOT NULL REFERENCES sellers(id),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'packed', 'shipped', 'delivered', 'cancelled')),
  subtotal_paise INTEGER NOT NULL,
  shipping_fee_paise INTEGER NOT NULL,
  commission_paise INTEGER NOT NULL,
  seller_earning_paise INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sub_order_id INTEGER NOT NULL REFERENCES sub_orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  title_snapshot TEXT NOT NULL,
  image_snapshot TEXT NOT NULL,
  unit_price_paise INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_paise INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_item_id INTEGER NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  buyer_id INTEGER NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_seller ON products(seller_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_sub_orders_order ON sub_orders(order_id);
CREATE INDEX IF NOT EXISTS idx_sub_orders_seller ON sub_orders(seller_id);
CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
`;

function openDatabase(): DatabaseSync {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const sqlite = new DatabaseSync(DB_PATH);
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec("PRAGMA busy_timeout = 5000;");
  sqlite.exec(SCHEMA);

  const userCount = sqlite.prepare("SELECT COUNT(*) AS count FROM users").get() as {
    count: number;
  };
  if (userCount.count === 0) {
    seedDatabase(sqlite);
  }
  return sqlite;
}

function seedDatabase(db: DatabaseSync): void {
  const insert = (table: string, data: Record<string, DbParam>): number => {
    const keys = Object.keys(data);
    const sql = `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${keys
      .map(() => "?")
      .join(", ")})`;
    const result = db.prepare(sql).run(...keys.map((key) => data[key]));
    return Number(result.lastInsertRowid);
  };
  const one = <T>(sql: string, ...params: DbParam[]): T => db.prepare(sql).get(...params) as T;

  const now = Date.now();
  const ago = (days: number): string => new Date(now - days * 86_400_000).toISOString();
  const year = new Date(now).getFullYear();
  const passwordHash = hashPassword(DEMO_PASSWORD);

  db.exec("BEGIN IMMEDIATE");
  try {
    // ---- Users -------------------------------------------------------------
    const adminId = insert("users", {
      name: "Ananya Rao",
      email: "admin@gramkala.test",
      password_hash: passwordHash,
      role: "admin",
      created_at: ago(60),
    });
    const kavyaId = insert("users", {
      name: "Kavya Sharma",
      email: "buyer@gramkala.test",
      password_hash: passwordHash,
      role: "buyer",
      created_at: ago(30),
    });
    const rohanId = insert("users", {
      name: "Rohan Mehta",
      email: "rohan@gramkala.test",
      password_hash: passwordHash,
      role: "buyer",
      created_at: ago(20),
    });

    const sellerUser = (name: string, email: string, daysAgo: number): number =>
      insert("users", {
        name,
        email,
        password_hash: passwordHash,
        role: "seller",
        created_at: ago(daysAgo),
      });

    const lakshmiUser = sellerUser("Lakshmi Mahapatra", "lakshmi@gramkala.test", 45);
    const meeraUser = sellerUser("Meera Devi", "meera@gramkala.test", 42);
    const sunitaUser = sellerUser("Sunita Rathore", "sunita@gramkala.test", 38);
    const rukminiUser = sellerUser("Rukmini Jha", "rukmini@gramkala.test", 36);
    const kamalaUser = sellerUser("Kamala Nair", "kamala@gramkala.test", 34);
    const gangaUser = sellerUser("Ganga Devi", "ganga@gramkala.test", 32);
    const priyaUser = sellerUser("Priya Rawat", "priya@gramkala.test", 1);

    // ---- Sellers -----------------------------------------------------------
    const sellerLakshmi = insert("sellers", {
      user_id: lakshmiUser,
      shop_name: "Lakshmi Handloom",
      slug: "lakshmi-handloom",
      craft_type: "Handloom Weaving",
      village: "Patnagarh",
      district: "Balangir",
      state: "Odisha",
      story:
        "I learnt to weave on my grandmother's pit loom when I was twelve. Today, six women from my village work with me, dyeing yarn with turmeric, indigo and madder root. Every saree and stole carries the rhythm of our looms and the colours of western Odisha.",
      photo_url: "/images/artisans/a-weaving-woman.jpg",
      cover_url: "/images/products/p-handloom.jpg",
      verification_status: "approved",
      verified_at: ago(40),
      created_at: ago(45),
    });
    const sellerMeera = insert("sellers", {
      user_id: meeraUser,
      shop_name: "Meera's Clay Studio",
      slug: "meeras-clay-studio",
      craft_type: "Terracotta & Pottery",
      village: "Bishnupur",
      district: "Bankura",
      state: "West Bengal",
      story:
        "Our family has shaped the red soil of Bishnupur for four generations. I make pots, bowls and vases the way my mother taught me — on the wheel, by hand, and baked in a traditional open kiln. Each piece is a little different, just like the hands that made it.",
      photo_url: "/images/artisans/a-clay.jpg",
      cover_url: "/images/products/p-pots.jpg",
      verification_status: "approved",
      verified_at: ago(37),
      created_at: ago(42),
    });
    const sellerSunita = insert("sellers", {
      user_id: sunitaUser,
      shop_name: "Sunita Silver & Beads",
      slug: "sunita-jewelry",
      craft_type: "Handmade Jewellery",
      village: "Sanganer",
      district: "Jaipur",
      state: "Rajasthan",
      story:
        "I grew up watching the women in my mohalla string beads and set stones for wedding jewellery. I started my own small workshop with three neighbours. We use brass, glass beads, pearls and hand-cut stones to make pieces that feel festive and can still be worn every day.",
      photo_url: "/images/artisans/a-jewelry-seller.jpg",
      cover_url: "/images/products/p-necklace2.jpg",
      verification_status: "approved",
      verified_at: ago(33),
      created_at: ago(38),
    });
    const sellerRukmini = insert("sellers", {
      user_id: rukminiUser,
      shop_name: "Rukmini Folk Art",
      slug: "rukmini-folk-art",
      craft_type: "Madhubani Painting",
      village: "Jitwarpur",
      district: "Madhubani",
      state: "Bihar",
      story:
        "In Mithila, women paint the walls of their homes with stories of trees, birds, fish and festivals. I paint the same stories on handmade paper so they can travel to new homes. My daughters now draw the borders while I fill in the details.",
      photo_url: "/images/artisans/a-madhubani.jpg",
      cover_url: "/images/products/p-madhubani2.jpg",
      verification_status: "approved",
      verified_at: ago(31),
      created_at: ago(36),
    });
    const sellerKamala = insert("sellers", {
      user_id: kamalaUser,
      shop_name: "Kamala's Weave & Basket",
      slug: "kamalas-weave-basket",
      craft_type: "Basketry & Weaves",
      village: "Meppadi",
      district: "Wayanad",
      state: "Kerala",
      story:
        "I weave baskets from sabai grass and jute with a self-help group of twelve women in Wayanad. We collect the grass responsibly, dry it in the sun and colour it with natural dyes. Every basket takes a day or two to weave, and every sale helps a woman in our group send her children to school.",
      photo_url: "/images/artisans/a-basket.jpg",
      cover_url: "/images/products/p-basket.jpg",
      verification_status: "approved",
      verified_at: ago(29),
      created_at: ago(34),
    });
    const sellerGanga = insert("sellers", {
      user_id: gangaUser,
      shop_name: "Ganga's Herbal Corner",
      slug: "gangas-herbal-corner",
      craft_type: "Herbal Soaps & Honey",
      village: "Bhimtal",
      district: "Nainital",
      state: "Uttarakhand",
      story:
        "I live in the hills above Bhimtal, where my family keeps traditional bee boxes and grows neem, turmeric and mustard. With eight women from my village, I make cold-processed soaps and collect wild forest honey. Nothing is mass-produced — everything is made in small batches.",
      photo_url: "/images/artisans/a-ganga.jpg",
      cover_url: "/images/products/p-honey.jpg",
      verification_status: "approved",
      verified_at: ago(27),
      created_at: ago(32),
    });
    insert("sellers", {
      user_id: priyaUser,
      shop_name: "Priya's Pahadi Pantry",
      slug: "priyas-pahadi-pantry",
      craft_type: "Natural Products",
      village: "Chamba",
      district: "Chamba",
      state: "Uttarakhand",
      story:
        "I make pickles, preserves and herbal balms from family recipes in Chamba. I am waiting for my application to be verified so I can start listing my products on GramKala.",
      photo_url: null,
      cover_url: "/images/products/p-honey.jpg",
      verification_status: "pending",
      verified_at: null,
      created_at: ago(1),
    });

    // ---- Categories --------------------------------------------------------
    const categories: Array<[string, string, string, string, string]> = [
      [
        "Handloom & Textiles",
        "handloom-textiles",
        "🧵",
        "Sarees, stoles and shawls woven on traditional looms.",
        "/images/products/p-handloom.jpg",
      ],
      [
        "Pottery & Clay",
        "pottery-clay",
        "🏺",
        "Wheel-thrown and hand-built terracotta pieces from village kilns.",
        "/images/products/p-pots.jpg",
      ],
      [
        "Jewelry & Accessories",
        "jewelry-accessories",
        "📿",
        "Handcrafted necklaces, earrings and festive sets.",
        "/images/products/p-necklace2.jpg",
      ],
      [
        "Paintings & Art",
        "paintings-art",
        "🎨",
        "Folk paintings and hand-painted art that carry a living tradition.",
        "/images/products/p-madhubani2.jpg",
      ],
      [
        "Home Decor",
        "home-decor",
        "🧺",
        "Woven baskets, jute bags and handmade decor accents.",
        "/images/products/p-basket.jpg",
      ],
      [
        "Natural Products",
        "natural-products",
        "🌿",
        "Small-batch soaps, honey and herbal essentials from the hills.",
        "/images/products/p-soap.jpg",
      ],
    ];
    const categoryIds = categories.map(([name, slug, emoji, description, imageUrl], index) =>
      insert("categories", {
        name,
        slug,
        emoji,
        description,
        image_url: imageUrl,
        sort_order: index + 1,
      }),
    );

    // ---- Products ----------------------------------------------------------
    const productIdByKey: Record<string, number> = {};
    const addProduct = (
      key: string,
      sellerId: number,
      categoryIndex: number,
      title: string,
      slug: string,
      description: string,
      pricePaise: number,
      mrpPaise: number | null,
      stock: number,
      imageUrl: string,
      status: "pending" | "approved" | "rejected" | "archived",
      daysAgo: number,
    ) => {
      productIdByKey[key] = insert("products", {
        seller_id: sellerId,
        category_id: categoryIds[categoryIndex],
        title,
        slug,
        description,
        price_paise: pricePaise,
        mrp_paise: mrpPaise,
        stock,
        image_url: imageUrl,
        status,
        created_at: ago(daysAgo),
        updated_at: ago(Math.max(0, daysAgo - 1)),
      });
    };

    addProduct(
      "saree",
      sellerLakshmi,
      0,
      "Sambalpuri Ikat Handwoven Saree",
      "sambalpuri-ikat-handwoven-saree",
      "A soft cotton-silk saree woven on a pit loom in Patnagarh. The tie-and-dye ikat motifs are dyed by hand using natural indigo and madder, so no two pieces are exactly alike. Comes with an unstitched matching blouse piece.",
      349000,
      429000,
      6,
      "/images/products/p-saree.jpg",
      "approved",
      28,
    );
    addProduct(
      "stole",
      sellerLakshmi,
      0,
      "Handwoven Cotton Stole — Indigo",
      "handwoven-cotton-stole-indigo",
      "A lightweight handwoven stole in a deep indigo stripe, finished with hand-knotted tassels. Woven from breathable kala cotton by Lakshmi and five women from her village. Perfect over a kurta or a plain white shirt.",
      89900,
      109900,
      17,
      "/images/products/p-textiles.jpg",
      "approved",
      22,
    );
    addProduct(
      "shawl",
      sellerLakshmi,
      0,
      "Kala Cotton Handloom Shawl",
      "kala-cotton-handloom-shawl",
      "A warm, textured shawl woven in bright stripes of hand-dyed kala cotton. The extra weft technique gives it a soft, fluffy feel that gets better with every wash. Size 70 × 200 cm.",
      189900,
      229900,
      9,
      "/images/products/p-handloom.jpg",
      "approved",
      18,
    );
    addProduct(
      "bowl",
      sellerMeera,
      1,
      "Hand-painted Terracotta Serving Bowl",
      "hand-painted-terracotta-serving-bowl",
      "A generous serving bowl shaped on the wheel and painted with a soft terracotta glaze. Food-safe and perfect for curries, salads or a bowl of fruit on the dining table. Each piece is finished by hand, so expect gentle variations.",
      74900,
      89900,
      13,
      "/images/products/p-pottery.jpg",
      "approved",
      26,
    );
    addProduct(
      "waterpots",
      sellerMeera,
      1,
      "Stacked Clay Water Pots (Set of 3)",
      "stacked-clay-water-pots-set-of-three",
      "Three earthen pots in graduated sizes, fired in a traditional open kiln. Use them for water, plants or as a warm, earthy centrepiece. The set has a weathered, kiln-fired finish that is full of character.",
      129900,
      159900,
      7,
      "/images/products/p-pots.jpg",
      "approved",
      20,
    );
    addProduct(
      "vases",
      sellerMeera,
      1,
      "Terracotta Vase Trio",
      "terracotta-vase-trio",
      "A trio of matte, unglazed vases with gentle hand-thrown curves. Style them together with dried flowers or split them across your home. Tallest vase is 18 cm.",
      159900,
      189900,
      5,
      "/images/products/p-vases.jpg",
      "approved",
      12,
    );
    addProduct(
      "necklace-set",
      sellerSunita,
      2,
      "Kundan Style Festive Necklace Set",
      "kundan-style-festive-necklace-set",
      "A statement necklace and matching jhumka earrings in a kundan-inspired setting with coloured stones and pearl drops. Hand-assembled by Sunita's workshop in Sanganer for weddings and festivals.",
      279900,
      329900,
      4,
      "/images/products/p-necklace2.jpg",
      "approved",
      24,
    );
    addProduct(
      "choker",
      sellerSunita,
      2,
      "Beaded Heritage Choker",
      "beaded-heritage-choker",
      "A rich gold-tone choker with red and green beadwork and delicate pearl clusters. Lightweight enough for long functions, and beautiful with both sarees and lehengas.",
      119900,
      null,
      11,
      "/images/products/p-necklace.jpg",
      "approved",
      16,
    );
    addProduct(
      "earrings",
      sellerSunita,
      2,
      "Pearl Drop Earrings",
      "pearl-drop-earrings",
      "Classic pearl drop earrings with a warm gold-tone finish. Feather-light, nickel-free and easy to wear from office to dinner. Packed in a reusable cotton pouch.",
      64900,
      79900,
      15,
      "/images/products/p-jewelry.jpg",
      "approved",
      21,
    );
    addProduct(
      "forest-song",
      sellerRukmini,
      3,
      "Madhubani Painting — Forest Song",
      "madhubani-painting-forest-song",
      "An original hand-painted Madhubani artwork on acid-free handmade paper. Rukmini paints a lively forest of trees, deer, birds and fish using natural pigments and fine nib pens. Unframed; 38 × 56 cm.",
      249900,
      299900,
      3,
      "/images/products/p-madhubani.jpg",
      "approved",
      27,
    );
    addProduct(
      "village",
      sellerRukmini,
      3,
      "Madhubani Painting — Village Celebration",
      "madhubani-painting-village-celebration",
      "A detailed Mithila painting of a village festival, filled with musicians, dancers and flowering trees. Painted over several days with natural colours on handmade paper. Unframed; 30 × 42 cm.",
      189900,
      null,
      4,
      "/images/products/p-madhubani2.jpg",
      "approved",
      15,
    );
    addProduct(
      "wall-plate",
      sellerRukmini,
      3,
      "Hand-painted Folk Art Wall Plate",
      "hand-painted-folk-art-wall-plate",
      "A decorative wall plate painted in the traditional Mithila style with a red and ochre border. Comes with a sawtooth hanger on the back, ready to brighten a wall. Diameter 30 cm.",
      99900,
      119900,
      8,
      "/images/products/p-folkart.jpg",
      "approved",
      10,
    );
    addProduct(
      "basket",
      sellerKamala,
      4,
      "Handwoven Sabai Grass Basket",
      "handwoven-sabai-grass-basket",
      "A roomy, handwoven basket made from sabai grass and natural jute rope, with sturdy handles. Use it for laundry, toys, plants or market trips. Approximately 38 × 32 cm; each basket is unique.",
      84900,
      99900,
      11,
      "/images/products/p-basket.jpg",
      "approved",
      25,
    );
    addProduct(
      "jute-tote",
      sellerKamala,
      4,
      "Upcycled Jute Market Tote",
      "upcycled-jute-market-tote",
      "A sturdy everyday tote hand-stitched from natural jute with a roomy inner pocket. Fits a laptop, a water bottle and your weekly vegetable haul. Reinforced handles and a flat base.",
      54900,
      null,
      19,
      "/images/products/p-jute-bag.jpg",
      "approved",
      14,
    );
    addProduct(
      "diya-set",
      sellerKamala,
      4,
      "Terracotta Diya Set of 12",
      "terracotta-diya-set-of-twelve",
      "Twelve handmade clay diyas, ready for festivals, poojas and warm evenings. Each diya is shaped by hand and sun-dried, with a wide enough bowl for ghee or oil.",
      39900,
      49900,
      25,
      "/images/products/p-diya.jpg",
      "approved",
      9,
    );
    addProduct(
      "soap-trio",
      sellerGanga,
      5,
      "Handmade Neem & Turmeric Soap Trio",
      "handmade-neem-turmeric-soap-trio",
      "Three cold-processed soap bars made with neem leaf powder, turmeric and cold-pressed mustard oil. Gentle on the skin, free of synthetic fragrance and palm oil. Each bar is approximately 100 g.",
      34900,
      39900,
      28,
      "/images/products/p-soap.jpg",
      "approved",
      19,
    );
    addProduct(
      "soap-bars",
      sellerGanga,
      5,
      "Cold-Pressed Mustard Oil Soap Bars",
      "cold-pressed-mustard-oil-soap-bars",
      "A pack of two moisturising bathing bars made from cold-pressed mustard oil and wild turmeric. Hand-cut and cured for six weeks in the hills of Bhimtal. Suitable for dry and sensitive skin.",
      29900,
      null,
      22,
      "/images/products/p-soap2.jpg",
      "approved",
      13,
    );
    addProduct(
      "honey",
      sellerGanga,
      5,
      "Wild Forest Honey — 500g",
      "wild-forest-honey-500g",
      "Raw, unprocessed honey collected from traditional bee boxes in the forests around Bhimtal. Floral, thick and never heated or blended. Comes in a reusable glass jar; 500 g.",
      44900,
      49900,
      14,
      "/images/products/p-honey.jpg",
      "approved",
      23,
    );
    addProduct(
      "table-runner",
      sellerLakshmi,
      0,
      "Handloom Cotton Table Runner",
      "handloom-cotton-table-runner",
      "A handwoven table runner in off-white and rust stripes with knotted tassels at both ends. Size 32 × 180 cm. Newly listed and waiting for admin approval.",
      74900,
      null,
      10,
      "/images/products/p-weave-frame.jpg",
      "pending",
      0.3,
    );

    // ---- Addresses ---------------------------------------------------------
    const kavyaAddress = insert("addresses", {
      user_id: kavyaId,
      label: "Home",
      full_name: "Kavya Sharma",
      phone: "9876543210",
      line1: "Flat 302, Lotus Residency",
      line2: "Baner Road",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411045",
      is_default: 1,
    });
    const rohanAddress = insert("addresses", {
      user_id: rohanId,
      label: "Home",
      full_name: "Rohan Mehta",
      phone: "9812345678",
      line1: "12, Rose Villa",
      line2: "Koregaon Park",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411001",
      is_default: 1,
    });

    // ---- Seeded orders (so dashboards and reviews are populated) ----------
    interface SeedOrderInput {
      orderNumber: string;
      buyerId: number;
      addressId: number;
      daysAgo: number;
      paymentMethod: "cod" | "demo_upi";
      paymentStatus: "pending" | "paid";
      subOrders: Array<{
        sellerId: number;
        status: "pending" | "accepted" | "packed" | "shipped" | "delivered" | "cancelled";
        items: Array<{
          productKey: string;
          quantity: number;
          review?: { rating: number; body: string };
        }>;
      }>;
    }

    const addOrder = (input: SeedOrderInput) => {
      const createdAt = ago(input.daysAgo);
      const addressRow = one<{
        label: string;
        full_name: string;
        phone: string;
        line1: string;
        line2: string | null;
        city: string;
        state: string;
        pincode: string;
      }>("SELECT * FROM addresses WHERE id = ?", input.addressId);

      const groups = input.subOrders.map((group) => {
        const items = group.items.map((item) => {
          const product = one<{
            id: number;
            title: string;
            image_url: string;
            price_paise: number;
            seller_id: number;
          }>(
            "SELECT id, title, image_url, price_paise, seller_id FROM products WHERE id = ?",
            productIdByKey[item.productKey],
          );
          if (product.seller_id !== group.sellerId) {
            throw new Error(`Seed order seller mismatch for product ${item.productKey}`);
          }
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
      const orderId = insert("orders", {
        order_number: input.orderNumber,
        buyer_id: input.buyerId,
        subtotal_paise: subtotalPaise,
        shipping_total_paise: shippingTotalPaise,
        total_paise: subtotalPaise + shippingTotalPaise,
        payment_method: input.paymentMethod,
        payment_status: input.paymentStatus,
        address_json: JSON.stringify({
          label: addressRow.label,
          fullName: addressRow.full_name,
          phone: addressRow.phone,
          line1: addressRow.line1,
          line2: addressRow.line2,
          city: addressRow.city,
          state: addressRow.state,
          pincode: addressRow.pincode,
        }),
        created_at: createdAt,
      });

      for (const group of groups) {
        const updatedAt = ago(Math.max(0, input.daysAgo - 3));
        const subOrderId = insert("sub_orders", {
          order_id: orderId,
          seller_id: group.sellerId,
          status: group.status,
          subtotal_paise: group.subtotalPaise,
          shipping_fee_paise: group.shippingFeePaise,
          commission_paise: group.commissionPaise,
          seller_earning_paise: group.sellerEarningPaise,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        for (const item of group.items) {
          const orderItemId = insert("order_items", {
            sub_order_id: subOrderId,
            product_id: item.product.id,
            title_snapshot: item.product.title,
            image_snapshot: item.product.image_url,
            unit_price_paise: item.product.price_paise,
            quantity: item.quantity,
            line_total_paise: item.lineTotalPaise,
          });
          if (item.review) {
            insert("reviews", {
              order_item_id: orderItemId,
              product_id: item.product.id,
              buyer_id: input.buyerId,
              rating: item.review.rating,
              body: item.review.body,
              created_at: ago(Math.max(0, input.daysAgo - 2)),
            });
          }
        }
      }
    };

    addOrder({
      orderNumber: `GK-${year}-1001`,
      buyerId: kavyaId,
      addressId: kavyaAddress,
      daysAgo: 12,
      paymentMethod: "demo_upi",
      paymentStatus: "paid",
      subOrders: [
        {
          sellerId: sellerLakshmi,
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
          sellerId: sellerMeera,
          status: "delivered",
          items: [{ productKey: "bowl", quantity: 1 }],
        },
      ],
    });

    addOrder({
      orderNumber: `GK-${year}-1002`,
      buyerId: rohanId,
      addressId: rohanAddress,
      daysAgo: 6,
      paymentMethod: "cod",
      paymentStatus: "paid",
      subOrders: [
        {
          sellerId: sellerSunita,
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
          sellerId: sellerKamala,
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
          sellerId: sellerGanga,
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
    });

    addOrder({
      orderNumber: `GK-${year}-1003`,
      buyerId: rohanId,
      addressId: rohanAddress,
      daysAgo: 1,
      paymentMethod: "cod",
      paymentStatus: "pending",
      subOrders: [
        {
          sellerId: sellerGanga,
          status: "pending",
          items: [{ productKey: "soap-trio", quantity: 2 }],
        },
        {
          sellerId: sellerKamala,
          status: "accepted",
          items: [{ productKey: "jute-tote", quantity: 1 }],
        },
      ],
    });

    // ---- Settings ----------------------------------------------------------
    insert("settings", { key: "commission_rate", value: String(COMMISSION_RATE) });
    insert("settings", { key: "flat_shipping_paise", value: String(FLAT_SHIPPING_PAISE) });
    insert("settings", {
      key: "free_shipping_threshold_paise",
      value: String(FREE_SHIPPING_THRESHOLD_PAISE),
    });

    void adminId;
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

const globalForDb = globalThis as unknown as {
  __gramkalaSqlite?: DatabaseSync;
  __gramkalaDbPath?: string;
};

// Use one connection per process; re-open if the DB path changes (useful for tests).
if (!globalForDb.__gramkalaSqlite || globalForDb.__gramkalaDbPath !== DB_PATH) {
  globalForDb.__gramkalaSqlite = openDatabase();
  globalForDb.__gramkalaDbPath = DB_PATH;
}

const sqlite = globalForDb.__gramkalaSqlite;

// node:sqlite returns null-prototype rows. Copy each row into a plain object so
// results are safe to pass from Server Components to Client Components.
export function all<T>(sql: string, ...params: DbParam[]): T[] {
  const rows = sqlite.prepare(sql).all(...params) as unknown as Array<Record<string, unknown>>;
  return rows.map((row) => ({ ...row }) as T);
}

export function get<T>(sql: string, ...params: DbParam[]): T | undefined {
  const row = sqlite.prepare(sql).get(...params) as unknown as Record<string, unknown> | undefined;
  return row ? ({ ...row } as T) : undefined;
}

export function run(
  sql: string,
  ...params: DbParam[]
): { changes: number; lastInsertRowid: number } {
  const result = sqlite.prepare(sql).run(...params);
  return { changes: Number(result.changes), lastInsertRowid: Number(result.lastInsertRowid) };
}

export function insertRow(table: string, data: Record<string, DbParam>): number {
  const keys = Object.keys(data);
  const placeholders = keys.map(() => "?").join(", ");
  const result = run(
    `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${placeholders})`,
    ...keys.map((key) => data[key]),
  );
  return result.lastInsertRowid;
}

/** Run a function inside a SQLite transaction; rolls back on any thrown error. */
export function transaction<T>(fn: () => T): T {
  sqlite.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    sqlite.exec("COMMIT");
    return result;
  } catch (error) {
    sqlite.exec("ROLLBACK");
    throw error;
  }
}
