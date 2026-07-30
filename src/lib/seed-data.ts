import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

/**
 * Full embedded seed — runs in BOTH dev and production (Vercel/Turso).
 * Creates all 55 products, 12 subcategories, FAQs, certificates, clients, reviews, etc.
 * Uses upsert with fixed IDs so re-running is safe (no duplicates).
 */

const MAIN_CK = "cat-commercial-kitchen";
const MAIN_FP = "cat-food-processing";

const SUBCATS: [string, string, string, string, string][] = [
  ["sub-ck-1", "Cooking Kettles", "Stainless steel cooking kettles for bulk food preparation", "Soup", "amber"],
  ["sub-ck-2", "Fryers", "Commercial deep fryers for snacks and namkeen", "Flame", "orange"],
  ["sub-ck-3", "Cooking Ranges", "Heavy-duty cooking ranges and burners", "Flame", "red"],
  ["sub-ck-4", "Tandoor & Special", "Tandoor ovens and specialty cooking equipment", "Flame", "stone"],
  ["sub-ck-5", "Display & Service", "Display counters and service equipment", "Eye", "blue-gray"],
  ["sub-ck-6", "Ovens & Toasters", "Industrial ovens, toasters and bakers", "Flame", "amber"],
  ["sub-ck-7", "Kitchen Furniture", "Stainless steel kitchen furniture and tables", "Table", "slate"],
  ["sub-fp-1", "Dough & Namkeen Machines", "Dough mixers and namkeen making machines", "Cookie", "orange"],
  ["sub-fp-2", "Vegetable Processing", "Vegetable cutters, peelers and processors", "Carrot", "green"],
  ["sub-fp-3", "Mixing & Grinding", "Commercial mixers, grinders and pulverizers", "Blend", "rose"],
  ["sub-fp-4", "Juicers & Liquid", "Juicers, blenders and liquid processing", "CupSoda", "lime"],
  ["sub-fp-5", "Refrigeration", "Commercial refrigerators, freezers and chillers", "Snowflake", "cyan"],
];

const SUB_TO_MAIN: Record<string, string> = {
  "sub-ck-1": MAIN_CK, "sub-ck-2": MAIN_CK, "sub-ck-3": MAIN_CK, "sub-ck-4": MAIN_CK,
  "sub-ck-5": MAIN_CK, "sub-ck-6": MAIN_CK, "sub-ck-7": MAIN_CK,
  "sub-fp-1": MAIN_FP, "sub-fp-2": MAIN_FP, "sub-fp-3": MAIN_FP, "sub-fp-4": MAIN_FP, "sub-fp-5": MAIN_FP,
};

interface P {
  id: string; name: string; model: string; shortDesc: string; sub: string;
  capacity: string; power: string; warranty: string; badge?: string; featured?: boolean;
  rating?: number; stock?: string;
  specs: [string, string][]; features: string[]; hashtags: string[];
}

