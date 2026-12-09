/**
 * File ini dibuat untuk: Mendefinisikan 6 kategori resmi menu Warkop NR serta pemetaan kategori dari data menu.
 * Hubungan modul: Digunakan oleh MenuSearch (POS), MenuManager, MenuFormModal, dan Server Action createMenuAction/updateMenuAction.
 */

export const POS_CATEGORIES = [
  { id: "minuman_es", name: "Minuman Es", label: "Minuman Es", icon: "ice", description: "Minuman dingin & es segar" },
  { id: "kopi", name: "Kopi", label: "Kopi", icon: "coffee", description: "Kopi racik, robusta & arabica" },
  { id: "minuman_panas", name: "Minuman Panas", label: "Minuman Panas", icon: "flame", description: "Wedang, teh & susu hangat" },
  { id: "nasi", name: "Nasi", label: "Nasi", icon: "utensils", description: "Aneka hidangan nasi & sambel" },
  { id: "mie", name: "Mie", label: "Mie", icon: "bowl", description: "Mie instan rebus, goreng & nyemek" },
  { id: "snack", name: "Snack", label: "Snack", icon: "cookie", description: "Camilan, gorengan & platter" },
];

/**
 * Pemetaan deterministic UUID menu ke kategori resmi untuk seluruh 60 menu di database.
 * Menjamin disambiguasi 100% akurat untuk menu dengan nama serupa (seperti Dancow Es vs Panas).
 */
