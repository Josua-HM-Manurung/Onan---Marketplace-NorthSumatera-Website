/**
 * Demo catalog. Stores, owners and buyers are fictional; product descriptions describe common
 * North Sumatran goods. `photo` is a Wikimedia Commons search used by the seed to find a freely
 * licensed photo (with credit); if nothing is found the site shows an illustration instead.
 */
export const CATEGORIES = [
  { slug: "ulos-tenun", name: "Ulos & Tenun", description: "Kain tenun tangan Batak: ulos, songket, sarung." },
  { slug: "kopi", name: "Kopi", description: "Arabika Lintong, Sidikalang, Simalungun, dan Mandailing." },
  { slug: "bumbu-rempah", name: "Bumbu & Rempah", description: "Andaliman, sambal, bumbu arsik, dan rempah lainnya." },
  { slug: "makanan-khas", name: "Makanan Khas", description: "Oleh-oleh Medan dan Toba." },
  { slug: "kerajinan", name: "Kerajinan", description: "Ukiran gorga, anyaman, dan suvenir." },
  { slug: "fashion", name: "Fashion", description: "Busana dan aksesori bermotif Batak." },
] as const;

export type SeedVariant = { name: string; price: number; stock: number; sku?: string };
export type SeedProduct = {
  name: string;
  category: (typeof CATEGORIES)[number]["slug"];
  weight: number;
  description: string;
  variants: SeedVariant[];
  photo: string;
  sold?: number;
};

export type SeedStore = {
  owner: { name: string; email: string };
  name: string;
  slug: string;
  tagline: string;
  description: string;
  province: string;
  city: string;
  products: SeedProduct[];
};