const PRODUCTS: P[] = [
  { id: "prod-ck-101", name: "Tilting Jacketed Cooking Kettle 200L", model: "VTSE-CK-101", shortDesc: "Steam jacketed tilting kettle for bulk cooking", sub: "sub-ck-1", capacity: "200 Litre", power: "3 kW", warranty: "2 Year Motor", featured: true, badge: "Best Seller", rating: 4.8, specs: [["Capacity", "200 L"], ["Material", "SS 304"], ["Heating", "Steam Jacketed"], ["Power", "3 kW"]], features: ["Steam jacketed for even heating", "Tilting mechanism for easy discharge", "SS 304 food grade construction", "Energy efficient design"], hashtags: ["cooking kettle", "jacketed kettle", "bulk cooking"] },
  { id: "prod-ck-102", name: "Tilting Jacketed Cooking Kettle 100L", model: "VTSE-CK-102", shortDesc: "Medium capacity tilting cooking kettle", sub: "sub-ck-1", capacity: "100 Litre", power: "2 kW", warranty: "2 Year Motor", rating: 4.6, specs: [["Capacity", "100 L"], ["Material", "SS 304"], ["Power", "2 kW"]], features: ["Compact tilting design", "SS 304 grade", "Even heat distribution"], hashtags: ["cooking kettle 100l", "tilting kettle"] },
  { id: "prod-ck-103", name: "Stationary Cooking Kettle 300L", model: "VTSE-CK-103", shortDesc: "Large stationary kettle for industrial kitchens", sub: "sub-ck-1", capacity: "300 Litre", power: "4 kW", warranty: "2 Year Motor", rating: 4.7, specs: [["Capacity", "300 L"], ["Material", "SS 304"], ["Power", "4 kW"]], features: ["High capacity", "Robust construction", "Industrial grade"], hashtags: ["stationary kettle", "300l kettle"] },
  { id: "prod-ck-104", name: "Steam Jacketed Kettle 50L", model: "VTSE-CK-104", shortDesc: "Compact steam jacketed kettle", sub: "sub-ck-1", capacity: "50 Litre", power: "1.5 kW", warranty: "2 Year Motor", rating: 4.5, specs: [["Capacity", "50 L"], ["Power", "1.5 kW"]], features: ["Space saving", "Ideal for small kitchens", "Energy efficient"], hashtags: ["steam kettle 50l"] },
  { id: "prod-ck-105", name: "Electric Tilting Kettle 150L", model: "VTSE-CK-105", shortDesc: "Electric heated tilting kettle", sub: "sub-ck-1", capacity: "150 Litre", power: "3 kW", warranty: "2 Year Motor", rating: 4.6, specs: [["Capacity", "150 L"], ["Heating", "Electric"], ["Power", "3 kW"]], features: ["Electric heating", "Tilting discharge", "Digital controls"], hashtags: ["electric kettle"] },
  { id: "prod-ck-106", name: "Gas Heating Cooking Kettle 250L", model: "VTSE-CK-106", shortDesc: "Gas heated cooking kettle", sub: "sub-ck-1", capacity: "250 Litre", power: "Gas", warranty: "2 Year Motor", rating: 4.5, specs: [["Capacity", "250 L"], ["Heating", "LPG Gas"]], features: ["Gas heating", "Cost effective", "High output"], hashtags: ["gas kettle"] },
  { id: "prod-ck-107", name: "Vacuum Cooking Kettle 200L", model: "VTSE-CK-107", shortDesc: "Vacuum cooking kettle for jams and syrups", sub: "sub-ck-1", capacity: "200 Litre", power: "4 kW", warranty: "2 Year Motor", featured: true, badge: "Premium", rating: 4.9, specs: [["Capacity", "200 L"], ["Type", "Vacuum"], ["Material", "SS 316"]], features: ["Vacuum cooking", "Preserves nutrients", "For jams & syrups"], hashtags: ["vacuum kettle", "jam making machine"] },
  { id: "prod-ck-108", name: "Jacketed Kettle with Stirrer 180L", model: "VTSE-CK-108", shortDesc: "Kettle with automatic stirrer", sub: "sub-ck-1", capacity: "180 Litre", power: "3.5 kW", warranty: "2 Year Motor", rating: 4.7, specs: [["Capacity", "180 L"], ["Stirrer", "Automatic"]], features: ["Auto stirrer", "Uniform mixing", "No burning"], hashtags: ["kettle with stirrer"] },
  { id: "prod-fr-201", name: "Automatic Continuous Frying Machine", model: "VTSE-FR-201", shortDesc: "Continuous fryer for high-volume snack production", sub: "sub-ck-2", capacity: "500 kg/hr", power: "15 kW", warranty: "2 Year Motor", featured: true, badge: "Best Seller", rating: 4.9, specs: [["Capacity", "500 kg/hr"], ["Heating", "Electric/Gas"], ["Type", "Continuous"]], features: ["Continuous frying", "Temperature control", "Oil filtration", "High production"], hashtags: ["continuous fryer", "automatic fryer", "namkeen fryer"] },
  { id: "prod-fr-202", name: "Batch Type Deep Fryer 50L", model: "VTSE-FR-202", shortDesc: "Batch deep fryer for restaurants", sub: "sub-ck-2", capacity: "50 Litre Oil", power: "6 kW", warranty: "1 Year", rating: 4.6, specs: [["Oil Capacity", "50 L"], ["Power", "6 kW"]], features: ["Batch operation", "Temperature control", "SS 304 basket"], hashtags: ["deep fryer", "batch fryer"] },
  { id: "prod-fr-203", name: "Samosa & Kachori Fryer", model: "VTSE-FR-203", shortDesc: "Specialty fryer for samosa and kachori", sub: "sub-ck-2", capacity: "300 pcs/hr", power: "4 kW", warranty: "1 Year", rating: 4.7, specs: [["Output", "300 pcs/hr"], ["Power", "4 kW"]], features: ["Even frying", "Oil drain valve", "Compact design"], hashtags: ["samosa fryer", "kachori fryer"] },
  { id: "prod-fr-204", name: "Gas Fired Commercial Fryer", model: "VTSE-FR-204", shortDesc: "Gas fired fryer for cost-effective frying", sub: "sub-ck-2", capacity: "40 Litre Oil", power: "LPG", warranty: "1 Year", rating: 4.5, specs: [["Oil Capacity", "40 L"], ["Heating", "LPG"]], features: ["Gas heating", "Low running cost", "Sturdy build"], hashtags: ["gas fryer"] },
  { id: "prod-fr-205", name: "Namkeen Frying Machine 300kg/hr", model: "VTSE-FR-205", shortDesc: "Continuous namkeen frying machine", sub: "sub-ck-2", capacity: "300 kg/hr", power: "12 kW", warranty: "2 Year Motor", featured: true, badge: "Popular", rating: 4.8, specs: [["Capacity", "300 kg/hr"], ["Type", "Continuous"]], features: ["For namkeen & bhujia", "Oil temperature control", "Conveyor belt"], hashtags: ["namkeen fryer", "bhujia fryer"] },
  { id: "prod-fr-206", name: "Industrial Potato Chips Fryer", model: "VTSE-FR-206", shortDesc: "Fryer designed for potato chips", sub: "sub-ck-2", capacity: "200 kg/hr", power: "9 kW", warranty: "2 Year Motor", rating: 4.6, specs: [["Capacity", "200 kg/hr"], ["Power", "9 kW"]], features: ["Crispy frying", "Oil filtering", "Even temperature"], hashtags: ["chips fryer"] },
  { id: "prod-cr-301", name: "4-Burner Commercial Cooking Range", model: "VTSE-CR-301", shortDesc: "Heavy-duty 4-burner cooking range", sub: "sub-ck-3", capacity: "4 Burners", power: "LPG", warranty: "1 Year", featured: true, rating: 4.7, specs: [["Burners", "4"], ["Material", "SS 304"], ["Fuel", "LPG"]], features: ["4 high-power burners", "SS 304 body", "Heavy cast iron grates"], hashtags: ["cooking range", "4 burner range"] },
  { id: "prod-cr-302", name: "6-Burner Cooking Range with Oven", model: "VTSE-CR-302", shortDesc: "6-burner range with built-in oven", sub: "sub-ck-3", capacity: "6 Burners + Oven", power: "LPG", warranty: "1 Year", rating: 4.8, specs: [["Burners", "6"], ["Oven", "Yes"]], features: ["6 burners", "Built-in oven", "Sturdy construction"], hashtags: ["6 burner range"] },
  { id: "prod-cr-303", name: "2-Burner Compact Cooking Range", model: "VTSE-CR-303", shortDesc: "Compact 2-burner range for small kitchens", sub: "sub-ck-3", capacity: "2 Burners", power: "LPG", warranty: "1 Year", rating: 4.5, specs: [["Burners", "2"], ["Fuel", "LPG"]], features: ["Space saving", "Portable", "SS 304 body"], hashtags: ["2 burner range"] },
  { id: "prod-cr-304", name: "Heavy Duty Wok Range", model: "VTSE-CR-304", shortDesc: "Wok range for Asian cooking", sub: "sub-ck-3", capacity: "1 Wok", power: "LPG", warranty: "1 Year", rating: 4.6, specs: [["Type", "Wok"], ["Fuel", "LPG"]], features: ["High flame", "Wok support ring", "Water tap included"], hashtags: ["wok range"] },
  { id: "prod-cr-305", name: "Industrial Cooking Range 8-Burner", model: "VTSE-CR-305", shortDesc: "Large 8-burner industrial range", sub: "sub-ck-3", capacity: "8 Burners", power: "LPG", warranty: "1 Year", rating: 4.7, specs: [["Burners", "8"], ["Fuel", "LPG"]], features: ["8 burners", "Industrial duty", "Customizable"], hashtags: ["8 burner range"] },
  { id: "prod-td-401", name: "Clay Tandoor Oven Gas", model: "VTSE-TD-401", shortDesc: "Traditional clay tandoor with gas heating", sub: "sub-ck-4", capacity: "100 naan/hr", power: "LPG", warranty: "1 Year", featured: true, badge: "Authentic", rating: 4.8, specs: [["Type", "Clay Tandoor"], ["Fuel", "LPG"]], features: ["Authentic clay tandoor", "Gas heating", "SS outer body"], hashtags: ["tandoor", "clay tandoor"] },
  { id: "prod-td-402", name: "Stainless Steel Tandoor", model: "VTSE-TD-402", shortDesc: "SS tandoor oven for modern kitchens", sub: "sub-ck-4", capacity: "80 naan/hr", power: "LPG", warranty: "1 Year", rating: 4.6, specs: [["Type", "SS Tandoor"], ["Fuel", "LPG"]], features: ["SS construction", "Easy maintenance", "Durable"], hashtags: ["ss tandoor"] },
  { id: "prod-td-403", name: "Charcoal Tandoor Drum", model: "VTSE-TD-403", shortDesc: "Traditional charcoal tandoor", sub: "sub-ck-4", capacity: "120 naan/hr", power: "Charcoal", warranty: "1 Year", rating: 4.7, specs: [["Type", "Charcoal"]], features: ["Traditional flavor", "Charcoal heating", "Heavy duty"], hashtags: ["charcoal tandoor"] },
  { id: "prod-ds-501", name: "Refrigerated Display Counter", model: "VTSE-DS-501", shortDesc: "Chilled display counter for sweets and food", sub: "sub-ck-5", capacity: "4 ft", power: "0.5 kW", warranty: "1 Year Compressor", featured: true, rating: 4.7, specs: [["Length", "4 ft"], ["Cooling", "Refrigerated"]], features: ["Temperature control", "Glass display", "LED lighting"], hashtags: ["display counter", "refrigerated display"] },
  { id: "prod-ds-502", name: "Hot Food Display Counter", model: "VTSE-DS-502", shortDesc: "Hot food display with heating", sub: "sub-ck-5", capacity: "5 ft", power: "1 kW", warranty: "1 Year", rating: 4.5, specs: [["Length", "5 ft"], ["Type", "Hot Display"]], features: ["Keeps food warm", "Glass showcase"], hashtags: ["hot display counter"] },
  { id: "prod-ds-503", name: "Service Counter with Bain Marie", model: "VTSE-DS-503", shortDesc: "Service counter with bain marie", sub: "sub-ck-5", capacity: "4 pan", power: "0.8 kW", warranty: "1 Year", rating: 4.6, specs: [["Pans", "4 GN 1/1"]], features: ["Bain marie included", "SS 304 top"], hashtags: ["service counter", "bain marie"] },
  { id: "prod-ov-601", name: "Convection Oven 4 Tray", model: "VTSE-OV-601", shortDesc: "Electric convection oven for baking", sub: "sub-ck-6", capacity: "4 Trays", power: "6 kW", warranty: "2 Year", featured: true, rating: 4.7, specs: [["Trays", "4"], ["Power", "6 kW"]], features: ["Even baking", "Digital controls", "Steam injection"], hashtags: ["convection oven", "baking oven"] },
  { id: "prod-ov-602", name: "Commercial Conveyor Toaster", model: "VTSE-OV-602", shortDesc: "Conveyor toaster for high output", sub: "sub-ck-6", capacity: "300 slices/hr", power: "2.5 kW", warranty: "1 Year", rating: 4.5, specs: [["Output", "300 slices/hr"]], features: ["Conveyor system", "Adjustable speed"], hashtags: ["conveyor toaster"] },
  { id: "prod-ov-603", name: "Deck Oven 3 Deck", model: "VTSE-OV-603", shortDesc: "3-deck bakery oven", sub: "sub-ck-6", capacity: "3 Deck x 2 Tray", power: "12 kW", warranty: "2 Year", rating: 4.6, specs: [["Decks", "3"], ["Power", "12 kW"]], features: ["3 independent decks", "Stone base"], hashtags: ["deck oven", "bakery oven"] },
  { id: "prod-kf-701", name: "SS Working Table with Shelf", model: "VTSE-KF-701", shortDesc: "Stainless steel working table with undershelf", sub: "sub-ck-7", capacity: "4x2 ft", power: "-", warranty: "1 Year", rating: 4.6, specs: [["Size", "4x2 ft"], ["Material", "SS 304"]], features: ["SS 304 grade", "Undershelf storage"], hashtags: ["working table", "ss table"] },
  { id: "prod-kf-702", name: "SS Wall Cabinet", model: "VTSE-KF-702", shortDesc: "Wall-mounted SS cabinet", sub: "sub-ck-7", capacity: "3x2 ft", power: "-", warranty: "1 Year", rating: 4.4, specs: [["Size", "3x2 ft"]], features: ["Wall mounted", "Storage space"], hashtags: ["wall cabinet"] },
  { id: "prod-kf-703", name: "SS Sink Unit Double Bowl", model: "VTSE-KF-703", shortDesc: "Double bowl sink unit", sub: "sub-ck-7", capacity: "Double Bowl", power: "-", warranty: "1 Year", rating: 4.5, specs: [["Bowls", "2"]], features: ["Double bowl", "Drain board"], hashtags: ["sink unit"] },
  { id: "prod-kf-704", name: "SS Rack Shelf", model: "VTSE-KF-704", shortDesc: "Multi-tier SS rack shelf", sub: "sub-ck-7", capacity: "5 Tier", power: "-", warranty: "1 Year", rating: 4.5, specs: [["Tiers", "5"]], features: ["5 tier storage", "Heavy load"], hashtags: ["rack shelf"] },
  { id: "prod-kf-705", name: "SS Trolley Utility", model: "VTSE-KF-705", shortDesc: "Utility trolley for kitchens", sub: "sub-ck-7", capacity: "3 Shelf", power: "-", warranty: "1 Year", rating: 4.4, specs: [["Shelves", "3"], ["Wheels", "4"]], features: ["3 shelves", "Caster wheels"], hashtags: ["trolley"] },
  { id: "prod-dn-801", name: "Automatic Namkeen Making Machine", model: "VTSE-DN-801", shortDesc: "Extruder for namkeen, sev and bhujia", sub: "sub-fp-1", capacity: "100 kg/hr", power: "2 HP", warranty: "2 Year Motor", featured: true, badge: "Best Seller", rating: 4.9, specs: [["Capacity", "100 kg/hr"], ["Type", "Extruder"], ["Power", "2 HP"]], features: ["Multi-die extruder", "For namkeen, sev, bhujia", "SS 304 contact parts", "Easy die change"], hashtags: ["namkeen machine", "sev machine", "bhujia machine", "extruder"] },
  { id: "prod-dn-802", name: "Dough Mixer 40 kg", model: "VTSE-DN-802", shortDesc: "Spiral dough mixer for bakeries", sub: "sub-fp-1", capacity: "40 kg", power: "3 HP", warranty: "2 Year Motor", rating: 4.7, specs: [["Capacity", "40 kg"], ["Type", "Spiral"]], features: ["Spiral mixing", "Timer control", "SS bowl"], hashtags: ["dough mixer", "spiral mixer"] },
  { id: "prod-dn-803", name: "Farsi Puri Making Machine", model: "VTSE-DN-803", shortDesc: "Automatic farsi puri machine", sub: "sub-fp-1", capacity: "60 kg/hr", power: "1.5 HP", warranty: "2 Year Motor", rating: 4.6, specs: [["Capacity", "60 kg/hr"]], features: ["Automatic sheet cutting", "Adjustable thickness"], hashtags: ["farsi puri machine"] },
  { id: "prod-dn-804", name: "Chakli Making Machine", model: "VTSE-DN-804", shortDesc: "Automatic chakli murukku maker", sub: "sub-fp-1", capacity: "50 kg/hr", power: "1 HP", warranty: "2 Year Motor", rating: 4.6, specs: [["Capacity", "50 kg/hr"]], features: ["Automatic chakli", "Adjustable size"], hashtags: ["chakli machine"] },
  { id: "prod-dn-805", name: "Dough Kneader 25 kg", model: "VTSE-DN-805", shortDesc: "Compact dough kneader for small batches", sub: "sub-fp-1", capacity: "25 kg", power: "1.5 HP", warranty: "2 Year Motor", rating: 4.5, specs: [["Capacity", "25 kg"]], features: ["Compact size", "SS bowl"], hashtags: ["dough kneader"] },
  { id: "prod-dn-806", name: "Sevai/Vermicelli Making Machine", model: "VTSE-DN-806", shortDesc: "Sevai and vermicelli extruder", sub: "sub-fp-1", capacity: "40 kg/hr", power: "1 HP", warranty: "2 Year Motor", rating: 4.5, specs: [["Capacity", "40 kg/hr"]], features: ["Multiple dies", "Easy cleaning"], hashtags: ["sevai machine"] },
  { id: "prod-vp-901", name: "Vegetable Cutting Machine", model: "VTSE-VP-901", shortDesc: "Multi-purpose vegetable cutter", sub: "sub-fp-2", capacity: "200 kg/hr", power: "1 HP", warranty: "2 Year Motor", featured: true, rating: 4.7, specs: [["Capacity", "200 kg/hr"], ["Power", "1 HP"]], features: ["Multiple cutting blades", "SS 304 body", "Easy blade change"], hashtags: ["vegetable cutter"] },
  { id: "prod-vp-902", name: "Potato Peeler Machine", model: "VTSE-VP-902", shortDesc: "Automatic potato peeler", sub: "sub-fp-2", capacity: "20 kg/batch", power: "0.5 HP", warranty: "2 Year Motor", rating: 4.6, specs: [["Capacity", "20 kg/batch"]], features: ["Abrasive peeling", "Water spray"], hashtags: ["potato peeler"] },
  { id: "prod-vp-903", name: "Onion Cutting Machine", model: "VTSE-VP-903", shortDesc: "Automatic onion slicer", sub: "sub-fp-2", capacity: "100 kg/hr", power: "0.5 HP", warranty: "2 Year Motor", rating: 4.5, specs: [["Capacity", "100 kg/hr"]], features: ["Tear-free slicing", "Easy clean"], hashtags: ["onion cutter"] },
  { id: "prod-vp-904", name: "Vegetable Washer Machine", model: "VTSE-VP-904", shortDesc: "Bubble vegetable washer", sub: "sub-fp-2", capacity: "300 kg/hr", power: "1 HP", warranty: "2 Year Motor", rating: 4.5, specs: [["Capacity", "300 kg/hr"]], features: ["Bubble washing", "Water recycling"], hashtags: ["vegetable washer"] },
  { id: "prod-mg-1001", name: "Commercial Planetary Mixer 40L", model: "VTSE-MG-1001", shortDesc: "Planetary mixer for bakeries", sub: "sub-fp-3", capacity: "40 Litre", power: "2 HP", warranty: "2 Year Motor", featured: true, rating: 4.7, specs: [["Capacity", "40 L"], ["Type", "Planetary"]], features: ["3 attachments", "Variable speed", "SS bowl"], hashtags: ["planetary mixer"] },
  { id: "prod-mg-1002", name: "Pulverizer Machine 5 HP", model: "VTSE-MG-1002", shortDesc: "Heavy duty pulverizer for masala", sub: "sub-fp-3", capacity: "30 kg/hr", power: "5 HP", warranty: "2 Year Motor", rating: 4.6, specs: [["Capacity", "30 kg/hr"], ["Power", "5 HP"]], features: ["Fine grinding", "SS 304 chamber"], hashtags: ["pulverizer", "masala grinder"] },
  { id: "prod-mg-1003", name: "Wet Grinder 15L", model: "VTSE-MG-1003", shortDesc: "Commercial wet grinder for batter", sub: "sub-fp-3", capacity: "15 Litre", power: "1 HP", warranty: "2 Year Motor", rating: 4.5, specs: [["Capacity", "15 L"], ["Type", "Wet Grinder"]], features: ["Stone grinding", "For idli/dosa batter"], hashtags: ["wet grinder"] },
  { id: "prod-mg-1004", name: "Ribbon Blender Mixer 100kg", model: "VTSE-MG-1004", shortDesc: "Ribbon blender for powder mixing", sub: "sub-fp-3", capacity: "100 kg/batch", power: "3 HP", warranty: "2 Year Motor", rating: 4.6, specs: [["Capacity", "100 kg/batch"]], features: ["Uniform mixing", "SS 304 contact"], hashtags: ["ribbon blender"] },
  { id: "prod-jl-1101", name: "Commercial Cold Press Juicer", model: "VTSE-JL-1101", shortDesc: "Slow cold press juicer for juice bars", sub: "sub-fp-4", capacity: "50 fruits/hr", power: "0.5 HP", warranty: "2 Year Motor", featured: true, badge: "Premium", rating: 4.8, specs: [["Type", "Cold Press"]], features: ["Slow extraction", "Maximum yield", "No heat damage"], hashtags: ["cold press juicer"] },
  { id: "prod-jl-1102", name: "Sugarcane Juice Machine", model: "VTSE-JL-1102", shortDesc: "Heavy duty sugarcane crusher", sub: "sub-fp-4", capacity: "120 kg/hr", power: "2 HP", warranty: "2 Year Motor", rating: 4.7, specs: [["Capacity", "120 kg/hr"], ["Rollers", "3"]], features: ["3 roller crushing", "SS rollers"], hashtags: ["sugarcane juicer"] },
  { id: "prod-jl-1103", name: "Commercial Blender Mixer", model: "VTSE-JL-1103", shortDesc: "High speed commercial blender", sub: "sub-fp-4", capacity: "2 Litre", power: "1 HP", warranty: "1 Year", rating: 4.5, specs: [["Capacity", "2 L"]], features: ["High speed", "Stainless jar"], hashtags: ["commercial blender"] },
  { id: "prod-jl-1104", name: "Milk Shake Machine Double", model: "VTSE-JL-1104", shortDesc: "Double cup milk shake machine", sub: "sub-fp-4", capacity: "2 Cup", power: "0.5 HP", warranty: "1 Year", rating: 4.5, specs: [["Cups", "2"]], features: ["Double cup", "Variable speed"], hashtags: ["milkshake machine"] },
  { id: "prod-rf-1201", name: "Commercial Deep Freezer 500L", model: "VTSE-RF-1201", shortDesc: "Deep freezer for commercial storage", sub: "sub-fp-5", capacity: "500 Litre", power: "0.3 kW", warranty: "2 Year Compressor", featured: true, rating: 4.7, specs: [["Capacity", "500 L"], ["Temp", "-18°C"]], features: ["Deep freezing", "SS 304 body", "Energy efficient"], hashtags: ["deep freezer"] },
  { id: "prod-rf-1202", name: "Vertical Refrigerator 600L", model: "VTSE-RF-1202", shortDesc: "Vertical display refrigerator", sub: "sub-fp-5", capacity: "600 Litre", power: "0.35 kW", warranty: "2 Year Compressor", rating: 4.6, specs: [["Capacity", "600 L"], ["Temp", "2-8°C"]], features: ["Glass door", "Adjustable shelves", "LED lighting"], hashtags: ["vertical fridge"] },
  { id: "prod-rf-1203", name: "Under Counter Chiller", model: "VTSE-RF-1203", shortDesc: "Under counter refrigerator", sub: "sub-fp-5", capacity: "300 Litre", power: "0.25 kW", warranty: "2 Year Compressor", rating: 4.5, specs: [["Capacity", "300 L"]], features: ["Space saving", "SS worktop"], hashtags: ["under counter chiller"] },
  { id: "prod-rf-1204", name: "Bottle Cooler Display", model: "VTSE-RF-1204", shortDesc: "Bottle cooler with display", sub: "sub-fp-5", capacity: "200 Bottles", power: "0.3 kW", warranty: "2 Year Compressor", rating: 4.5, specs: [["Capacity", "200 Bottles"]], features: ["Glass door", "LED light"], hashtags: ["bottle cooler"] },
];

