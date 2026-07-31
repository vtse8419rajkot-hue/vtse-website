// Kitchen terms mapping (Indian → Product keywords) — multi-language
export const KITCHEN_TERMS: Record<string, string> = {
  // English
  samosa: "fryer", kachori: "fryer", namkeen: "extruder", sev: "extruder",
  bhujia: "extruder", gathiya: "extruder", farsan: "extruder",
  khoya: "kettle", mava: "kettle", mawa: "kettle",
  dosa: "tawa", chapati: "dough", roti: "tandoor",
  sweet: "kettle", snack: "fryer", curry: "kettle", soup: "kettle",
  sauce: "kettle", juice: "juicer", dough: "mixer", kneader: "mixer",
  vegetable: "cutter", chopper: "cutter", cooking: "kettle", range: "range",
  frying: "fryer", fryer: "fryer", kettle: "kettle", roasting: "roaster",
  roast: "roaster", pizza: "oven", refrigerator: "refrigerator",
  fridge: "refrigerator", chiller: "refrigerator", sink: "sink",
  table: "table", work: "table", tandoor: "tandoor", naan: "tandoor",
  catering: "range", fafda: "fafda", puri: "puri", ladoo: "ladoo",
  shrikhand: "shrikhand", coconut: "scrapper", potato: "peeler",
  chips: "chips", grinding: "grinder", mixer: "mixer", blending: "blender",
  ribbon: "blender", spice: "grinder", wet: "grinder", popcorn: "popcorn",
  toaster: "toaster", oven: "oven", cooler: "cooler", blast: "chiller",
  trolley: "trolley", rack: "rack", drainage: "drainage", grill: "grill",
  bain: "bain", warmer: "bain", dish: "bain",
  atta: "mixer", aloo: "peeler", pyaj: "cutter", onion: "cutter",
  masala: "grinder", mirch: "grinder", sugarcane: "juicer", ganna: "juicer",
  ice: "freezer", cold: "refrigerator", freeze: "freezer",
  milk: "kettle", doodh: "kettle", coffee: "blender", shake: "blender",
  mithai: "display", cake: "oven", bread: "oven", biscuit: "oven",

  // Hindi (Devanagari)
  "नमकीन": "extruder", "नामकीन": "extruder", "सेव": "extruder", "भुजिया": "extruder",
  "फ्रायर": "fryer", "तंदूर": "tandoor", "नान": "tandoor", "रोटी": "tandoor",
  "मिक्सर": "mixer", "आटा": "mixer", "जूस": "juicer", "गन्ना": "juicer",
  "मसाला": "grinder", "मिर्च": "grinder", "केटल": "kettle", "दूध": "kettle",
  "खोया": "kettle", "मावा": "kettle", "आलू": "peeler", "प्याज": "cutter",
  "टमाटर": "cutter", "केक": "oven", "ब्रेड": "oven", "बिस्कुट": "oven",
  "कॉफी": "blender", "शेक": "blender", "मिठाई": "display", "फ्रिज": "refrigerator",
  "बर्फ": "freezer", "सब्जी": "cutter", "मिक्सिंग": "mixer",
  "सैंडविच": "oven", "बर्गर": "oven", "पिज्जा": "oven",

  // Gujarati
  "નમકીન": "extruder", "નામકીન": "extruder", "સેવ": "extruder", "ભુજિયા": "extruder",
  "ફ્રાયર": "fryer", "તંદૂર": "tandoor", "નાન": "tandoor", "રોટલી": "tandoor",
  "મિક્સર": "mixer", "આટો": "mixer", "જ્યુસ": "juicer", "ગાના": "juicer",
  "મસાલા": "grinder", "મરચું": "grinder", "કેટલ": "kettle", "દૂધ": "kettle",
  "ખોયા": "kettle", "માવો": "kettle", "બટાકા": "peeler", "ડુંગળી": "cutter",
  "ટમેટા": "cutter", "કેક": "oven", "બ્રેડ": "oven", "બિસ્કિટ": "oven",
  "કોફી": "blender", "શેક": "blender", "મિઠાઈ": "display", "ફ્રિજ": "refrigerator",
  "બરફ": "freezer", "શાક": "cutter", "સંડવીચ": "oven", "પિઝ્ઝા": "oven",
  "ફાફડા": "fryer", "પુરી": "fryer", "લાડુ": "kettle", "શ્રીખંડ": "mixer",
  "નારિયેળ": "cutter", "દહીં": "mixer",

  // Marathi
  "नमकीन": "extruder", "फ्रायर": "fryer", "तंदूर": "tandoor", "मिक्सर": "mixer",

  // Tamil
  "நம்கீன்": "extruder", "பிரையர்": "fryer", "டண்டூர்": "tandoor",

  // Telugu
  "నమ్కీన్": "extruder", "ఫ్రైయర్": "fryer",

  // Bengali
  "নমকীন": "extruder", "ফ্রায়ার": "fryer",

  // Punjabi
  "ਨਮਕੀਨ": "extruder", "ਫ੍ਰਾਇਰ": "fryer",
};

// Detect language from message — supports 22+ Indian languages
export function detectLanguage(message: string): string {
  // Gujarati: U+0A80–U+0AFF
  if (/[\u0A80-\u0AFF]/.test(message)) return "gujarati";
  // Hindi/Devanagari (also Marathi, Nepali, Sanskrit): U+0900–U+097F
  if (/[\u0900-\u097F]/.test(message)) return "hindi";
  // Bengali/Assamese: U+0980–U+09FF
  if (/[\u0980-\u09FF]/.test(message)) return "bengali";
  // Punjabi/Gurmukhi: U+0A00–U+0A7F
  if (/[\u0A00-\u0A7F]/.test(message)) return "punjabi";
  // Tamil: U+0B80–U+0BFF
  if (/[\u0B80-\u0BFF]/.test(message)) return "tamil";
  // Telugu: U+0C00–U+0C7F
  if (/[\u0C00-\u0C7F]/.test(message)) return "telugu";
  // Kannada: U+0C80–U+0CFF
  if (/[\u0C80-\u0CFF]/.test(message)) return "kannada";
  // Malayalam: U+0D00–U+0D7F
  if (/[\u0D00-\u0D7F]/.test(message)) return "malayalam";
  // Odia: U+0B00–U+0B7F
  if (/[\u0B00-\u0B7F]/.test(message)) return "odia";
  // Urdu/Arabic: U+0600–U+06FF
  if (/[\u0600-\u06FF]/.test(message)) return "urdu";
  return "english";
}

// Language name for system prompt
export function getLanguageName(lang: string): string {
  const names: Record<string, string> = {
    gujarati: "Gujarati",
    hindi: "Hindi",
    bengali: "Bengali",
    punjabi: "Punjabi",
    tamil: "Tamil",
    telugu: "Telugu",
    kannada: "Kannada",
    malayalam: "Malayalam",
    odia: "Odia",
    urdu: "Urdu",
    english: "English",
  };
  return names[lang] || "English";
}

// Language-aware greeting
export function getGreeting(lang: string): string {
  const greetings: Record<string, string> = {
    gujarati: "નમસ્તે",
    hindi: "नमस्ते",
    bengali: "নমস্কার",
    punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ",
    tamil: "வணக்கம்",
    telugu: "నమస్తే",
    kannada: "ನಮಸ್ಕಾರ",
    malayalam: "നമസ്കാരം",
    odia: "ନମସ୍କାର",
    urdu: "السلام علیکم",
    english: "Namaste",
  };
  return greetings[lang] || "Namaste";
}
