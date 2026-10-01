/**
 * VTSE — Add bilingual keywords (English + Hindi + Gujarati + related English)
 * to all product shortDesc fields, so that searching "badam" (Hindi for almond)
 * also returns the Almond Cutting Machine.
 *
 * HOW IT WORKS:
 *  1. Logs in to the live API as admin → obtains JWT.
 *  2. Fetches all 275 products via /api/admin/products.
 *  3. For each product, scans its name (and capacity/power for context)
 *     against the comprehensive KEYWORD_MAP below.
 *  4. Collects every matched bilingual synonym/translation that is NOT
 *     already present in the existing shortDesc.
 *  5. Appends "Also searched as: term1, term2, ..." to the shortDesc.
 *  6. PUT-updates each product via /api/admin/products (admin JWT in header).
 *  7. Logs progress + a per-product summary.
 *
 * Run with:
 *   bun run scripts/add-bilingual-keywords.ts
 *
 * Re-runnable: if a product already has an "Also searched as:" block,
 * the script merges/dedupes additional keywords into it (idempotent for the
 * same map; new keywords added to the map later will be appended).
 */
import { fetch } from "bun";

// ─────────────────────────────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────────────────────────────

// Live Cloudflare Worker API for VTSE.
const API_BASE = process.env.VTSE_API_BASE || "https://vtse-api.vtse-rjt.workers.dev";

// Admin credentials. These are also documented in /api/reset-admin on the
// worker — they are the credentials used by the site owner.
const ADMIN_EMAIL = process.env.VTSE_ADMIN_EMAIL || "navin_vtse_93726@gmail.com";
const ADMIN_PASSWORD = process.env.VTSE_ADMIN_PASSWORD || "Navin93726_0897_jp_vtse";
const ADMIN_ACCESS_CODE = process.env.VTSE_ADMIN_ACCESS_CODE || "NAVIN-PATHAK-0897-93726-VTSE";

// Set to true to log every product's matched keywords.
const VERBOSE = process.env.VERBOSE === "1";

// ─────────────────────────────────────────────────────────────────────
// KEYWORD MAP — English key (matched against product name) → array of
// bilingual synonyms: Hindi (Devanagari), Gujarati, romanized Hindi/Gujarati,
// related English terms. The map is intentionally comprehensive so that
// every commercially-relevant VTSE product type gets bilingual coverage.
// ─────────────────────────────────────────────────────────────────────