const FAQS: [string, string][] = [
  ["What materials are used in VTSE equipment?", "All VTSE equipment is manufactured using SS 304 food-grade stainless steel for durability, hygiene, and corrosion resistance. Some specialty products use SS 316."],
  ["Do you provide warranty on your machines?", "Yes, we provide a 1-year comprehensive warranty on most machines, with a 2-year warranty on motors for select products. Lifetime service support is available."],
  ["Do you offer free installation?", "Yes, we provide free installation and demo for all machines across India. Our technicians ensure proper setup and training."],
  ["What is the delivery time for VTSE machines?", "Standard in-stock machines are delivered within 7-15 days. Made-to-order machines take 3-4 weeks depending on customization."],
  ["Can you customize machines as per our requirement?", "Absolutely. We are a manufacturer with 25+ years of experience and can customize capacity, power source, dimensions, and features to suit your needs."],
  ["Do you export machines outside India?", "Yes, we export our commercial kitchen and food processing machines to multiple countries. Contact our export inquiry team for details."],
  ["What is the power source options available?", "Most of our machines are available in electric, LPG gas, and steam heating options. We can configure as per your facility."],
  ["How can I request a quote?", "You can request a quote by filling out the contact form on our website, calling us at +91 99985 28142, or messaging us on WhatsApp."],
];

