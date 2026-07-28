/**
 * VTSE Database seed script.
 * Run: bun run scripts/seed.ts
 */
import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";
import { readFileSync } from "fs";

// Always seed the stable local vtse.db (DATABASE_URL may be reset by sandbox)
const dbUrl = "file:/home/z/my-project/db/vtse.db";
const client = createClient({ url: dbUrl });

async function exec(sql: string, args: any[] = []) {
  await client.execute({ sql, args });
}

function rid(prefix: string) {
  return prefix + "-" + Math.random().toString(36).slice(2, 10);
}

async function main() {
  // 1. Create schema
  const schema = readFileSync("./prisma/schema.sql", "utf8");
  const statements = schema
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const stmt of statements) {
    await exec(stmt + ";");
  }
  console.log("Schema created.");

  // 2. Seed Admin
  const passwordHash = bcrypt.hashSync("VTSE@admin2024", 12);
  await exec(
    `INSERT OR REPLACE INTO "Admin" (id, name, email, passwordHash, accessCode) VALUES (?, ?, ?, ?, ?)`,
    ["admin-1", "VTSE Admin", "admin@vtse.in", passwordHash, "VTSE-2024-VISHVAKARMA"]
  );
  console.log("Admin seeded.");

  // 3. Categories
  const mainCK = "cat-commercial-kitchen";
  const mainFP = "cat-food-processing";
  const subs: [string, string, string, string][] = [
    [rid("cat"), "Cooking Kettles", "Stainless steel cooking kettles for bulk food preparation", "Soup", "amber"],
    [rid("cat"), "Fryers", "Commercial deep fryers for snacks and namkeen", "Flame", "orange"],
    [rid("cat"), "Cooking Ranges", "Heavy-duty cooking ranges and burners", "Flame", "red"],
    [rid("cat"), "Tandoor & Special", "Tandoor ovens and specialty cooking equipment", "Flame", "stone"],
    [rid("cat"), "Display & Service", "Display counters and service equipment", "Eye", "blue-gray"],
    [rid("cat"), "Ovens & Toasters", "Industrial ovens, toasters and bakers", "Flame", "amber"],
    [rid("cat"), "Kitchen Furniture", "Stainless steel kitchen furniture and tables", "Table", "slate"],
    [rid("cat"), "Dough & Namkeen Machines", "Dough mixers and namkeen making machines", "Cookie", "orange"],
    [rid("cat"), "Vegetable Processing", "Vegetable cutters, peelers and processors", "Carrot", "green"],
    [rid("cat"), "Mixing & Grinding", "Commercial mixers, grinders and pulverizers", "Blend", "rose"],
    [rid("cat"), "Juicers & Liquid", "Juicers, blenders and liquid processing", "CupSoda", "lime"],
    [rid("cat"), "Refrigeration", "Commercial refrigerators, freezers and chillers", "Snowflake", "cyan"],
  ];
  await exec(
    `INSERT OR REPLACE INTO "Category" (id, name, description, icon, color, logoUrl, parentCategoryId) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [mainCK, "Commercial Kitchen Equipments", "Complete range of commercial kitchen equipments manufactured in SS 304 for hotels, restaurants, canteens and catering businesses.", "CookingPot", "teal", "", ""]
  );
  await exec(
    `INSERT OR REPLACE INTO "Category" (id, name, description, icon, color, logoUrl, parentCategoryId) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [mainFP, "Food Processing Machinery", "Industrial food processing machines for namkeen, snacks, dough, vegetables and more — built for high-volume production.", "Factory", "emerald", "", ""]
  );

  const subIds: Record<number, string> = {};
  subs.forEach((s, i) => { subIds[i] = s[0]; });
  const subToMain = [0, 1, 2, 3, 4, 5, 6].map(() => mainCK).concat([7, 8, 9, 10, 11].map(() => mainFP));
  for (let i = 0; i < subs.length; i++) {
    const [id, name, desc, icon, color] = subs[i];
    await exec(
      `INSERT OR REPLACE INTO "Category" (id, name, description, icon, color, parentCategoryId) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, name, desc, icon, color, subToMain[i]]
    );
  }
  console.log("Categories seeded.");

  // 4. Products — 55 machines
  type P = {
    name: string; model: string; shortDesc: string; sub: number;
    capacity: string; power: string; warranty: string; badge?: string; featured?: boolean;
    rating?: number; stock?: string;
    specs: [string, string][]; features: string[]; hashtags: string[];
  };
  const products: P[] = [
    // Cooking Kettles (8)
    { name: "Tilting Jacketed Cooking Kettle 200L", model: "VTSE-CK-101", shortDesc: "Steam jacketed tilting kettle for bulk cooking", sub: 0, capacity: "200 Litre", power: "3 kW", warranty: "2 Year Motor", featured: true, badge: "Best Seller", rating: 4.8, stock: "In Stock", specs: [["Capacity", "200 L"], ["Material", "SS 304"], ["Heating", "Steam Jacketed"], ["Tilting", "Manual"], ["Power", "3 kW"]], features: ["Steam jacketed for even heating", "Tilting mechanism for easy discharge", "SS 304 food grade construction", "Energy efficient design", "Easy to clean surface"], hashtags: ["cooking kettle", "jacketed kettle", "bulk cooking", "commercial kettle rajkot"] },
    { name: "Tilting Jacketed Cooking Kettle 100L", model: "VTSE-CK-102", shortDesc: "Medium capacity tilting cooking kettle", sub: 0, capacity: "100 Litre", power: "2 kW", warranty: "2 Year Motor", rating: 4.6, stock: "In Stock", specs: [["Capacity", "100 L"], ["Material", "SS 304"], ["Heating", "Steam Jacketed"], ["Power", "2 kW"]], features: ["Compact tilting design", "SS 304 grade", "Even heat distribution", "Low maintenance"], hashtags: ["cooking kettle 100l", "tilting kettle"] },
    { name: "Stationary Cooking Kettle 300L", model: "VTSE-CK-103", shortDesc: "Large stationary kettle for industrial kitchens", sub: 0, capacity: "300 Litre", power: "4 kW", warranty: "2 Year Motor", rating: 4.7, stock: "In Stock", specs: [["Capacity", "300 L"], ["Material", "SS 304"], ["Heating", "Steam Jacketed"], ["Power", "4 kW"]], features: ["High capacity", "Robust construction", "Industrial grade"], hashtags: ["stationary kettle", "300l kettle"] },
    { name: "Steam Jacketed Kettle 50L", model: "VTSE-CK-104", shortDesc: "Compact steam jacketed kettle", sub: 0, capacity: "50 Litre", power: "1.5 kW", warranty: "2 Year Motor", rating: 4.5, stock: "In Stock", specs: [["Capacity", "50 L"], ["Material", "SS 304"], ["Power", "1.5 kW"]], features: ["Space saving", "Ideal for small kitchens", "Energy efficient"], hashtags: ["steam kettle 50l", "small kettle"] },
    { name: "Electric Tilting Kettle 150L", model: "VTSE-CK-105", shortDesc: "Electric heated tilting kettle", sub: 0, capacity: "150 Litre", power: "3 kW", warranty: "2 Year Motor", rating: 4.6, stock: "In Stock", specs: [["Capacity", "150 L"], ["Heating", "Electric"], ["Power", "3 kW"]], features: ["Electric heating", "Tilting discharge", "Digital controls"], hashtags: ["electric kettle", "tilting kettle"] },
    { name: "Gas Heating Cooking Kettle 250L", model: "VTSE-CK-106", shortDesc: "Gas heated cooking kettle", sub: 0, capacity: "250 Litre", power: "Gas", warranty: "2 Year Motor", rating: 4.5, stock: "In Stock", specs: [["Capacity", "250 L"], ["Heating", "LPG Gas"], ["Material", "SS 304"]], features: ["Gas heating", "Cost effective", "High output"], hashtags: ["gas kettle", "cooking kettle gas"] },
    { name: "Vacuum Cooking Kettle 200L", model: "VTSE-CK-107", shortDesc: "Vacuum cooking kettle for jams and syrups", sub: 0, capacity: "200 Litre", power: "4 kW", warranty: "2 Year Motor", featured: true, badge: "Premium", rating: 4.9, stock: "In Stock", specs: [["Capacity", "200 L"], ["Type", "Vacuum"], ["Material", "SS 316"]], features: ["Vacuum cooking", "Preserves nutrients", "For jams & syrups", "SS 316 grade"], hashtags: ["vacuum kettle", "jam making machine"] },
    { name: "Jacketed Kettle with Stirrer 180L", model: "VTSE-CK-108", shortDesc: "Kettle with automatic stirrer", sub: 0, capacity: "180 Litre", power: "3.5 kW", warranty: "2 Year Motor", rating: 4.7, stock: "In Stock", specs: [["Capacity", "180 L"], ["Stirrer", "Automatic"], ["Power", "3.5 kW"]], features: ["Auto stirrer", "Uniform mixing", "No burning"], hashtags: ["kettle with stirrer", "stirrer kettle"] },
    // Fryers (6)
    { name: "Automatic Continuous Frying Machine", model: "VTSE-FR-201", shortDesc: "Continuous fryer for high-volume snack production", sub: 1, capacity: "500 kg/hr", power: "15 kW", warranty: "2 Year Motor", featured: true, badge: "Best Seller", rating: 4.9, stock: "In Stock", specs: [["Capacity", "500 kg/hr"], ["Heating", "Electric/Gas"], ["Material", "SS 304"], ["Type", "Continuous"]], features: ["Continuous frying", "Temperature control", "Oil filtration", "High production", "Energy efficient"], hashtags: ["continuous fryer", "automatic fryer", "namkeen fryer", "snack fryer"] },
    { name: "Batch Type Deep Fryer 50L", model: "VTSE-FR-202", shortDesc: "Batch deep fryer for restaurants", sub: 1, capacity: "50 Litre Oil", power: "6 kW", warranty: "1 Year", rating: 4.6, stock: "In Stock", specs: [["Oil Capacity", "50 L"], ["Heating", "Electric"], ["Power", "6 kW"]], features: ["Batch operation", "Temperature control", "SS 304 basket"], hashtags: ["deep fryer", "batch fryer"] },
    { name: "Samosa & Kachori Fryer", model: "VTSE-FR-203", shortDesc: "Specialty fryer for samosa and kachori", sub: 1, capacity: "300 pcs/hr", power: "4 kW", warranty: "1 Year", rating: 4.7, stock: "In Stock", specs: [["Output", "300 pcs/hr"], ["Power", "4 kW"], ["Material", "SS 304"]], features: ["Even frying", "Oil drain valve", "Compact design"], hashtags: ["samosa fryer", "kachori fryer", "fryer for samosa"] },
    { name: "Gas Fired Commercial Fryer", model: "VTSE-FR-204", shortDesc: "Gas fired fryer for cost-effective frying", sub: 1, capacity: "40 Litre Oil", power: "LPG", warranty: "1 Year", rating: 4.5, stock: "In Stock", specs: [["Oil Capacity", "40 L"], ["Heating", "LPG Gas"], ["Power", "LPG"]], features: ["Gas heating", "Low running cost", "Sturdy build"], hashtags: ["gas fryer", "commercial fryer gas"] },
    { name: "Namkeen Frying Machine 300kg/hr", model: "VTSE-FR-205", shortDesc: "Continuous namkeen frying machine", sub: 1, capacity: "300 kg/hr", power: "12 kW", warranty: "2 Year Motor", featured: true, badge: "Popular", rating: 4.8, stock: "In Stock", specs: [["Capacity", "300 kg/hr"], ["Heating", "Electric/Gas"], ["Type", "Continuous"]], features: ["For namkeen & bhujia", "Oil temperature control", "Conveyor belt", "Auto discharge"], hashtags: ["namkeen fryer", "bhujia fryer", "namkeen machine"] },
    { name: "Industrial Potato Chips Fryer", model: "VTSE-FR-206", shortDesc: "Fryer designed for potato chips", sub: 1, capacity: "200 kg/hr", power: "9 kW", warranty: "2 Year Motor", rating: 4.6, stock: "In Stock", specs: [["Capacity", "200 kg/hr"], ["Material", "SS 304"], ["Power", "9 kW"]], features: ["Crispy frying", "Oil filtering", "Even temperature"], hashtags: ["chips fryer", "potato chips machine"] },
    // Cooking Ranges (5)
    { name: "4-Burner Commercial Cooking Range", model: "VTSE-CR-301", shortDesc: "Heavy-duty 4-burner cooking range", sub: 2, capacity: "4 Burners", power: "LPG", warranty: "1 Year", featured: true, rating: 4.7, stock: "In Stock", specs: [["Burners", "4"], ["Material", "SS 304"], ["Fuel", "LPG"]], features: ["4 high-power burners", "SS 304 body", "Heavy cast iron grates", "Easy to clean"], hashtags: ["cooking range", "4 burner range", "commercial range"] },
    { name: "6-Burner Cooking Range with Oven", model: "VTSE-CR-302", shortDesc: "6-burner range with built-in oven", sub: 2, capacity: "6 Burners + Oven", power: "LPG", warranty: "1 Year", rating: 4.8, stock: "In Stock", specs: [["Burners", "6"], ["Oven", "Yes"], ["Fuel", "LPG"]], features: ["6 burners", "Built-in oven", "Sturdy construction"], hashtags: ["6 burner range", "range with oven"] },
    { name: "2-Burner Compact Cooking Range", model: "VTSE-CR-303", shortDesc: "Compact 2-burner range for small kitchens", sub: 2, capacity: "2 Burners", power: "LPG", warranty: "1 Year", rating: 4.5, stock: "In Stock", specs: [["Burners", "2"], ["Material", "SS 304"], ["Fuel", "LPG"]], features: ["Space saving", "Portable", "SS 304 body"], hashtags: ["2 burner range", "compact range"] },
    { name: "Heavy Duty Wok Range", model: "VTSE-CR-304", shortDesc: "Wok range for Asian cooking", sub: 2, capacity: "1 Wok", power: "LPG", warranty: "1 Year", rating: 4.6, stock: "In Stock", specs: [["Type", "Wok"], ["Fuel", "LPG"], ["Material", "SS 304"]], features: ["High flame", "Wok support ring", "Water tap included"], hashtags: ["wok range", "kadai range"] },
    { name: "Industrial Cooking Range 8-Burner", model: "VTSE-CR-305", shortDesc: "Large 8-burner industrial range", sub: 2, capacity: "8 Burners", power: "LPG", warranty: "1 Year", rating: 4.7, stock: "Made to Order", specs: [["Burners", "8"], ["Material", "SS 304"], ["Fuel", "LPG"]], features: ["8 burners", "Industrial duty", "Customizable"], hashtags: ["8 burner range", "industrial range"] },
    // Tandoor & Special (3)
    { name: "Clay Tandoor Oven Gas", model: "VTSE-TD-401", shortDesc: "Traditional clay tandoor with gas heating", sub: 3, capacity: "100 naan/hr", power: "LPG", warranty: "1 Year", featured: true, badge: "Authentic", rating: 4.8, stock: "In Stock", specs: [["Type", "Clay Tandoor"], ["Fuel", "LPG Gas"], ["Capacity", "100 naan/hr"]], features: ["Authentic clay tandoor", "Gas heating", "SS outer body", "Heat retention"], hashtags: ["tandoor", "clay tandoor", "gas tandoor"] },
    { name: "Stainless Steel Tandoor", model: "VTSE-TD-402", shortDesc: "SS tandoor oven for modern kitchens", sub: 3, capacity: "80 naan/hr", power: "LPG", warranty: "1 Year", rating: 4.6, stock: "In Stock", specs: [["Type", "SS Tandoor"], ["Fuel", "LPG"], ["Capacity", "80 naan/hr"]], features: ["SS construction", "Easy maintenance", "Durable"], hashtags: ["ss tandoor", "stainless tandoor"] },
    { name: "Charcoal Tandoor Drum", model: "VTSE-TD-403", shortDesc: "Traditional charcoal tandoor", sub: 3, capacity: "120 naan/hr", power: "Charcoal", warranty: "1 Year", rating: 4.7, stock: "In Stock", specs: [["Type", "Charcoal"], ["Capacity", "120 naan/hr"]], features: ["Traditional flavor", "Charcoal heating", "Heavy duty"], hashtags: ["charcoal tandoor", "tandoor drum"] },
    // Display & Service (3)
    { name: "Refrigerated Display Counter", model: "VTSE-DS-501", shortDesc: "Chilled display counter for sweets and food", sub: 4, capacity: "4 ft", power: "0.5 kW", warranty: "1 Year Compressor", featured: true, rating: 4.7, stock: "In Stock", specs: [["Length", "4 ft"], ["Cooling", "Refrigerated"], ["Material", "SS 304"]], features: ["Temperature control", "Glass display", "SS 304 body", "LED lighting"], hashtags: ["display counter", "refrigerated display", "sweet display"] },
    { name: "Hot Food Display Counter", model: "VTSE-DS-502", shortDesc: "Hot food display with heating", sub: 4, capacity: "5 ft", power: "1 kW", warranty: "1 Year", rating: 4.5, stock: "In Stock", specs: [["Length", "5 ft"], ["Type", "Hot Display"], ["Power", "1 kW"]], features: ["Keeps food warm", "Glass showcase", "Adjustable temp"], hashtags: ["hot display counter", "food display"] },
    { name: "Service Counter with Bain Marie", model: "VTSE-DS-503", shortDesc: "Service counter with bain marie", sub: 4, capacity: "4 pan", power: "0.8 kW", warranty: "1 Year", rating: 4.6, stock: "In Stock", specs: [["Pans", "4 GN 1/1"], ["Type", "Bain Marie"], ["Material", "SS 304"]], features: ["Bain marie included", "SS 304 top", "Dry/wet operation"], hashtags: ["service counter", "bain marie"] },
    // Ovens & Toasters (3)
    { name: "Convection Oven 4 Tray", model: "VTSE-OV-601", shortDesc: "Electric convection oven for baking", sub: 5, capacity: "4 Trays", power: "6 kW", warranty: "2 Year", featured: true, rating: 4.7, stock: "In Stock", specs: [["Trays", "4"], ["Power", "6 kW"], ["Type", "Convection"]], features: ["Even baking", "Digital controls", "Steam injection", "SS body"], hashtags: ["convection oven", "baking oven", "commercial oven"] },
    { name: "Commercial Conveyor Toaster", model: "VTSE-OV-602", shortDesc: "Conveyor toaster for high output", sub: 5, capacity: "300 slices/hr", power: "2.5 kW", warranty: "1 Year", rating: 4.5, stock: "In Stock", specs: [["Output", "300 slices/hr"], ["Power", "2.5 kW"]], features: ["Conveyor system", "Adjustable speed", "Even toasting"], hashtags: ["conveyor toaster", "commercial toaster"] },
    { name: "Deck Oven 3 Deck", model: "VTSE-OV-603", shortDesc: "3-deck bakery oven", sub: 5, capacity: "3 Deck x 2 Tray", power: "12 kW", warranty: "2 Year", rating: 4.6, stock: "In Stock", specs: [["Decks", "3"], ["Trays", "6"], ["Power", "12 kW"]], features: ["3 independent decks", "Stone base", "For bread & pizza"], hashtags: ["deck oven", "bakery oven"] },
    // Kitchen Furniture (5)
    { name: "SS Working Table with Shelf", model: "VTSE-KF-701", shortDesc: "Stainless steel working table with undershelf", sub: 6, capacity: "4x2 ft", power: "-", warranty: "1 Year", rating: 4.6, stock: "In Stock", specs: [["Size", "4x2 ft"], ["Material", "SS 304"], ["Shelf", "Yes"]], features: ["SS 304 grade", "Undershelf storage", "Heavy duty legs"], hashtags: ["working table", "ss table", "kitchen table"] },
    { name: "SS Wall Cabinet", model: "VTSE-KF-702", shortDesc: "Wall-mounted SS cabinet", sub: 6, capacity: "3x2 ft", power: "-", warranty: "1 Year", rating: 4.4, stock: "In Stock", specs: [["Size", "3x2 ft"], ["Material", "SS 304"]], features: ["Wall mounted", "Storage space", "Easy clean"], hashtags: ["wall cabinet", "ss cabinet"] },
    { name: "SS Sink Unit Double Bowl", model: "VTSE-KF-703", shortDesc: "Double bowl sink unit", sub: 6, capacity: "Double Bowl", power: "-", warranty: "1 Year", rating: 4.5, stock: "In Stock", specs: [["Bowls", "2"], ["Material", "SS 304"]], features: ["Double bowl", "Drain board", "SS 304"], hashtags: ["sink unit", "double sink", "kitchen sink"] },
    { name: "SS Rack Shelf", model: "VTSE-KF-704", shortDesc: "Multi-tier SS rack shelf", sub: 6, capacity: "5 Tier", power: "-", warranty: "1 Year", rating: 4.5, stock: "In Stock", specs: [["Tiers", "5"], ["Material", "SS 304"]], features: ["5 tier storage", "Heavy load", "Easy assembly"], hashtags: ["rack shelf", "ss rack"] },
    { name: "SS Trolley Utility", model: "VTSE-KF-705", shortDesc: "Utility trolley for kitchens", sub: 6, capacity: "3 Shelf", power: "-", warranty: "1 Year", rating: 4.4, stock: "In Stock", specs: [["Shelves", "3"], ["Material", "SS 304"], ["Wheels", "4"]], features: ["3 shelves", "Caster wheels", "Easy mobility"], hashtags: ["trolley", "ss trolley", "utility trolley"] },
    // Dough & Namkeen Machines (6)
    { name: "Automatic Namkeen Making Machine", model: "VTSE-DN-801", shortDesc: "Extruder for namkeen, sev and bhujia", sub: 7, capacity: "100 kg/hr", power: "2 HP", warranty: "2 Year Motor", featured: true, badge: "Best Seller", rating: 4.9, stock: "In Stock", specs: [["Capacity", "100 kg/hr"], ["Type", "Extruder"], ["Power", "2 HP"], ["Material", "SS 304"]], features: ["Multi-die extruder", "For namkeen, sev, bhujia", "SS 304 contact parts", "Easy die change", "High output"], hashtags: ["namkeen machine", "sev machine", "bhujia machine", "extruder"] },
    { name: "Dough Mixer 40 kg", model: "VTSE-DN-802", shortDesc: "Spiral dough mixer for bakeries", sub: 7, capacity: "40 kg", power: "3 HP", warranty: "2 Year Motor", rating: 4.7, stock: "In Stock", specs: [["Capacity", "40 kg"], ["Type", "Spiral"], ["Power", "3 HP"]], features: ["Spiral mixing", "Timer control", "SS bowl", "Belt drive"], hashtags: ["dough mixer", "spiral mixer", "atta mixer"] },
    { name: "Farsi Puri Making Machine", model: "VTSE-DN-803", shortDesc: "Automatic farsi puri machine", sub: 7, capacity: "60 kg/hr", power: "1.5 HP", warranty: "2 Year Motor", rating: 4.6, stock: "In Stock", specs: [["Capacity", "60 kg/hr"], ["Power", "1.5 HP"]], features: ["Automatic sheet cutting", "SS 304", "Adjustable thickness"], hashtags: ["farsi puri machine", "puri making machine"] },
    { name: "Chakli Making Machine", model: "VTSE-DN-804", shortDesc: "Automatic chakli murukku maker", sub: 7, capacity: "50 kg/hr", power: "1 HP", warranty: "2 Year Motor", rating: 4.6, stock: "In Stock", specs: [["Capacity", "50 kg/hr"], ["Power", "1 HP"]], features: ["Automatic chakli", "Adjustable size", "SS 304"], hashtags: ["chakli machine", "murukku machine"] },
    { name: "Dough Kneader 25 kg", model: "VTSE-DN-805", shortDesc: "Compact dough kneader for small batches", sub: 7, capacity: "25 kg", power: "1.5 HP", warranty: "2 Year Motor", rating: 4.5, stock: "In Stock", specs: [["Capacity", "25 kg"], ["Power", "1.5 HP"]], features: ["Compact size", "SS bowl", "Easy operation"], hashtags: ["dough kneader", "atta kneader"] },
    { name: "Sevai/Vermicelli Making Machine", model: "VTSE-DN-806", shortDesc: "Sevai and vermicelli extruder", sub: 7, capacity: "40 kg/hr", power: "1 HP", warranty: "2 Year Motor", rating: 4.5, stock: "In Stock", specs: [["Capacity", "40 kg/hr"], ["Power", "1 HP"]], features: ["Multiple dies", "SS 304", "Easy cleaning"], hashtags: ["sevai machine", "vermicelli machine"] },
    // Vegetable Processing (4)
    { name: "Vegetable Cutting Machine", model: "VTSE-VP-901", shortDesc: "Multi-purpose vegetable cutter", sub: 8, capacity: "200 kg/hr", power: "1 HP", warranty: "2 Year Motor", featured: true, rating: 4.7, stock: "In Stock", specs: [["Capacity", "200 kg/hr"], ["Power", "1 HP"], ["Material", "SS 304"]], features: ["Multiple cutting blades", "SS 304 body", "Easy blade change", "High efficiency"], hashtags: ["vegetable cutter", "veg cutting machine"] },
    { name: "Potato Peeler Machine", model: "VTSE-VP-902", shortDesc: "Automatic potato peeler", sub: 8, capacity: "20 kg/batch", power: "0.5 HP", warranty: "2 Year Motor", rating: 4.6, stock: "In Stock", specs: [["Capacity", "20 kg/batch"], ["Power", "0.5 HP"]], features: ["Abrasive peeling", "Water spray", "Fast operation"], hashtags: ["potato peeler", "vegetable peeler"] },
    { name: "Onion Cutting Machine", model: "VTSE-VP-903", shortDesc: "Automatic onion slicer", sub: 8, capacity: "100 kg/hr", power: "0.5 HP", warranty: "2 Year Motor", rating: 4.5, stock: "In Stock", specs: [["Capacity", "100 kg/hr"], ["Power", "0.5 HP"]], features: ["Tear-free slicing", "SS 304", "Easy clean"], hashtags: ["onion cutter", "onion slicer"] },
    { name: "Vegetable Washer Machine", model: "VTSE-VP-904", shortDesc: "Bubble vegetable washer", sub: 8, capacity: "300 kg/hr", power: "1 HP", warranty: "2 Year Motor", rating: 4.5, stock: "In Stock", specs: [["Capacity", "300 kg/hr"], ["Power", "1 HP"]], features: ["Bubble washing", "Water recycling", "SS 304"], hashtags: ["vegetable washer", "bubble washer"] },
    // Mixing & Grinding (4)
    { name: "Commercial Planetary Mixer 40L", model: "VTSE-MG-1001", shortDesc: "Planetary mixer for bakeries", sub: 9, capacity: "40 Litre", power: "2 HP", warranty: "2 Year Motor", featured: true, rating: 4.7, stock: "In Stock", specs: [["Capacity", "40 L"], ["Type", "Planetary"], ["Power", "2 HP"]], features: ["3 attachments", "Variable speed", "SS bowl", "Gear drive"], hashtags: ["planetary mixer", "commercial mixer", "bakery mixer"] },
    { name: "Pulverizer Machine 5 HP", model: "VTSE-MG-1002", shortDesc: "Heavy duty pulverizer for masala", sub: 9, capacity: "30 kg/hr", power: "5 HP", warranty: "2 Year Motor", rating: 4.6, stock: "In Stock", specs: [["Capacity", "30 kg/hr"], ["Power", "5 HP"], ["Material", "SS 304"]], features: ["Fine grinding", "SS 304 chamber", "Low maintenance"], hashtags: ["pulverizer", "masala grinder", "spice grinder"] },
    { name: "Wet Grinder 15L", model: "VTSE-MG-1003", shortDesc: "Commercial wet grinder for batter", sub: 9, capacity: "15 Litre", power: "1 HP", warranty: "2 Year Motor", rating: 4.5, stock: "In Stock", specs: [["Capacity", "15 L"], ["Type", "Wet Grinder"], ["Power", "1 HP"]], features: ["Stone grinding", "For idli/dosa batter", "SS body"], hashtags: ["wet grinder", "idli batter grinder"] },
    { name: "Ribbon Blender Mixer 100kg", model: "VTSE-MG-1004", shortDesc: "Ribbon blender for powder mixing", sub: 9, capacity: "100 kg/batch", power: "3 HP", warranty: "2 Year Motor", rating: 4.6, stock: "In Stock", specs: [["Capacity", "100 kg/batch"], ["Power", "3 HP"], ["Type", "Ribbon"]], features: ["Uniform mixing", "SS 304 contact", "Powder mixing"], hashtags: ["ribbon blender", "powder mixer"] },
    // Juicers & Liquid (4)
    { name: "Commercial Cold Press Juicer", model: "VTSE-JL-1101", shortDesc: "Slow cold press juicer for juice bars", sub: 10, capacity: "50 fruits/hr", power: "0.5 HP", warranty: "2 Year Motor", featured: true, badge: "Premium", rating: 4.8, stock: "In Stock", specs: [["Type", "Cold Press"], ["Power", "0.5 HP"], ["Material", "SS 304"]], features: ["Slow extraction", "Maximum yield", "No heat damage", "SS 304 body"], hashtags: ["cold press juicer", "commercial juicer", "juicer machine"] },
    { name: "Sugarcane Juice Machine", model: "VTSE-JL-1102", shortDesc: "Heavy duty sugarcane crusher", sub: 10, capacity: "120 kg/hr", power: "2 HP", warranty: "2 Year Motor", rating: 4.7, stock: "In Stock", specs: [["Capacity", "120 kg/hr"], ["Power", "2 HP"], ["Rollers", "3"]], features: ["3 roller crushing", "SS rollers", "High juice yield"], hashtags: ["sugarcane juicer", "sugarcane machine"] },
    { name: "Commercial Blender Mixer", model: "VTSE-JL-1103", shortDesc: "High speed commercial blender", sub: 10, capacity: "2 Litre", power: "1 HP", warranty: "1 Year", rating: 4.5, stock: "In Stock", specs: [["Capacity", "2 L"], ["Power", "1 HP"]], features: ["High speed", "Stainless jar", "Variable speed"], hashtags: ["commercial blender", "mixer blender"] },
    { name: "Milk Shake Machine Double", model: "VTSE-JL-1104", shortDesc: "Double cup milk shake machine", sub: 10, capacity: "2 Cup", power: "0.5 HP", warranty: "1 Year", rating: 4.5, stock: "In Stock", specs: [["Cups", "2"], ["Power", "0.5 HP"]], features: ["Double cup", "Variable speed", "SS cups"], hashtags: ["milkshake machine", "milk shaker"] },
    // Refrigeration (4)
    { name: "Commercial Deep Freezer 500L", model: "VTSE-RF-1201", shortDesc: "Deep freezer for commercial storage", sub: 11, capacity: "500 Litre", power: "0.3 kW", warranty: "2 Year Compressor", featured: true, rating: 4.7, stock: "In Stock", specs: [["Capacity", "500 L"], ["Temp", "-18°C"], ["Material", "SS 304"]], features: ["Deep freezing", "SS 304 body", "Energy efficient", "Lockable lid"], hashtags: ["deep freezer", "commercial freezer"] },
    { name: "Vertical Refrigerator 600L", model: "VTSE-RF-1202", shortDesc: "Vertical display refrigerator", sub: 11, capacity: "600 Litre", power: "0.35 kW", warranty: "2 Year Compressor", rating: 4.6, stock: "In Stock", specs: [["Capacity", "600 L"], ["Temp", "2-8°C"], ["Type", "Vertical"]], features: ["Glass door", "Adjustable shelves", "LED lighting"], hashtags: ["vertical fridge", "display refrigerator"] },
    { name: "Under Counter Chiller", model: "VTSE-RF-1203", shortDesc: "Under counter refrigerator", sub: 11, capacity: "300 Litre", power: "0.25 kW", warranty: "2 Year Compressor", rating: 4.5, stock: "In Stock", specs: [["Capacity", "300 L"], ["Type", "Under Counter"]], features: ["Space saving", "SS worktop", "Drawer access"], hashtags: ["under counter chiller", "chiller"] },
    { name: "Bottle Cooler Display", model: "VTSE-RF-1204", shortDesc: "Bottle cooler with display", sub: 11, capacity: "200 Bottles", power: "0.3 kW", warranty: "2 Year Compressor", rating: 4.5, stock: "In Stock", specs: [["Capacity", "200 Bottles"], ["Type", "Bottle Cooler"]], features: ["Glass door", "LED light", "SS body"], hashtags: ["bottle cooler", "bottle chiller"] },
  ];

  for (const p of products) {
    const mainCat = subToMain[p.sub];
    const subCat = subIds[p.sub];
    await exec(
      `INSERT OR REPLACE INTO "Product" (id, name, model, shortDesc, fullDesc, mainCategoryId, subcategoryId, images, arImages, techSpecs, keyFeatures, capacity, power, warranty, stockStatus, badge, featured, active, viewCount, rating, seoHashtags) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        rid("prod"),
        p.name, p.model, p.shortDesc,
        `${p.name} by Vishvakarma Techno Steel Equipments (VTSE), Rajkot. ${p.shortDesc}. Built with SS 304 food-grade stainless steel for durability and hygiene. Backed by ${p.warranty} warranty and lifetime service support.`,
        mainCat, subCat,
        JSON.stringify([]), JSON.stringify([]),
        JSON.stringify(p.specs), JSON.stringify(p.features),
        p.capacity, p.power, p.warranty, p.stock || "In Stock",
        p.badge || "", p.featured ? 1 : 0, 1,
        Math.floor(Math.random() * 500) + 50, p.rating || 4.5,
        JSON.stringify(p.hashtags),
      ]
    );
  }
  console.log(`${products.length} products seeded.`);

  // 5. SiteContent
  await exec(`INSERT OR REPLACE INTO "SiteContent" (id, sectionAlignments) VALUES (?, ?)`, ["content-1", JSON.stringify({ hero: "center", trustBadges: "center", categories: "center", products: "left", whyVtse: "center", specs: "center", certificates: "center", about: "left", clients: "center", testimonials: "center", contact: "left" })]);

  // 6. FAQs
  const faqs: [string, string][] = [
    ["What materials are used in VTSE equipment?", "All VTSE equipment is manufactured using SS 304 food-grade stainless steel for durability, hygiene, and corrosion resistance. Some specialty products use SS 316."],
    ["Do you provide warranty on your machines?", "Yes, we provide a 1-year comprehensive warranty on most machines, with a 2-year warranty on motors for select products. Lifetime service support is available."],
    ["Do you offer free installation?", "Yes, we provide free installation and demo for all machines across India. Our technicians ensure proper setup and training."],
    ["What is the delivery time for VTSE machines?", "Standard in-stock machines are delivered within 7-15 days. Made-to-order machines take 3-4 weeks depending on customization."],
    ["Can you customize machines as per our requirement?", "Absolutely. We are a manufacturer with 25+ years of experience and can customize capacity, power source, dimensions, and features to suit your needs."],
    ["Do you export machines outside India?", "Yes, we export our commercial kitchen and food processing machines to multiple countries. Contact our export inquiry team for details."],
    ["What is the power source options available?", "Most of our machines are available in electric, LPG gas, and steam heating options. We can configure as per your facility."],
    ["How can I request a quote?", "You can request a quote by filling out the contact form on our website, calling us at +91 99985 28142, or messaging us on WhatsApp."],
  ];
  faqs.forEach((f, i) => exec(`INSERT OR REPLACE INTO "Faq" (id, question, answer, category, "order", active) VALUES (?,?,?,?,?,?)`, [rid("faq"), f[0], f[1], "General", i, 1]));

  // 7. Certificates
  const certs: [string, string, string, string][] = [
    ["ISO 9001:2015 Certified", "Quality Management System certification", "ISO", "2015"],
    ["MSME Registered", "Registered with Ministry of MSME, Govt of India", "MSME", "2020"],
    ["GST Compliant", "Registered under Goods and Services Tax", "GST", "2017"],
    ["Make in India", "Proudly Made in India manufacturer", "Govt of India", "2021"],
  ];
  certs.forEach((c, i) => exec(`INSERT OR REPLACE INTO "Certificate" (id, title, description, image, issuer, date, "order", active) VALUES (?,?,?,?,?,?,?,?)`, [rid("cert"), c[0], c[1], "", c[2], c[3], i, 1]));

  // 8. Clients
  const clients: [string, string, string, string][] = [
    ["Hotel Krishna Palace", "Luxury hotel", "Hospitality", "Rajkot"],
    ["Sarwottam Foods Pvt Ltd", "Namkeen manufacturer", "Food Processing", "Ahmedabad"],
    ["Anand Sweets & Namkeen", "Sweet and namkeen chain", "Food Retail", "Bengaluru"],
    ["Grand Hyatt Kitchen", "5-star hotel kitchen", "Hospitality", "Mumbai"],
    ["Balaji Wafers", "Snack manufacturer", "Food Processing", "Rajkot"],
    ["IIT Bombay Hostel", "Institutional canteen", "Institution", "Mumbai"],
  ];
  clients.forEach((c, i) => exec(`INSERT OR REPLACE INTO "Client" (id, companyName, logo, shortDesc, fullDesc, website, industry, location, established, testimonial, "order", active) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, [rid("client"), c[0], "", c[1], `${c[0]} is a valued client of VTSE. ${c[1]} based in ${c[3]}.`, "", c[2], c[3], "2010", "VTSE machines have been reliable and efficient for our operations. Excellent after-sales support.", i, 1]));

  // 9. Reviews (smart rating)
  const reviews: [string, string, number, string, string][] = [
    ["Rajesh Patel", "Sarwottam Foods", 5, "VTSE namkeen machine has been running flawlessly for 3 years. The build quality is outstanding and service is prompt.", "Ahmedabad"],
    ["Sunita Sharma", "Anand Sweets", 5, "Excellent machines and great after-sales support. Highly recommend VTSE for commercial kitchen equipment.", "Bengaluru"],
    ["Mahesh Joshi", "Hotel Krishna Palace", 4, "Good quality cooking range. Installation was quick and the team was professional.", "Rajkot"],
    ["Imran Khan", "Grand Kitchen", 4, "The continuous fryer is very efficient. Slightly expensive but worth the quality.", "Mumbai"],
    ["Priya Desai", "Balaji Snacks", 5, "Best investment for our snack production. VTSE team understood our needs perfectly.", "Rajkot"],
    ["Vikram Singh", "IIT Hostel", 5, "Durable and reliable equipment for our large-scale canteen. Very satisfied.", "Mumbai"],
  ];
  const smartMap: Record<number, number> = { 1: 3, 2: 4, 3: 3, 4: 4, 5: 5 };
  reviews.forEach((r) => exec(`INSERT OR REPLACE INTO "Review" (id, customerName, companyName, rating, displayRating, reviewText, email, mobile, city, approved, source) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, [rid("rev"), r[0], r[1], r[2], smartMap[r[2]], r[3], "", "", r[4], 1, "website"]));

  // 10. Blogs
  const blogs: any[] = [
    { title: "How to Choose the Right Commercial Deep Fryer for Your Business", subtitle: "A complete buying guide", excerpt: "Selecting the right deep fryer can make or break your snack business. Here's what to consider.", content: "Choosing a commercial deep fryer depends on your production volume, the type of food you fry, available space, and power source. For small restaurants, a batch fryer with 40-50L oil capacity is sufficient. For namkeen and snack manufacturers, a continuous fryer with 300-500 kg/hr capacity is ideal. Always look for SS 304 construction, temperature control, and oil filtration features. VTSE offers a full range of fryers with 1-2 year warranty.", machineName: "Continuous Fryer", machineModel: "VTSE-FR-201", specs: [["Capacity", "500 kg/hr"], ["Power", "15 kW"]], features: ["Continuous frying", "Oil filtration", "Temperature control"], tags: ["fryer", "buying guide", "commercial kitchen"] },
    { title: "SS 304 vs SS 316: Which Stainless Steel is Best for Kitchen Equipment?", subtitle: "Material guide", excerpt: "Understanding the difference between SS 304 and SS 316 helps you make the right investment.", content: "SS 304 is the industry standard for commercial kitchen equipment — it offers excellent corrosion resistance, is food-safe, and cost-effective. SS 316 has added molybdenum which makes it more resistant to salt and acidic environments, ideal for marine and high-acid applications. For most commercial kitchens, SS 304 is more than sufficient and is what VTSE uses across its product range. SS 316 is reserved for specialty applications like vacuum kettles for jam making.", machineName: "Cooking Kettle", machineModel: "VTSE-CK-107", specs: [["Material", "SS 304/316"], ["Use", "Kitchen Equipment"]], features: ["Corrosion resistant", "Food grade", "Durable"], tags: ["ss 304", "material", "stainless steel"] },
  ];
  for (const b of blogs) {
    await exec(`INSERT OR REPLACE INTO "Blog" (id, title, subtitle, excerpt, content, images, videoUrl, youtubeUrl, machineName, machineModel, specs, features, author, tags, featured, active, viewCount) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [rid("blog"), b.title, b.subtitle, b.excerpt, b.content, JSON.stringify([]), "", "", b.machineName, b.machineModel, JSON.stringify(b.specs), JSON.stringify(b.features), "VTSE Team", JSON.stringify(b.tags), 1, 1, Math.floor(Math.random() * 200) + 10]);
  }

  // 11. Social Links
  const socials: [string, string, string, string][] = [
    ["Instagram", "https://www.instagram.com/vishvakarma_techno_steel_india", "Instagram", "#E1306C"],
    ["YouTube", "https://youtube.com/@vishvakarmatechnosteel_india", "Youtube", "#FF0000"],
    ["Facebook", "https://www.facebook.com/VishvakarmaTechnoSteelEquipments/", "Facebook", "#1877F2"],
    ["LinkedIn", "https://www.linkedin.com/in/kksiddhpura", "Linkedin", "#0A66C2"],
    ["WhatsApp", "https://wa.me/919998528142", "MessageCircle", "#25D366"],
  ];
  socials.forEach((s, i) => exec(`INSERT OR REPLACE INTO "SocialLink" (id, platform, url, icon, color, active, "order") VALUES (?,?,?,?,?,?,?)`, [rid("social"), s[0], s[1], s[2], s[3], 1, i]));

  // 12. Footer Contacts
  const contacts: [string, string, string, string, string][] = [
    ["Jatin", "+91 6354441616", "Export Inquiry", "916354441616", "export@vtse.in"],
    ["VTSE Sales", "+91 99985 28142", "Sales Inquiry", "919998528142", "sales@vtse.in"],
  ];
  contacts.forEach((c, i) => exec(`INSERT OR REPLACE INTO "FooterContact" (id, name, phone, role, whatsappNumber, email, active, "order") VALUES (?,?,?,?,?,?,?,?)`, [rid("fc"), c[0], c[1], c[2], c[3], c[4], 1, i]));

  // 13. AI Training
  const aiTraining: [string, string, string][] = [
    ["What is the price of your machines?", "Our machine prices vary based on model, capacity, and customization. Please share your specific requirement via the quote form or WhatsApp us at +91 99985 28142 for a detailed quotation.", "price cost rate quotation"],
    ["Do you provide AMC?", "Yes, we offer Annual Maintenance Contracts (AMC) for all our machines. Our service team provides regular maintenance and prompt support. Contact us for AMC packages.", "amc maintenance service contract"],
    ["Where is your factory located?", "Our manufacturing facility is located in Rajkot, Gujarat, India. Rajkot is a major engineering hub known for quality machine manufacturing.", "factory location address where rajkot"],
    ["What are your business hours?", "We are open Monday to Saturday, 9 AM to 7 PM IST. You can reach us at +91 99985 28142 or sales@vtse.in.", "hours timing open time"],
  ];
  aiTraining.forEach((t) => exec(`INSERT OR REPLACE INTO "AITraining" (id, question, answer, language, keywords, active) VALUES (?,?,?,?,?,?)`, [rid("ai"), t[0], t[1], "en", t[2], 1]));

  // 14. SEO Settings
  const seoSettings: [string, string, string, string, string][] = [
    ["home", "Home", "VTSE - Commercial Kitchen Equipment Manufacturer | Rajkot, India", "Vishvakarma Techno Steel Equipments (VTSE) manufactures commercial kitchen equipments and food processing machinery in Rajkot, India. ISO 9001:2015 certified, 25+ years experience, 500+ machines installed.", "commercial kitchen equipment manufacturer rajkot"],
    ["products", "Products", "Commercial Kitchen & Food Processing Machines | VTSE", "Browse 55+ commercial kitchen and food processing machines from VTSE. SS 304 construction, 1-year warranty, free installation across India.", "commercial kitchen machines food processing"],
    ["about", "About Us", "About VTSE | 25 Years of Kitchen Equipment Manufacturing", "Learn about Vishvakarma Techno Steel Equipments (VTSE) — ISO 9001:2015 certified manufacturer of commercial kitchen equipments in Rajkot, India with 25+ years of experience.", "vtse about company manufacturer"],
    ["contact", "Contact", "Contact VTSE | Commercial Kitchen Equipment Rajkot", "Contact VTSE for commercial kitchen and food processing machines. Call +91 99985 28142, email sales@vtse.in. Located in Rajkot, Gujarat, India.", "contact vtse kitchen equipment rajkot"],
  ];
  seoSettings.forEach((s) => exec(`INSERT OR REPLACE INTO "SeoSetting" (id, pageKey, pageName, seoTitle, metaDescription, focusKeyword) VALUES (?,?,?,?,?,?)`, [rid("seo"), s[0], s[1], s[2], s[3], s[4]]));

  console.log("All data seeded successfully.");
  console.log("Admin login: admin@vtse.in / VTSE@admin2024 / VTSE-2024-VISHVAKARMA");
}

main().catch((e) => { console.error("Seed failed:", e); process.exit(1); });