const KEYWORD_MAP: Record<string, string[]> = {
  // ── DRY FRUITS & NUTS ────────────────────────────────────────────
  almond: ["badam", "बादाम", "બદામ", "almond slicer", "almond cutter", "almond chips"],
  cashew: ["kaju", "काजू", "કજુ", "kaju katli", "cashew cutter", "cashew slicer", "kaju barfi"],
  "kaju": ["cashew", "काजू", "કજુ", "kaju katli", "kaju barfi", "cashew cutter"],
  "kaju katli": ["kaju barfi", "cashew sweet", "काजू कतली", "કજુ કટલી"],
  "kaju masti": ["kaju musti", "cashew sweet", "काजू मस्ती", "કજુ મસ્તી"],
  walnut: ["akhrot", "अखरोट", "અખરોટ"],
  pistachio: ["pista", "पिस्ता", "પિસ્તા"],
  dates: ["khajoor", "खजूर", "ખજૂર", "dry dates"],
  "dry dates": ["khajoor", "सूखी खजूर", "સૂકા ખજૂર"],
  apricot: ["khubani", "खुबानी", "ખુબાની"],
  peanut: ["moongphali", "मूंगफली", "મગફળી", "groundnut"],
  "dry fruit": ["sookha phal", "सूखा फल", "સૂકા મેવા", "dry fruits", "मेवा", "મેવો"],
  "nut roaster": ["dry fruit roaster", "नट रोस्टर", "નટ રોસ્ટર"],
  anjeer: ["fig", "अंजीर", "અંજીर"],
  coconut: ["nariyal", "नारियल", "નાળિયેરી", "khopra", "खोपरा"],

  // ── FOOD ITEMS / SWEETS / SNACKS ────────────────────────────────
  namkeen: ["नमकीन", "નમકીન", "savory snack", "farsan", "फरसाण", "ફરસાણ", "namkin"],
  bhujia: ["भुजिया", "ભુજીયા", "bikaneri bhujia"],
  sev: ["सेव", "સેવ", "sev bhujia", "सेव भुजिया"],
  khoya: ["mava", "मावा", "खोया", "ખોયા", "માવા", "khoya maker"],
  mava: ["khoya", "मावा", "માવા", "खोया"],
  mawa: ["khoya", "मावा", "માવા", "खोया"],
  chakli: ["चकली", "ચકલી", "murukku"],
  "farsi puri": ["फरसी पुरी", "ફરસી પુરી"],
  dhokla: ["ढोकला", "ઢોકળા", "dhokla steamer"],
  khaman: ["खमन", "ખમણ", "khaman dhokla"],
  chapati: ["rotli", "roti", "रोटी", "રોટલી", "फुलका", "phulka", "chapati maker"],
  roti: ["rotli", "chapati", "રોટલી", "चपाती", "roti maker"],
  dosa: ["दोसा", "દોસા", "dosa batter", "dosa maker"],
  idli: ["इडली", "ઇડલી", "idli steamer", "idli batter"],
  besan: ["चना बेसन", "ચણા બેસન", "gram flour"],
  ghee: ["घी", "ઘી", "clarified butter"],
  jaggery: ["gud", "गुड़", "ગોળ"],
  gud: ["jaggery", "गुड़", "ગોળ"],
  halwa: ["हलवा", "હલવો", "halwa maker"],
  laddu: ["ladoo", "लड्डू", "લાડુ"],
  barfi: ["बर्फी", "બરફી", "burfi"],
  katli: ["कतली", "કટલી"],
  papad: ["पापड", "પાપડ", "papad maker"],
  samosa: ["समोसा", "સમોસા", "samosa maker"],
  fafda: ["फाफडा", "ફાફડા", "fafda maker"],
  chorafali: ["चोराफली", "ચોરાફળી"],
  mattho: ["मथ्ठो", "મથ્ઠો", "mattha"],
  shrikhand: ["श्रीखंड", "શ્રીખંડ"],
  chhas: ["छाछ", "છાશ", "buttermilk"],
  pani: ["पानी", "પાણી", "water"],
  pav: ["पाव", "પાવ", "pav maker"],
  mango: ["aam", "आम", "કેરી", "aam papad"],
  aam: ["mango", "आम", "કેરી"],
  guava: ["amrood", "अमरूद", "જામફળ"],
  papaya: ["papita", "पपीता", "પપૈયા"],
  milk: ["doodh", "दूध", "દૂધ"],
  dairy: ["डेयरी", "ડેરી", "milk product"],
  batter: ["बैटर", "બેટર", "idli dosa batter"],

  // ── SPICES & MASALA ─────────────────────────────────────────────
  masala: ["मसाला", "મસાલો", "spice", "spices", "ground masala", "मसाले"],
  turmeric: ["haldi", "हल्दी", "હળદર"],
  coriander: ["dhania", "धनिया", "ધનિયા"],
  cumin: ["jeera", "जीरा", "જીરું"],
  pepper: ["kalimirch", "कालीमिर्च", "મરી"],
  chilli: ["mirch", "मिर्च", "મરચા"],
  "garam masala": ["गरम मसाला", "ગરમ મસાલો"],

  // ── VEGETABLES ──────────────────────────────────────────────────
  vegetable: ["sabzi", "सब्जी", "શાકભાજી", "veg", "भाजी"],
  onion: ["pyaaz", "प्याज", "ડુંગળી"],
  potato: ["aloo", "आलू", "બટાકા"],
  tomato: ["tamatar", "टमाटर", "ટમેટા"],
  carrot: ["gajar", "गाजर", "ગાજર"],
  cabbage: ["patta gobi", "पत्ता गोभी", "કોબી"],

  // ── EQUIPMENT TYPES ─────────────────────────────────────────────
  fryer: ["karahi", "कड़ाही", "કડાઈ", "frying", "deep fry", "तलने वाली मशीन", "fryer machine"],
  "frying pan": ["kadai", "कड़ाही", "કડાઈ", "karahi"],
  mixer: ["मिक्सर", "મિક્સર", "grinder", "मिक्सिंग", "mixing machine"],
  grinder: ["पीसने वाली मशीन", "પીસવાની મશીન", "pulverizer", "crusher"],
  "wet grinder": ["गीली पीसने वाली मशीन", "ભીની પીસવાની મશીન"],
  blender: ["ब्लेंडर", "બ્લેન્ડર", "ribbon mixer", "powder mixer"],
  cooker: ["प्रेशर कुकर", "પ્રેશર કૂકર", "cooking kettle", "boiler"],
  steamer: ["स्टीमर", "સ્ટીમર", "idli steamer", "dhokla steamer"],
  tandoor: ["तंदूर", "તંદૂર", "clay oven", "tandoori"],
  oven: ["ओवन", "ઓવન", "baking", "baker"],
  "cooking range": ["कुकिंग रेंज", "કુકિંગ રેંજ", "gas stove", "burner"],
  "gas range": ["कुकिंग रेंज", "કુકિંગ રેંજ", "gas stove", "burner"],
  "display counter": ["डिस्प्ले काउंटर", "ડિસ્પ્લે કાઉન્ટર", "showcase"],
  refrigerator: ["फ्रिज", "ફ્રીજ", "cooler", "chiller", "freezer"],
  juicer: ["जूसर", "જ્યુસર", "juice extractor"],
  sugarcane: ["गन्ना", "શેરડી", "ganna", "sugarcane crusher"],
  "potato peeler": ["आलू छीलने वाली मशीन", "બટાકા છાલવાની મશીન"],
  peeler: ["छीलने वाली मशीन", "છાલવાની મશીન", "peeling machine"],
  "vegetable cutter": ["सब्जी काटने वाली मशीन", "શાકભાજી કાપવાની મશીન"],
  cutter: ["काटने वाली मशीन", "કાપવાની મશીન", "cutting machine"],
  slicer: ["स्लाइसर", "સ્લાઇસર", "slicing machine"],
  chopper: ["चोपर", "ચોપર", "chopping machine"],
  shredder: ["श्रेडर", "શ્રેડર", "shredding machine"],
  grater: ["ग्रेटर", "ગ્રેટર", "grating machine"],
  "dough mixer": ["आटा गूंथने वाली मशीन", "લોટ ગાળવાની મશીન", "atta kneader"],
  "dough kneader": ["आटा गूंथने वाली मशीन", "લોટ ગાળવાની મશીન", "dough kneading machine"],
  kneader: ["आटा गूंथने वाली मशीन", "લોટ ગાળવાની મશીન"],
  "namkeen machine": ["नमकीन मशीन", "નમકીન મશીન", "farsan machine", "sev machine"],
  pulverizer: ["पल्वराइजर", "પલ્વરાઇઝર", "masala grinder", "spice grinder"],
  "ribbon blender": ["रिबन ब्लेंडर", "રિબન બ્લેન્ડર", "powder blender", "powder mixer", "ribbon mixer"],
  "ribbon mixer": ["रिबन मिक्सर", "રિબન મિક્સર", "powder blender", "ribbon blender"],
  "cooking kettle": ["कुकिंग केटल", "કુકિંગ કેટલ", "jacketed kettle", "boiling pan", "kettle"],
  "jacketed kettle": ["कुकिंग केटल", "કુકિંગ કેટલ", "cooking kettle", "boiling pan"],
  planetary: ["प्लैनेटरी मिक्सर", "પ્લેનેટરી મિક્સર", "planetary mixer"],
  stirrer: ["स्टिरर", "સ્ટિરર", "चर्नर", "ચર્નર", "liquid stirrer"],
  churner: ["चर्नर", "ચર્નર", "बटर मिल्क चर्नर", "છાશ ચર્નર"],
  roaster: ["रोस्टर", "રોસ્ટર", "roasting machine"],
  "dining table": ["डाइनिंग टेबल", "ડાઇનિંગ ટેબલ", "dining table"],
  "cooking stove": ["कुकिंग स्टोव", "કુકિંગ સ્ટોવ", "gas stove"],
  "pressure cooker": ["प्रेशर कुकर", "પ્રેશર કૂકર", "industrial cooker"],
  "deck oven": ["डेक ओवन", "ડેક ઓવન", "bakery oven"],
  "pressure": ["दबाव", "દબાણ"],
  steaming: ["भाप", "વરાળ"],
  washing: ["धुलाई", "ધોવાની"],
  washer: ["धोने वाली मशीन", "ધોવાની મશીન"],
  "waste bin": ["डस्टबिन", "ડસ્ટબિન", "dustbin"],
  dustbin: ["डस्टबिन", "ડસ્ટબિન", "waste bin"],
  "warm pot": ["वार्म पॉट", "વોર્મ પોટ", "food warmer", "hot pot"],
  warmer: ["वार्मर", "વોર્મર", "food warmer"],
  "food container": ["फूड कंटेनर", "ફૂડ કન્ટેનર", "insulated container"],
  trolley: ["ट्रॉली", "ટ્રોલી", "trolley cart"],
  rack: ["रैक", "રેક", "shelf rack"],
  shelf: ["शेल्फ", "શેલ્ફ", "undershelf"],
  sink: ["सिंक", "સિંક", "wash sink"],
  table: ["टेबल", "ટેબલ", "working table"],
  counter: ["काउंटर", "કાઉન્ટર"],
  vibro: ["वाइब्रो", "વાઇબ્રો", "vibro sifter"],
  "vibro shifter": ["वाइब्रो शिफ्टर", "વાઇબ્રો શિફ્ટર", "vibro sifter", "sifter machine"],
  "vibro sifter": ["वाइब्रो सिफ्टर", "વાઇબ્રો સિફ્ટર", "vibro shifter"],
  sifter: ["सिफ्टर", "સિફ્ટર", "siever"],
  shifter: ["शिफ्टर", "શિફ્ટર", "sifter"],
  crusher: ["क्रशर", "ક્રશર", "crushing machine"],
  pulper: ["पल्पर", "પલ્પર", "pulp machine"],
  mill: ["मिल", "મિલ", "grinding mill"],
  press: ["प्रेस", "પ્રેસ", "pressing machine"],
  "steam cooker": ["स्टीम कुकर", "સ્ટીમ કૂકર", "steam cooking machine"],
  generator: ["जेनरेटर", "જનરેટર"],
  "ozone generator": ["ओजोन जेनरेटर", "ઓઝોન જનરેટર"],

  // ── MATERIALS & SPECS ──────────────────────────────────────────
  "stainless steel": ["स्टेनलेस स्टील", "ss 304", "food grade steel", "stainless"],
  "ss 304": ["stainless steel 304", "food grade", "hygienic", "स्टेनलेस स्टील 304"],
  ss304: ["stainless steel 304", "food grade", "hygienic"],
  "heavy duty": ["हेवी ड्यूटी", "હેવી ડ્યુટી", "industrial grade", "मजबूत"],
  "food grade": ["फूड ग्रेड", "ફૂડ ગ્રેડ", "hygienic steel"],
  tilting: ["टिल्टिंग", "ટિલ્ટિંગ", "tiltable"],
  insulated: ["इंसुलेटेड", "ઇન્સ્યુલેટેડ"],
  "double jacket": ["डबल जैकेट", "ડબલ જેકેટ", "jacketed"],
  jacketed: ["जैकेटेड", "જેકેટેડ", "double jacket"],
  "thermic oil": ["थर्मिक ऑयल", "થર્મિક ઓઇલ"],
  lpg: ["एलपीजी", "એલપીજી"],
  png: ["पीएनजी", "પીએનજી"],
  "electric": ["इलेक्ट्रिक", "ઇલેક્ટ્રિક"],
  "automatic": ["ऑटोमैटिक", "ઓટોમેટિક"],
  "manual": ["मैनुअल", "મેન્યુઅલ"],
  "copper motor": ["कॉपर मोटर", "કોપર મોટર"],

  // ── BUSINESS TERMS ──────────────────────────────────────────────
  commercial: ["व्यावसायिक", "વ્યાવસાયિક", "industrial", "heavy duty"],
  industrial: ["औद्योगिक", "ઔદ્યોગિક", "factory", "large scale"],
  hotel: ["होटल", "હોટેલ", "restaurant", "catering"],
  restaurant: ["रेस्टोरेंट", "રેસ્ટોરન્ટ", "hotel", "dining"],
  catering: ["केटरिंग", "કેટરિંગ", "event catering", "bulk cooking"],
  bakery: ["बेकरी", "બેકરી", "baking"],
  "sweet shop": ["मिठाई दुकान", "મિઠાઈ ની દુકાન", "halwai"],
  factory: ["कारखाना", "કારખાનું", "manufacturing", "production"],
  canteen: ["कैंटीन", "કેન્ટીન"],
  "bulk cooking": ["बल्क कुकिंग", "બલ્ક કુકિંગ"],
};