const CERTS: [string, string, string, string][] = [
  ["ISO 9001:2015 Certified", "Quality Management System certification", "ISO", "2015"],
  ["MSME Registered", "Registered with Ministry of MSME, Govt of India", "MSME", "2020"],
  ["GST Compliant", "Registered under Goods and Services Tax", "GST", "2017"],
  ["Make in India", "Proudly Made in India manufacturer", "Govt of India", "2021"],
];

const CLIENTS: [string, string, string, string][] = [
  ["Hotel Krishna Palace", "Luxury hotel", "Hospitality", "Rajkot"],
  ["Sarwottam Foods Pvt Ltd", "Namkeen manufacturer", "Food Processing", "Ahmedabad"],
  ["Anand Sweets & Namkeen", "Sweet and namkeen chain", "Food Retail", "Bengaluru"],
  ["Grand Hyatt Kitchen", "5-star hotel kitchen", "Hospitality", "Mumbai"],
  ["Balaji Wafers", "Snack manufacturer", "Food Processing", "Rajkot"],
  ["IIT Bombay Hostel", "Institutional canteen", "Institution", "Mumbai"],
];

const REVIEWS: [string, string, number, string, string][] = [
  ["Rajesh Patel", "Sarwottam Foods", 5, "VTSE namkeen machine has been running flawlessly for 3 years. The build quality is outstanding and service is prompt.", "Ahmedabad"],
  ["Sunita Sharma", "Anand Sweets", 5, "Excellent machines and great after-sales support. Highly recommend VTSE for commercial kitchen equipment.", "Bengaluru"],
  ["Mahesh Joshi", "Hotel Krishna Palace", 4, "Good quality cooking range. Installation was quick and the team was professional.", "Rajkot"],
  ["Imran Khan", "Grand Kitchen", 4, "The continuous fryer is very efficient. Slightly expensive but worth the quality.", "Mumbai"],
  ["Priya Desai", "Balaji Snacks", 5, "Best investment for our snack production. VTSE team understood our needs perfectly.", "Rajkot"],
  ["Vikram Singh", "IIT Hostel", 5, "Durable and reliable equipment for our large-scale canteen. Very satisfied.", "Mumbai"],
];