export const MENU_ID_TO_CATEGORY = {
  // Minuman Es (21 items)
  "b7a87d2a-250e-58c7-9e6f-9e0aedc4fbcb": "minuman_es", // Dancow (Es)
  "a8454406-88c9-5f50-8f44-16e8ced955dc": "minuman_es", // Es Sari Ketan Hitam
  "4f0ea390-c009-59f0-ada0-2372421b2ba4": "minuman_es", // Es Sari Ketan Hitam Susu
  "8a9f6bcc-51c6-5732-b34a-ec27a73a698b": "minuman_es", // Es Susu Tape
  "5dbce93c-438d-5d44-8873-058ef842305f": "minuman_es", // Teh NR
  "74c22786-b3a6-5c0e-a84c-bf53fdd0d418": "minuman_es", // Maxtea Tarik
  "748ec7a5-5305-5338-8f51-b9840a38cd68": "minuman_es", // Lemon Tea
  "00b428e9-be39-51e8-b310-68c2bc2cdfb0": "minuman_es", // Extra Joss
  "d9acec21-8ac3-5487-87c7-41bf61cd2f93": "minuman_es", // Joshua
  "066f6bac-9dc6-50cd-954e-41603dad67bd": "minuman_es", // Kuku Bima
  "dc5f871a-0e3e-5557-9129-d133cc6fbffd": "minuman_es", // Kuku Bima Susu
  "ffb56e21-b297-594b-a705-a12ab3e63231": "minuman_es", // Good Day Freeze
  "8ff3b3b9-e286-59af-bc2a-9776f1e60a9e": "minuman_es", // Good Day Cappuccino
  "9018e9ba-95d3-5789-ba12-fcd2bb869e84": "minuman_es", // Chocolatos
  "d07b0d3e-640d-59be-8c90-19d87a75a79a": "minuman_es", // Beng-Beng
  "9939143a-00ad-5dac-ae5b-236df379ac53": "minuman_es", // Hi-Lo
  "0c301bfd-eb8b-5b93-a5ad-92b157506619": "minuman_es", // Indomilk (Es)
  "c514a1c1-f06a-5e8c-b5f4-e45ecf339585": "minuman_es", // Milo Susu
  "72ae0bfc-f2e0-5bb5-b79a-05501787aa70": "minuman_es", // Milo
  "7317332a-67fd-56d9-9ae7-5985e27b9398": "minuman_es", // Nutrisari
  "8956d536-0204-5ad2-aba4-66bb483c0bc6": "minuman_es", // Soda Gembira

  // Kopi (9 items)
  "189b1575-a643-589d-b0c8-a0eb1438703c": "kopi", // Arabica NR
  "e93cb040-03d8-51af-977d-fa741c621623": "kopi", // Robusta NR
  "dcb78aa1-e15b-50ba-8b6c-a1cb76a67a97": "kopi", // Bronto
  "e10bee41-2d13-512f-86d9-fac8eb97aeb0": "kopi", // Kopi Aren Susu
  "cef6cf84-fdd7-528a-973f-330cfbf03c61": "kopi", // Ijo Waris
  "0e95bcb6-ef0c-57db-b448-afad88d7b477": "kopi", // Ijo Susu Waris
  "7777ab18-063e-5c2d-a52b-7a024b0592cf": "kopi", // Kopi Coklat
  "9df22561-4db7-51a3-8628-fcc75eb2eb3e": "kopi", // Bronto Susu
  "81a5c7ee-52f4-5d5c-83c7-93895ef59ffc": "kopi", // Sasetan

  // Minuman Panas (8 items)
  "beb7b0d5-262c-556a-bc59-1190bff61304": "minuman_panas", // Jahe
  "c1c938e1-8f2c-52da-97a5-ec8871a3aac5": "minuman_panas", // Jahe Susu
  "0f0650a6-a829-5bb3-9a4e-15c40cacca41": "minuman_panas", // Kopi Jahe
  "a365f387-7368-5290-a222-de8a32540ae7": "minuman_panas", // Teh
  "38878d84-d586-5857-81e5-206217cf8f3f": "minuman_panas", // Teh Susu
  "f768e0f0-f457-5e20-8f55-fbc2e3055294": "minuman_panas", // Teh Jahe
  "e11a4d2f-e2da-57b0-8613-b384b9ba398c": "minuman_panas", // Dancow (Panas)
  "78065182-c2cd-5589-b301-1ec64b738272": "minuman_panas", // Indomilk (Panas)

  // Nasi (7 items)
  "67f5bb20-bbe9-50b0-b74b-f5e5bdd6500d": "nasi", // Nasi Telor
  "04ea2c6f-235d-5efc-a9df-e6ad819d2bd1": "nasi", // Nasi Sambel Ayam Suwir
  "9334afb4-1bea-5f16-945d-34448f6e1a0e": "nasi", // Nasi Sambel Pelo Ati
  "bff66a7e-f8ca-531b-b6a6-1120c049b20e": "nasi", // Nasi Sambel Usus
  "64fcd62a-53cc-5a1c-8836-1eb3e8800385": "nasi", // Nasi Telor Sosis
  "49863aa7-ed71-509a-80ec-b329a94eea3d": "nasi", // Nasi Sambel Mix 2
  "0aff47f6-2f31-5566-93c8-0b4060e96b39": "nasi", // Nasi Sambel Mix 3

  // Mie (7 items)
  "36e9b7ad-2038-5783-acf5-280ab316d4e6": "mie", // Mie Rebus
  "eecaf30a-54b7-5fed-8d2b-e994f38241bb": "mie", // Mie Goreng
  "77cf6a2a-51b0-5558-a6d1-fc0bc2f5b78f": "mie", // Mie Nyemek
  "35c939b8-638d-5d46-ab19-d3d09c9c3add": "mie", // Mie Rebus Dobel
  "87146576-1d67-5d8c-a891-76bb5a56f87f": "mie", // Mie Goreng Dobel
  "7175a91b-31b2-5756-a377-38060639f799": "mie", // Mie Alloy (Goreng + Rebus)
  "e7ed44d8-981b-5fd7-a03d-222f6b3b36f9": "mie", // Telor

  // Snack (4 items)
  "291b9fc2-0955-5675-8923-c20d497e3256": "snack", // Kentang Goreng
  "984abb5c-4faf-51aa-98a1-5c4a536d0072": "snack", // Sosis
  "9339fc59-df79-5eec-b138-36f4cb222450": "snack", // Nugget
  "f2c4dde8-fdcb-5dbc-a541-83277b3cf57b": "snack", // Mix Platter

  // 4 Menu Legacy (dipertahankan kompatibilitasnya)
  "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa": "kopi", // Kopi Hitam
  "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb": "minuman_es", // Es Teh
  "cccccccc-cccc-cccc-cccc-cccccccccccc": "kopi", // Menu Nonaktif
  "dddddddd-dddd-dddd-dddd-dddddddddddd": "kopi", // Kopi Langka
};