// Keys sorted longest-first, so "dry fruit" matches before "fruit", "potato
// peeler" matches before "potato" / "peeler", etc.
const SORTED_KEYS = Object.keys(KEYWORD_MAP).sort((a, b) => b.length - a.length);

// Quick lowercase set of every synonym we'll ever append — used to ensure we
// never duplicate the product's own name component as a "synonym".
const ALL_SYNONYMS = new Set<string>();
for (const arr of Object.values(KEYWORD_MAP)) for (const s of arr) ALL_SYNONYMS.add(s.toLowerCase());

// ─────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
  model?: string;
  shortDesc?: string;
  capacity?: string;
  power?: string;
  [k: string]: any;
}

/** Normalize text for keyword matching: lowercase + collapse spaces. */
function normalize(s: string): string {
  return (s || "")
    .toLowerCase()
    .replace(/[–—-]/g, " ")
    .replace(/[^a-z0-9\u0900-\u097f\u0a80-\u0aff\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Match a keyword against text with word-boundary awareness. */
function matchesKeyword(text: string, key: string): boolean {
  const k = key.toLowerCase();
  // Multi-word key: simple includes
  if (k.includes(" ")) return text.includes(k);
  // Single-word key: word-boundary check (avoid matching "sev" inside "seventy")
  const re = new RegExp(`(?:^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:[^a-z0-9]|$)`);
  return re.test(text);
}

/** Compute the bilingual keywords to append for a given product. */
function computeKeywords(p: Product): string[] {
  const haystackParts = [p.name || "", p.model || "", p.capacity || "", p.power || ""];
  const haystack = normalize(haystackParts.join(" "));

  const collected: string[] = [];
  const seen = new Set<string>();
  const alreadyInHaystack = new Set(haystack.split(" ").filter(Boolean));

  for (const key of SORTED_KEYS) {
    if (matchesKeyword(haystack, key)) {
      for (const syn of KEYWORD_MAP[key]) {
        const synL = syn.toLowerCase().trim();
        if (!synL) continue;
        // Skip synonyms that are already words in the product's name/specs
        if (alreadyInHaystack.has(synL)) continue;
        if (seen.has(synL)) continue;
        seen.add(synL);
        collected.push(syn);
      }
    }
  }
  return collected;
}

/** Strip any prior "Also searched as:" block from an existing shortDesc
 *  so that re-runs always produce a clean, deduplicated block. */
function stripExistingSearchBlock(shortDesc: string): string {
  if (!shortDesc) return "";
  // Remove a trailing "Also searched as: …" block (including the leading
  // blank lines). The block is matched non-greedily up to end-of-string.
  return shortDesc
    .replace(/\s*\n*\s*Also searched as:[\s\S]*$/i, "")
    .replace(/\s+$/, "")
    .trim();
}

/** Build the final shortDesc by appending the bilingual keywords block. */
function buildShortDesc(originalShortDesc: string, keywords: string[]): string {
  const base = stripExistingSearchBlock(originalShortDesc || "");
  if (keywords.length === 0) return base;
  const joined = keywords.join(", ");
  return `${base}\n\nAlso searched as: ${joined}`;
}

// ─────────────────────────────────────────────────────────────────────
// API CLIENT
// ─────────────────────────────────────────────────────────────────────

async function adminLogin(): Promise<string> {
  const res = await fetch(`${API_BASE}/api/admin/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      accessCode: ADMIN_ACCESS_CODE,
    }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`admin login failed (${res.status}): ${txt}`);
  }
  const data = await res.json();
  if (!data?.token) throw new Error(`admin login: no token in response: ${JSON.stringify(data)}`);
  return data.token as string;
}

async function fetchAllProducts(token: string): Promise<Product[]> {
  const res = await fetch(`${API_BASE}/api/admin/products`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`fetch products failed (${res.status}): ${txt}`);
  }
  const data = (await res.json()) as Product[];
  return data;
}

async function updateProductShortDesc(token: string, p: Product, newShortDesc: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/admin/products`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ id: p.id, shortDesc: newShortDesc }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`update product ${p.id} failed (${res.status}): ${txt}`);
  }
}

// ─────────────────────────────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────────────────────────────

async function main() {
  const onlyId = process.env.ONLY; // optional: only update one product by id
  const dryRun = process.env.DRY_RUN === "1";

  console.log(`▶ VTSE bilingual-keywords script`);
  console.log(`  API base: ${API_BASE}`);
  console.log(`  Dry run:  ${dryRun ? "YES (no PUTs)" : "no — will write"}`);
  console.log();

  console.log(`▶ Logging in as ${ADMIN_EMAIL} …`);
  const token = await adminLogin();
  console.log(`  ✓ token acquired (length ${token.length})`);
  console.log();

  console.log(`▶ Fetching all products …`);
  const products = await fetchAllProducts(token);
  console.log(`  ✓ ${products.length} products`);
  console.log();

  let updated = 0;
  let skipped = 0;
  let failed = 0;
  let totalKeywords = 0;

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    if (onlyId && p.id !== onlyId) continue;

    const kws = computeKeywords(p);
    const newShort = buildShortDesc(p.shortDesc || "", kws);

    if (newShort === (p.shortDesc || "").trim()) {
      skipped++;
      if (VERBOSE) console.log(`  [${i + 1}/${products.length}] ${p.id} — no change`);
      continue;
    }

    totalKeywords += kws.length;

    if (dryRun) {
      updated++;
      console.log(
        `  [${i + 1}/${products.length}] (dry-run) ${p.id} | ${p.name.slice(0, 70)}\n` +
          `    + ${kws.length} keywords: ${kws.slice(0, 12).join(", ")}${kws.length > 12 ? "…" : ""}`
      );
      continue;
    }

    try {
      await updateProductShortDesc(token, p, newShort);
      updated++;
      if (VERBOSE || kws.length > 0) {
        console.log(
          `  [${i + 1}/${products.length}] ✓ ${p.id} | ${p.name.slice(0, 70)}\n` +
            `    + ${kws.length} keywords: ${kws.slice(0, 12).join(", ")}${kws.length > 12 ? "…" : ""}`
        );
      }
    } catch (e: any) {
      failed++;
      console.error(`  [${i + 1}/${products.length}] ✗ ${p.id} FAILED: ${e?.message || e}`);
    }
  }

  console.log();
  console.log(`═══════════════════════════════════════════════════════`);
  console.log(`✓ Done. Updated: ${updated} | Skipped (no change): ${skipped} | Failed: ${failed}`);
  console.log(`  Total bilingual keywords appended: ${totalKeywords}`);
  if (dryRun) console.log(`  (dry-run — no actual writes were performed)`);
  console.log(`═══════════════════════════════════════════════════════`);
}

main().catch((e) => {
  console.error("FATAL:", e?.stack || e);
  process.exit(1);
});