export const STORES: SeedStore[] = [
  {
    owner: { name: "Rotua Sitompul", email: "penjual@onan.local" },
    name: "Rumah Tenun Horas",
    slug: "rumah-tenun-horas",
    tagline: "Ulos tenun tangan langsung dari penenun di tepi Danau Toba",
    description:
      "Kami bekerja sama dengan penenun rumahan di sekitar Danau Toba. Setiap helai ulos ditenun dengan alat tenun gedogan dan membutuhkan waktu dua minggu hingga dua bulan. Toko demo fiktif untuk portofolio.",
    province: "Sumatera Utara",
    city: "Toba",
    products: [
      {
        name: "Ulos Ragi Hotang Tenun Tangan",
        category: "ulos-tenun",
        weight: 600,
        photo: "Ulos Ragi Hotang",
        sold: 38,
        description:
          "Ulos Ragi Hotang adalah ulos yang biasa diberikan kepada pengantin sebagai simbol ikatan yang kuat, seperti rotan (hotang). Ditenun tangan dengan benang katun berkualitas, warna merah marun dengan motif garis dan ragi khas.\n\nUkuran kain mengikuti varian. Cocok untuk adat pernikahan, hiasan dinding, atau hadiah.",
        variants: [
          { name: "Merah marun · 180 × 70 cm", price: 850_000, stock: 6 },
          { name: "Merah marun · 200 × 80 cm", price: 1_150_000, stock: 3 },
        ],
      },
      {
        name: "Ulos Sadum Warna-warni",
        category: "ulos-tenun",
        weight: 450,
        photo: "Ulos Sadum",
        sold: 54,
        description:
          "Ulos Sadum dikenal dengan warna cerah dan motif bunga yang ceria, melambangkan sukacita. Sering dipakai sebagai selendang atau diberikan dalam acara gembira. Tenun tangan, benang katun lembut.",
        variants: [
          { name: "Dasar merah", price: 475_000, stock: 9 },
          { name: "Dasar hijau", price: 475_000, stock: 5 },
          { name: "Dasar hitam", price: 495_000, stock: 2 },
        ],
      },
      {
        name: "Ulos Mangiring Selendang",
        category: "ulos-tenun",
        weight: 350,
        photo: "Ulos Mangiring",
        sold: 21,
        description:
          "Ulos Mangiring bermotif saling beriringan, melambangkan harapan agar keturunan terus berlanjut. Ukuran selendang, ringan, cocok dipakai sehari-hari maupun acara keluarga.",
        variants: [{ name: "Selendang 160 × 50 cm", price: 325_000, stock: 14 }],
      },
      {
        name: "Songket Batak Benang Emas",
        category: "ulos-tenun",
        weight: 700,
        photo: "songket Batak",
        sold: 12,
        description:
          "Kain songket dengan sulaman benang emas di atas dasar hitam, dibuat oleh penenun berpengalaman. Satu kain membutuhkan sekitar sebulan pengerjaan. Disertai kantong kain untuk penyimpanan.",
        variants: [
          { name: "Hitam emas", price: 1_650_000, stock: 2 },
          { name: "Merah emas", price: 1_650_000, stock: 1 },
        ],
      },
      {
        name: "Sarung Tenun Motif Gorga",
        category: "fashion",
        weight: 500,
        photo: "sarung tenun Batak",
        sold: 30,
        description: "Sarung tenun dengan motif terinspirasi ukiran gorga rumah Batak. Nyaman untuk ibadah dan acara adat.",
        variants: [
          { name: "Biru dongker", price: 285_000, stock: 11 },
          { name: "Coklat", price: 285_000, stock: 8 },
        ],
      },
    ],
  },
  {
    owner: { name: "Daniel Purba", email: "kopi@onan.local" },
    name: "Kopi Dataran Tinggi",
    slug: "kopi-dataran-tinggi",
    tagline: "Kopi arabika dan robusta dari kebun petani Sumatera Utara",
    description:
      "Kami membeli biji kopi langsung dari petani di Lintong, Sidikalang, dan Simalungun, lalu menyangrainya dalam jumlah kecil setiap minggu. Toko demo fiktif untuk portofolio.",
    province: "Sumatera Utara",
    city: "Pematangsiantar",
    products: [
      {
        name: "Kopi Arabika Lintong Biji Sangrai",
        category: "kopi",
        weight: 250,
        photo: "Lintong coffee",
        sold: 142,
        description:
          "Arabika dari dataran tinggi Lintongnihuta, diproses giling basah khas Sumatera. Karakter rasa earthy, rempah, cokelat hitam, dengan keasaman rendah dan body tebal.\n\nSangrai medium. Tanggal sangrai tertera di kemasan.",
        variants: [
          { name: "250 g · biji utuh", price: 95_000, stock: 40 },
          { name: "250 g · bubuk sedang", price: 95_000, stock: 35 },
          { name: "1 kg · biji utuh", price: 340_000, stock: 12 },
        ],
      },
      {
        name: "Kopi Sidikalang Robusta Bubuk",
        category: "kopi",
        weight: 500,
        photo: "Kopi Sidikalang",
        sold: 210,
        description:
          "Robusta Sidikalang yang terkenal kuat dan pahit dengan aroma tembakau dan kayu. Cocok diseduh tubruk atau dicampur susu kental manis.",
        variants: [
          { name: "250 g", price: 45_000, stock: 60 },
          { name: "500 g", price: 82_000, stock: 30 },
        ],
      },
      {
        name: "Kopi Simalungun Natural Process",
        category: "kopi",
        weight: 200,
        photo: "Simalungun coffee",
        sold: 47,
        description:
          "Arabika Simalungun yang dikeringkan utuh bersama ceri kopinya (natural). Rasa manis buah, nangka, dan gula aren. Edisi terbatas setiap panen.",
        variants: [{ name: "200 g · biji utuh", price: 125_000, stock: 18 }],
      },
      {
        name: "Paket Cicip Kopi Sumut (3 × 100 g)",
        category: "kopi",
        weight: 350,
        photo: "Sumatra coffee beans",
        sold: 66,
        description: "Tiga kopi dalam satu paket: Lintong, Sidikalang, dan Simalungun, masing-masing 100 g. Cocok untuk hadiah atau mencari kopi favoritmu.",
        variants: [
          { name: "Biji utuh", price: 135_000, stock: 25 },
          { name: "Bubuk", price: 135_000, stock: 20 },
        ],
      },
    ],
  },
  {
    owner: { name: "Maria Nainggolan", email: "dapur@onan.local" },
    name: "Dapur Andaliman",
    slug: "dapur-andaliman",
    tagline: "Bumbu dan camilan khas Batak dan Medan, dibuat setiap hari",
    description:
      "Dapur rumahan di Medan yang membuat sambal, bumbu, dan kue khas tanpa pengawet. Pesanan dikirim pada hari produksi. Toko demo fiktif untuk portofolio.",
    province: "Sumatera Utara",
    city: "Medan",
    products: [
      {
        name: "Sambal Andaliman Pedas Getir",
        category: "bumbu-rempah",
        weight: 250,
        photo: "andaliman",
        sold: 188,
        description:
          "Sambal dengan andaliman segar, rempah khas Batak yang memberi sensasi getir dan kebas di lidah. Teman makan ikan bakar, arsik, atau nasi hangat. Tanpa pengawet, tahan 2 minggu di kulkas.",
        variants: [
          { name: "Botol 150 g", price: 38_000, stock: 50 },
          { name: "Botol 150 g · ekstra pedas", price: 40_000, stock: 30 },
        ],
      },
      {
        name: "Andaliman Kering 100 g",
        category: "bumbu-rempah",
        weight: 120,
        photo: "Zanthoxylum acanthopodium",
        sold: 96,
        description: "Buah andaliman (Zanthoxylum acanthopodium) yang dikeringkan agar awet. Tumbuk sebelum dipakai untuk arsik, saksang, atau sambal.",
        variants: [{ name: "100 g", price: 55_000, stock: 40 }],
      },
      {
        name: "Bumbu Arsik Ikan Mas Instan",
        category: "bumbu-rempah",
        weight: 200,
        photo: "arsik ikan mas",
        sold: 73,
        description:
          "Bumbu lengkap untuk memasak arsik ikan mas: andaliman, asam cikala, kunyit, bawang batak, dan rimbang. Satu bungkus untuk 1 kg ikan.",
        variants: [{ name: "Isi 2 bungkus", price: 42_000, stock: 35 }],
      },
      {
        name: "Bika Ambon Medan Pandan",
        category: "makanan-khas",
        weight: 900,
        photo: "Bika Ambon",
        sold: 320,
        description:
          "Bika ambon bertekstur bersarang dengan aroma pandan dan daun jeruk. Dipanggang pagi hari dan dikirim di hari yang sama. Tahan 4 hari di suhu ruang.",
        variants: [
          { name: "Pandan · kotak besar", price: 95_000, stock: 20 },
          { name: "Original · kotak besar", price: 90_000, stock: 20 },
          { name: "Durian · kotak besar", price: 115_000, stock: 10 },
        ],
      },
      {
        name: "Kacang Sihobuk Tarutung",
        category: "makanan-khas",
        weight: 300,
        photo: "kacang sihobuk",
        sold: 140,
        description: "Kacang tanah sangrai pasir khas Sihobuk, Tarutung. Gurih, renyah, dan tidak berminyak. Oleh-oleh favorit dari Tapanuli.",
        variants: [
          { name: "250 g", price: 35_000, stock: 45 },
          { name: "500 g", price: 65_000, stock: 25 },
        ],
      },
      {
        name: "Lappet Ketan Gula Aren (isi 10)",
        category: "makanan-khas",
        weight: 600,
        photo: "lappet Batak",
        sold: 58,
        description: "Lappet, kue tradisional Batak dari tepung ketan, kelapa, dan gula aren, dibungkus daun pisang lalu dikukus. Paling enak dinikmati hangat.",
        variants: [{ name: "Isi 10", price: 48_000, stock: 15 }],
      },
    ],
  },
  {
    owner: { name: "Jonatan Simbolon", email: "kriya@onan.local" },
    name: "Kriya Samosir",
    slug: "kriya-samosir",
    tagline: "Ukiran gorga dan kerajinan tangan dari Pulau Samosir",
    description:
      "Kerajinan buatan pengrajin di Pulau Samosir: ukiran gorga dengan tiga warna khas (merah, putih, hitam), anyaman, dan suvenir. Toko demo fiktif untuk portofolio.",
    province: "Sumatera Utara",
    city: "Samosir",
    products: [
      {
        name: "Hiasan Dinding Ukiran Gorga",
        category: "kerajinan",
        weight: 1500,
        photo: "gorga Batak",
        sold: 25,
        description:
          "Panel kayu berukir motif gorga, ornamen khas rumah adat Batak, dicat tiga warna tradisional: merah, putih, dan hitam. Siap gantung.",
        variants: [
          { name: "30 × 30 cm", price: 275_000, stock: 7 },
          { name: "60 × 30 cm", price: 450_000, stock: 4 },
        ],
      },
      {
        name: "Miniatur Rumah Bolon",
        category: "kerajinan",
        weight: 1200,
        photo: "Rumah Bolon",
        sold: 33,
        description: "Miniatur rumah adat Batak Toba (rumah bolon) dari kayu, lengkap dengan ukiran gorga di bagian depan. Cocok untuk pajangan atau cendera mata.",
        variants: [
          { name: "Kecil · 20 cm", price: 185_000, stock: 10 },
          { name: "Besar · 35 cm", price: 325_000, stock: 5 },
        ],
      },
      {
        name: "Tas Anyaman Pandan Motif Batak",
        category: "fashion",
        weight: 400,
        photo: "anyaman pandan",
        sold: 61,
        description: "Tas jinjing dari anyaman daun pandan dengan aksen kain ulos di bagian tali. Ringan dan kuat untuk belanja atau ke pantai.",
        variants: [
          { name: "Natural", price: 145_000, stock: 16 },
          { name: "Aksen merah", price: 155_000, stock: 9 },
        ],
      },
      {
        name: "Gantungan Kunci Gorga (isi 5)",
        category: "kerajinan",
        weight: 100,
        photo: "Batak carving souvenir",
        sold: 205,
        description: "Lima gantungan kunci kayu berukir motif gorga dengan warna berbeda. Oleh-oleh ringan untuk teman dan keluarga.",
        variants: [{ name: "Isi 5", price: 50_000, stock: 80 }],
      },
      {
        name: "Topi Ulos Bordir",
        category: "fashion",
        weight: 150,
        photo: "ulos fabric",
        sold: 44,
        description: "Topi baseball dengan aksen potongan kain ulos dan bordir tulisan Horas. Ukuran bisa diatur.",
        variants: [
          { name: "Hitam", price: 89_000, stock: 20 },
          { name: "Krem", price: 89_000, stock: 12 },
        ],
      },
    ],
  },
];

export const REVIEW_TEXTS: Record<number, string[]> = {
  5: [
    "Barangnya bagus sekali, sesuai foto. Pengiriman cepat dan dikemas rapi.",
    "Kualitas mantap, pasti beli lagi. Horas!",
    "Penjual ramah, barang sampai dengan aman. Recommended.",
    "Rasanya otentik, persis seperti yang dijual di kampung.",
  ],
  4: ["Bagus, hanya pengiriman agak lama satu hari dari perkiraan.", "Sesuai deskripsi. Kemasan bisa lebih tebal lagi."],
  3: ["Lumayan, tapi warnanya sedikit berbeda dari foto."],
};