const SOCIALS: [string, string, string, string][] = [
  ["Instagram", "https://www.instagram.com/vishvakarma_techno_steel_india", "Instagram", "#E1306C"],
  ["YouTube", "https://youtube.com/@vishvakarmatechnosteel_india", "Youtube", "#FF0000"],
  ["Facebook", "https://www.facebook.com/VishvakarmaTechnoSteelEquipments/", "Facebook", "#1877F2"],
  ["LinkedIn", "https://www.linkedin.com/in/kksiddhpura", "Linkedin", "#0A66C2"],
  ["WhatsApp", "https://wa.me/919998528142", "MessageCircle", "#25D366"],
];

const CONTACTS: [string, string, string, string, string][] = [
  ["Jatin", "+91 6354441616", "Export Inquiry", "916354441616", "export@vtse.in"],
  ["VTSE Sales", "+91 99985 28142", "Sales Inquiry", "919998528142", "sales@vtse.in"],
];

const AI_TRAINING: [string, string, string][] = [
  ["What is the price of your machines?", "Our machine prices vary based on model, capacity, and customization. Please share your specific requirement via the quote form or WhatsApp us at +91 99985 28142 for a detailed quotation.", "price cost rate quotation"],
  ["Do you provide AMC?", "Yes, we offer Annual Maintenance Contracts (AMC) for all our machines. Our service team provides regular maintenance and prompt support.", "amc maintenance service contract"],
  ["Where is your factory located?", "Our manufacturing facility is located in Rajkot, Gujarat, India. Rajkot is a major engineering hub known for quality machine manufacturing.", "factory location address where rajkot"],
  ["What are your business hours?", "We are open Monday to Saturday, 9 AM to 7 PM IST. You can reach us at +91 99985 28142 or sales@vtse.in.", "hours timing open time"],
];

