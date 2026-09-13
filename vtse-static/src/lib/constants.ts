// VTSE shared constants

export const VTSE = {
  name: "Vishvakarma Techno Steel Equipments",
  shortName: "VTSE",
  tagline: "Crafting Steel, Building Trust",
  phone: "+91 99985 28142",
  phoneRaw: "919998528142",
  whatsapp: "https://wa.me/919998528142",
  email: "vke.vidhi@gmail.com",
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

export const SOCIALS_FALLBACK = [
  { platform: "Instagram", url: "https://www.instagram.com/vishvakarma_techno_steel_india", icon: "Instagram", color: "#E1306C" },
  { platform: "YouTube", url: "https://youtube.com/@vishvakarmatechnosteel_india", icon: "Youtube", color: "#FF0000" },
  { platform: "Facebook", url: "https://www.facebook.com/VishvakarmaTechnoSteelEquipments/", icon: "Facebook", color: "#1877F2" },
  { platform: "LinkedIn", url: "https://www.linkedin.com/in/kksiddhpura", icon: "Linkedin", color: "#0A66C2" },
  { platform: "WhatsApp", url: "https://wa.me/919998528142", icon: "MessageCircle", color: "#25D366" },
];

export const CATEGORY_COLORS: Record<string, { from: string; to: string }> = {
  teal: { from: "#0d6b6b", to: "#0F2B23" },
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
