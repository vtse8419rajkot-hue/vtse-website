// VTSE shared constants

export const VTSE = {
  name: "Vishvakarma Techno Steel Equipments",
  shortName: "VTSE",
  tagline: "Crafting Steel, Building Trust",
  phone: "+91 99985 28142",
  phoneRaw: "919998528142",
  whatsapp: "https://wa.me/919998528142",
  email: "sales@vtse.in",
  address: "Rajkot, Gujarat, India",
  hours: "Mon - Sat: 9 AM - 7 PM",
  mapsUrl: "https://maps.app.goo.gl/9ZP2ibE58mHTyNGL6",
  mapEmbed:
    "https://www.google.com/maps?q=22.461283,70.9038631&z=15&output=embed",
  coords: { lat: 22.461283, lng: 70.9038631 },
  logo: "/vtse-logo-opt.png",
  established: 2000,
  isoCert: "ISO 9001:2015",
} as const;

export const SOCIALS = [
  { platform: "Instagram", url: "https://www.instagram.com/vishvakarma_techno_steel_india", icon: "Instagram", color: "#E1306C" },
  { platform: "YouTube", url: "https://youtube.com/@vishvakarmatechnosteel_india", icon: "Youtube", color: "#FF0000" },
  { platform: "Facebook", url: "https://www.facebook.com/VishvakarmaTechnoSteelEquipments/", icon: "Facebook", color: "#1877F2" },
  { platform: "LinkedIn", url: "https://www.linkedin.com/in/kksiddhpura", icon: "Linkedin", color: "#0A66C2" },
  { platform: "WhatsApp", url: "https://wa.me/919998528142", icon: "MessageCircle", color: "#25D366" },
] as const;

// Admin credentials are NOT exposed in client code for security.
// They are read from environment variables on the server side only.
// The ADMIN object is intentionally removed to prevent credential leakage.
export const ADMIN = {
  email: process.env.ADMIN_EMAIL || "",
  password: process.env.ADMIN_PASSWORD || "",
  accessCode: process.env.ADMIN_ACCESS_CODE || "",
};

// Kitchen terms mapping for AI search
export const KITCHEN_TERMS: Record<string, string> = {
  samosa: "fryer",
  kachori: "fryer",
  namkeen: "extruder",
  sev: "extruder",
  bhujia: "extruder",
  khoya: "kettle",
  mava: "kettle",
  mawa: "kettle",
  doodh: "kettle",
  milk: "kettle",
  atta: "mixer",
  dough: "mixer",
  aloo: "vegetable cutter",
  potato: "peeler",
  tomato: "vegetable cutter",
  pyaj: "vegetable cutter",
  onion: "vegetable cutter",
  masala: "pulverizer",
  mirch: "pulverizer",
  juice: "juicer",
  sugarcane: "juicer",
  ganna: "juicer",
  ice: "refrigerator",
  cold: "refrigerator",
  freeze: "freezer",
  tandoor: "tandoor",
  naan: "tandoor",
  roti: "tandoor",
  cake: "oven",
  bread: "oven",
  biscuit: "oven",
  coffee: "blender",
  shake: "blender",
  sweet: "display",
  mithai: "display",
};

// Map icon name (string) to a category color pair for placeholders
export const CATEGORY_COLORS: Record<string, { from: string; to: string }> = {
  teal: { from: "#0d6b6b", to: "#0a4f4f" },
  emerald: { from: "#047857", to: "#064e3b" },
  amber: { from: "#b45309", to: "#78350f" },
  orange: { from: "#c2410c", to: "#7c2d12" },
  red: { from: "#b91c1c", to: "#7f1d1d" },
  stone: { from: "#57534e", to: "#292524" },
  "blue-gray": { from: "#475569", to: "#1e293b" },
  slate: { from: "#475569", to: "#1e293b" },
  green: { from: "#15803d", to: "#14532d" },
  rose: { from: "#be123c", to: "#881337" },
  lime: { from: "#4d7c0f", to: "#365314" },
  cyan: { from: "#0e7490", to: "#155e75" },
};