export async function runFullSeed() {
  const errors: string[] = [];

  // Admin — use try/catch to handle UNIQUE constraint on email
  const passwordHash = bcrypt.hashSync("VTSE@admin2024", 12);
  try {
    await db.admin.upsert({
      where: { id: "admin-1" },
      create: { id: "admin-1", name: "VTSE Admin", email: "admin@vtse.in", passwordHash, accessCode: "VTSE-2024-VISHVAKARMA" },
      update: { passwordHash, accessCode: "VTSE-2024-VISHVAKARMA" },
    });
  } catch (e) {
    try {
      const existing = await db.admin.findFirst({ where: { email: "admin@vtse.in" } });
      if (existing) {
        await db.admin.update({ where: { id: existing.id }, data: { passwordHash, accessCode: "VTSE-2024-VISHVAKARMA", name: "VTSE Admin" } });
      } else {
        await db.admin.create({ data: { id: "admin-" + Date.now(), name: "VTSE Admin", email: "admin@vtse.in", passwordHash, accessCode: "VTSE-2024-VISHVAKARMA" } });
      }
    } catch (e2) { errors.push(`Admin: ${(e2 as Error).message}`); }
  }

  // Main categories — use raw SQL INSERT OR REPLACE to bypass FK issues
  try {
    await db.$executeRaw(`INSERT OR REPLACE INTO "Category" (id, name, description, icon, color, logoUrl, parentCategoryId) VALUES (?, ?, ?, ?, ?, ?, NULL)`, MAIN_CK, "Commercial Kitchen Equipments", "Complete range of commercial kitchen equipments manufactured in SS 304 for hotels, restaurants, canteens and catering businesses.", "CookingPot", "teal", "");
    await db.$executeRaw(`INSERT OR REPLACE INTO "Category" (id, name, description, icon, color, logoUrl, parentCategoryId) VALUES (?, ?, ?, ?, ?, ?, NULL)`, MAIN_FP, "Food Processing Machinery", "Industrial food processing machines for namkeen, snacks, dough, vegetables and more — built for high-volume production.", "Factory", "emerald", "");
  } catch (e) { errors.push(`Main categories: ${(e as Error).message}`); }

  // Subcategories
  for (const [id, name, desc, icon, color] of SUBCATS) {
    try {
      await db.$executeRaw(`INSERT OR REPLACE INTO "Category" (id, name, description, icon, color, logoUrl, parentCategoryId) VALUES (?, ?, ?, ?, ?, ?, ?)`, id, name, desc, icon, color, "", SUB_TO_MAIN[id]);
    } catch (e) { errors.push(`Subcat ${name}: ${(e as Error).message}`); }
  }

  // Products (55) — use raw SQL INSERT OR REPLACE to bypass FK issues
  for (const p of PRODUCTS) {
    try {
      await db.$executeRaw(
        `INSERT OR REPLACE INTO "Product" (id, name, model, shortDesc, fullDesc, mainCategoryId, subcategoryId, images, arImages, techSpecs, keyFeatures, capacity, power, warranty, stockStatus, badge, featured, active, viewCount, rating, seoHashtags, weight, dimensions, youtubeUrl, videoUrl) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,NULL,NULL,NULL)`,
        p.id, p.name, p.model, p.shortDesc,
        `${p.name} by Vishvakarma Techno Steel Equipments (VTSE), Rajkot. ${p.shortDesc}. Built with SS 304 food-grade stainless steel. Backed by ${p.warranty} warranty.`,
        SUB_TO_MAIN[p.sub], p.sub,
        JSON.stringify([]), JSON.stringify([]),
        JSON.stringify(p.specs), JSON.stringify(p.features),
        p.capacity, p.power, p.warranty,
        p.stock || "In Stock", p.badge || "",
        p.featured ? 1 : 0, 1,
        Math.floor(Math.random() * 500) + 50,
        p.rating || 4.5, JSON.stringify(p.hashtags)
      );
    } catch (e) { errors.push(`Product ${p.model}: ${(e as Error).message}`); }
  }

  // FAQs (use for...of to await each upsert properly)
  for (let i = 0; i < FAQS.length; i++) {
    const [q, a] = FAQS[i];
    await db.faq.upsert({ where: { id: `faq-${i}` }, create: { id: `faq-${i}`, question: q, answer: a, category: "General", order: i, active: 1 }, update: {} });
  }

  // Certificates
  for (let i = 0; i < CERTS.length; i++) {
    const [title, desc, issuer, date] = CERTS[i];
    await db.certificate.upsert({ where: { id: `cert-${i}` }, create: { id: `cert-${i}`, title, description: desc, image: "", issuer, date, order: i, active: 1 }, update: {} });
  }

  // Clients
  for (let i = 0; i < CLIENTS.length; i++) {
    const [name, desc, industry, location] = CLIENTS[i];
    await db.client.upsert({
      where: { id: `client-${i}` },
      create: { id: `client-${i}`, companyName: name, logo: "", shortDesc: desc, fullDesc: `${name} is a valued client of VTSE.`, industry, location, established: "2010", testimonial: "VTSE machines have been reliable and efficient.", order: i, active: 1 },
      update: {},
    });
  }

  // Reviews (smart rating)
  const smartMap: Record<number, number> = { 1: 3, 2: 4, 3: 3, 4: 4, 5: 5 };
  for (let i = 0; i < REVIEWS.length; i++) {
    const [name, company, rating, text, city] = REVIEWS[i];
    await db.review.upsert({
      where: { id: `rev-${i}` },
      create: { id: `rev-${i}`, customerName: name, companyName: company, rating, displayRating: smartMap[rating], reviewText: text, email: "", mobile: "", city, approved: 1, source: "website" },
      update: {},
    });
  }

  // Social links
  for (let i = 0; i < SOCIALS.length; i++) {
    const [platform, url, icon, color] = SOCIALS[i];
    await db.socialLink.upsert({ where: { id: `soc-${i}` }, create: { id: `soc-${i}`, platform, url, icon, color, active: 1, order: i }, update: {} });
  }

  // Footer contacts
  for (let i = 0; i < CONTACTS.length; i++) {
    const [name, phone, role, whatsapp, email] = CONTACTS[i];
    await db.footerContact.upsert({ where: { id: `fc-${i}` }, create: { id: `fc-${i}`, name, phone, role, whatsappNumber: whatsapp, email, active: 1, order: i }, update: {} });
  }

  // AI training
  for (let i = 0; i < AI_TRAINING.length; i++) {
    const [q, a, keywords] = AI_TRAINING[i];
    await db.aiTraining.upsert({ where: { id: `ai-${i}` }, create: { id: `ai-${i}`, question: q, answer: a, language: "en", keywords, active: 1 }, update: {} });
  }

  // SiteContent — all editable website text
  const contentDefaults: Record<string, string> = {
    heroTagline: "Crafting Steel, Building Trust",
    heroHeading: "Commercial Kitchen Equipment Manufacturer in Rajkot, India",
    heroDescription: "Vishvakarma Techno Steel Equipments manufactures premium SS 304 commercial kitchen equipments and food processing machinery with 25+ years of engineering excellence. Built to last, serviced for life.",
    heroCta1: "Explore Products",
    heroCta2: "Get Quote on WhatsApp",
    stat1Value: "25+", stat1Label: "Years Experience",
    stat2Value: "500+", stat2Label: "Machines Installed",
    stat3Value: "70+", stat3Label: "Machine Models",
    trustBadge1Value: "25+", trustBadge1Label: "Years Experience",
    trustBadge2Value: "500+", trustBadge2Label: "Machines Installed",
    trustBadge3Value: "1-Year", trustBadge3Label: "Warranty",
    trustBadge4Value: "Free", trustBadge4Label: "Installation & Demo",
    categoriesTitle: "Explore Our Equipment Range",
    categoriesSubtitle: "Two main categories covering everything from commercial cooking equipment to industrial food processing machinery. Click to view sub-categories.",
    productsTitle: "55+ Commercial Kitchen & Food Processing Machines",
    productsSubtitle: "Browse our complete range of SS 304 equipment. All machines come with warranty, free installation, and lifetime service support.",
    whyTitle: "Built Different. Built to Last.",
    whySubtitle: "Six reasons why 500+ businesses trust VTSE for their commercial kitchen and food processing needs.",
    specsTitle: "Engineering Excellence in Every Detail",
    specsSubtitle: "Specifications that matter",
    certificatesTitle: "Certified Quality You Can Trust",
    certificatesSubtitle: "Certifications",
    aboutTitle: "Vishvakarma Techno Steel Equipments",
    aboutDescription: "Based in Rajkot, Gujarat — India's engineering hub — VTSE has been manufacturing premium commercial kitchen equipments and food processing machinery for over 25 years. We are an ISO 9001:2015 certified company committed to quality, durability, and customer satisfaction.",
    aboutStat1Value: "25+", aboutStat1Label: "Years of Excellence",
    aboutStat2Value: "500+", aboutStat2Label: "Machines Installed",
    aboutStat3Value: "70+", aboutStat3Label: "Machine Models",
    aboutStat4Value: "100%", aboutStat4Label: "SS 304 Construction",
    clientsTitle: "Trusted by 500+ Businesses",
    clientsSubtitle: "Valuable Clients",
    testimonialsTitle: "What Our Customers Say",
    testimonialsSubtitle: "Testimonials",
    aiCtaTitle: "Have Questions? Ask Our AI Assistant",
    aiCtaDescription: "Our AI assistant knows everything about VTSE machines — specs, prices, recommendations, and more. Available 24/7 in multiple languages. Click the chat button at the bottom right to start.",
    contactTitle: "Request a Quote",
    contactSubtitle: "Get in Touch",
    blogTitle: "Insights & Buying Guides",
    blogSubtitle: "Latest from Blog",
    faqTitle: "Frequently Asked Questions",
    faqSubtitle: "FAQ",
    footerTagline: "Vishvakarma Techno Steel Equipments",
    footerDescription: "ISO 9001:2015 certified manufacturer of commercial kitchen equipments and food processing machinery in Rajkot, India. 25+ years of engineering excellence.",
    whyCard1Title: "1-Year Warranty", whyCard1Desc: "Comprehensive warranty on all machines with 2-year motor warranty on select models.",
    whyCard2Title: "40% Energy Saving", whyCard2Desc: "Engineered for maximum efficiency, reducing your operating costs significantly.",
    whyCard3Title: "Lifetime Service", whyCard3Desc: "We don't just sell machines — we support them for life with genuine spare parts.",
    whyCard4Title: "SS 304 Grade", whyCard4Desc: "Food-grade stainless steel construction for hygiene, durability, and corrosion resistance.",
    whyCard5Title: "Made in India", whyCard5Desc: "Proudly manufactured in Rajkot, supporting Make in India with world-class quality.",
    whyCard6Title: "ISO 9001:2015", whyCard6Desc: "Certified quality management system ensuring consistent excellence in every machine.",
    specCard1Value: "40%", specCard1Label: "Energy Savings", specCard1Desc: "Optimized designs reduce power consumption by up to 40%.",
    specCard2Value: "SS 304", specCard2Label: "Food Grade Steel", specCard2Desc: "Premium stainless steel for maximum hygiene and longevity.",
    specCard3Value: "2-Year", specCard3Label: "Motor Warranty", specCard3Desc: "Extended motor warranty on select high-performance machines.",
    specCard4Value: "Lifetime", specCard4Label: "Service Support", specCard4Desc: "Lifetime service and genuine spare parts availability.",
  };

  await db.siteContent.upsert({
    where: { id: "content-1" },
    create: {
      id: "content-1",
      sectionAlignments: JSON.stringify({ hero: "center", trustBadges: "center", categories: "center", products: "left", whyVtse: "center", specs: "center", certificates: "center", about: "left", clients: "center", testimonials: "center", contact: "left" }),
      ...contentDefaults,
    },
    update: {}, // Don't overwrite existing content
  });

  // Return any errors that occurred during seeding
  if (errors.length > 0) {
    console.error("Seed errors:", errors);
  }
  return errors;
}