/**
 * Fallback mapping berdasarkan nama menu untuk testing atau item baru
 */
export const MENU_NAME_TO_CATEGORY = {
  // Minuman Es
  "es susu tape": "minuman_es",
  "es sari ketan hitam": "minuman_es",
  "es sari ketan hitam susu": "minuman_es",
  "teh nr": "minuman_es",
  "maxtea tarik": "minuman_es",
  "lemon tea": "minuman_es",
  "extra joss": "minuman_es",
  "joshua": "minuman_es",
  "kuku bima": "minuman_es",
  "kuku bima susu": "minuman_es",
  "good day freeze": "minuman_es",
  "good day cappuccino": "minuman_es",
  "chocolatos": "minuman_es",
  "beng-beng": "minuman_es",
  "hi-lo": "minuman_es",
  "milo susu": "minuman_es",
  "milo": "minuman_es",
  "nutrisari": "minuman_es",
  "soda gembira": "minuman_es",
  "es teh": "minuman_es",

  // Kopi
  "arabica nr": "kopi",
  "robusta nr": "kopi",
  "bronto": "kopi",
  "kopi aren susu": "kopi",
  "ijo waris": "kopi",
  "ijo susu waris": "kopi",
  "kopi coklat": "kopi",
  "bronto susu": "kopi",
  "sasetan": "kopi",
  "kopi hitam": "kopi",
  "kopi langka": "kopi",

  // Minuman Panas
  "jahe": "minuman_panas",
  "jahe susu": "minuman_panas",
  "kopi jahe": "minuman_panas",
  "teh": "minuman_panas",
  "teh susu": "minuman_panas",
  "teh jahe": "minuman_panas",

  // Nasi
  "nasi telor": "nasi",
  "nasi sambel ayam suwir": "nasi",
  "nasi sambel pelo ati": "nasi",
  "nasi sambel usus": "nasi",
  "nasi telor sosis": "nasi",
  "nasi sambel mix 2": "nasi",
  "nasi sambel mix 3": "nasi",

  // Mie
  "mie rebus": "mie",
  "mie goreng": "mie",
  "mie nyemek": "mie",
  "mie rebus dobel": "mie",
  "mie goreng dobel": "mie",
  "mie alloy (goreng + rebus)": "mie",
  "telor": "mie",

  // Snack
  "kentang goreng": "snack",
  "sosis": "snack",
  "nugget": "snack",
  "mix platter": "snack",
};

/**
 * Mengambil kategori ID dari objek menu
 * @param {Object} menu - Menu object ({ id, name, ... })
 * @returns {string} Category ID ('minuman_es' | 'kopi' | 'minuman_panas' | 'nasi' | 'mie' | 'snack')
 */
export function getMenuCategory(menu) {
  if (!menu) return "minuman_es";

  // 1. Prioritaskan kolom category resmi dari database
  if (menu.category && POS_CATEGORIES.some((c) => c.id === menu.category)) {
    return menu.category;
  }

  // 2. Fallback deterministik lewat UUID menu
  if (menu.id && MENU_ID_TO_CATEGORY[menu.id]) {
    return MENU_ID_TO_CATEGORY[menu.id];
  }

  // 2. Cek lewat normalisasi nama
  if (menu.name) {
    const cleanName = menu.name.trim().toLowerCase();
    if (MENU_NAME_TO_CATEGORY[cleanName]) {
      return MENU_NAME_TO_CATEGORY[cleanName];
    }

    if (cleanName.includes("kopi") || cleanName.includes("robusta") || cleanName.includes("arabica")) {
      return "kopi";
    }
    if (cleanName.includes("es ") || cleanName.includes("susu tape") || cleanName.includes("dingin")) {
      return "minuman_es";
    }
    if (cleanName.includes("panas") || cleanName.includes("jahe") || cleanName.includes("hangat")) {
      return "minuman_panas";
    }
    if (cleanName.includes("nasi")) {
      return "nasi";
    }
    if (cleanName.includes("mie") || cleanName.includes("indomie")) {
      return "mie";
    }
  }

  // Fallback default
  return "snack";
}
