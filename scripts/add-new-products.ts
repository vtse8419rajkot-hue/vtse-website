/**
 * Creates NEW refrigeration products via the VTSE admin API.
 * Generates full content (shortDesc, fullDesc, techSpecs, keyFeatures, seoHashtags) + images.
 *
 * Usage: bun run add-new-products.ts <new-products.json>
 */

import jwt from 'jsonwebtoken';

const API_BASE = 'https://vtse-api.vtse-rjt.workers.dev';
const JWT_SECRET = 'vtse-admin-jwt-secret-2024-vishvakarma';
const MAIN_CAT = 'cat-commercial-kitchen';
const SUB_CAT = 'sub-fp-5';

function getToken(): string {
  return jwt.sign(
    { id: 'admin-1', email: 'admin@vtse.com', name: 'Admin' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// ─── Product name generators based on model code ───
function generateName(model: string, href: string): { name: string; type: string; vtseModel: string } {
  const m = model.toUpperCase();
  const url = href.toLowerCase();

  // Deep Freezer - Hard Top (D prefix)
  if (/^D\d+H/i.test(m)) {
    const cap = extractCapacity(m);
    return {
      name: `Deep Freezer ${cap}L Hard Top Commercial Chest ${m}`,
      type: 'deep_freezer',
      vtseModel: `VTSE-DF-${cap}`
    };
  }
  // Deep Freezer - Glass Top (F prefix)
  if (/^F\d+GL/i.test(m) || /^F\d+H/i.test(m)) {
    const cap = extractCapacity(m);
    const scoop = m.includes('SCOOP') ? ' Scooping' : '';
    return {
      name: `Deep Freezer ${cap}L Glass Top${scoop} Display ${m}`,
      type: 'deep_freezer',
      vtseModel: `VTSE-DF-${cap}`
    };
  }
  // Eutectic Freezer (E prefix)
  if (/^E\d+[DG]/i.test(m)) {
    const cap = extractCapacity(m);
    const isGlass = m.includes('GT');
    return {
      name: `Deep Freezer ${cap}L Eutectic ${isGlass ? 'Glass Top' : 'Hard Top'} Chest ${m}`,
      type: 'deep_freezer',
      vtseModel: `VTSE-EF-${cap}`
    };
  }
  // Combination Freezer (B prefix)
  if (/^B\d+H/i.test(m) && url.includes('combination')) {
    const cap = extractCapacity(m);
    return {
      name: `Deep Freezer ${cap}L Combination Chest & Upright ${m}`,
      type: 'deep_freezer',
      vtseModel: `VTSE-CF-${cap}`
    };
  }
  // Freezer on Wheels (G prefix)
  if (/^G\d+H/i.test(m)) {
    const cap = extractCapacity(m);
    return {
      name: `Deep Freezer ${cap}L Chest on Wheels Mobile ${m}`,
      type: 'deep_freezer',
      vtseModel: `VTSE-GF-${cap}`
    };
  }
  // Back Bar (RBW prefix)
  if (/^RBW/i.test(m)) {
    const width = m.includes('95') ? '950mm' : m.includes('135') ? '1350mm' : '';
    return {
      name: `Back Bar Refrigerator ${width} Glass Door ${m}`,
      type: 'back_bar',
      vtseModel: `VTSE-BB-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Ice Machine Cube (KM prefix)
  if (/^KM[-]?\d/i.test(m)) {
    const cap = extractIceCapacity(m);
    if (m.includes('B') && url.includes('storage')) {
      return {
        name: `Ice Machine Storage Bin ${cap}kg Capacity ${m}`,
        type: 'ice_machine',
        vtseModel: `VTSE-IB-${m.replace(/[^0-9]/g,'')}`
      };
    }
    return {
      name: `Ice Machine ${cap}kg/day Cube Maker ${m}`,
      type: 'ice_machine',
      vtseModel: `VTSE-IM-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Ice Flake Machine (FM prefix)
  if (/^FM[-]?\d/i.test(m)) {
    const cap = extractIceCapacity(m);
    return {
      name: `Ice Flake Machine ${cap}kg/day Commercial ${m}`,
      type: 'ice_flake_machine',
      vtseModel: `VTSE-IF-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Ice Machine (IM prefix)
  if (/^IM[-]?\d/i.test(m)) {
    const cap = extractIceCapacity(m);
    return {
      name: `Ice Machine ${cap}kg/day Cube Maker ${m}`,
      type: 'ice_machine',
      vtseModel: `VTSE-IM-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Ice Dispenser (DCM prefix)
  if (/^DCM/i.test(m)) {
    return {
      name: `Ice Dispenser ${m} Commercial Counter Top`,
      type: 'ice_machine',
      vtseModel: `VTSE-ID-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Storage Bin (B prefix, storage URL)
  if (/^B\d/i.test(m) && url.includes('storage')) {
    return {
      name: `Ice Machine Storage Bin ${m} SS 304`,
      type: 'ice_machine',
      vtseModel: `VTSE-IB-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Pastry (PTW prefix)
  if (/^P?PTW/i.test(m)) {
    const size = m.includes('15') ? '1500mm' : m.includes('12') ? '1200mm' : m.includes('09') ? '900mm' : m.includes('06') ? '600mm' : '';
    return {
      name: `Pastry Display Cabinet ${size} Refrigerated ${m}`,
      type: 'pastry_cabinet',
      vtseModel: `VTSE-PC-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Preparation Table (RTSW prefix)
  if (/^RTSW/i.test(m)) {
    return {
      name: `Refrigerated Preparation Table ${m} Salad Pizza`,
      type: 'preparation_table',
      vtseModel: `VTSE-PT-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Vending Machine (VMW prefix)
  if (/^VMW/i.test(m)) {
    return {
      name: `Vending Machine Snack Beverage Combo ${m}`,
      type: 'vending_machine',
      vtseModel: `VTSE-VM-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Vertical Freezer (SRF prefix)
  if (/^SRF/i.test(m)) {
    const cap = extractCapacity(m);
    return {
      name: `Vertical Freezer ${cap}L Glass Door Display ${m}`,
      type: 'vertical_freezer',
      vtseModel: `VTSE-VF-${cap}`
    };
  }
  // Visi Cooler (SRC prefix)
  if (/^SRC/i.test(m)) {
    const cap = extractCapacity(m);
    return {
      name: `Visi Cooler ${cap}L Glass Door Display ${m}`,
      type: 'visi_cooler',
      vtseModel: `VTSE-VC-${cap}`
    };
  }
  // Visi Cooler counter top (CPS prefix)
  if (/^CPS/i.test(m)) {
    const cap = extractCapacity(m);
    return {
      name: `Visi Cooler ${cap}L Counter Top Curved Glass ${m}`,
      type: 'visi_cooler',
      vtseModel: `VTSE-VC-${cap}`
    };
  }
  // Dishwasher (WBY/WBM prefix)
  if (/^WB[YM]/i.test(m)) {
    if (m.includes('1080') || m.includes('T')) {
      return {
        name: `Hood Type Commercial Dishwasher ${m} 1080 Racks/hr`,
        type: 'dishwasher',
        vtseModel: `VTSE-DW-${m.replace(/[^0-9]/g,'')}`
      };
    }
    return {
      name: `Undercounter Dishwasher 50 Racks/hr ${m}`,
      type: 'dishwasher',
      vtseModel: `VTSE-DW-${m.replace(/[^0-9]/g,'')}`
    };
  }
  // Glass Washer
  if (/GLASS/i.test(m)) {
    return {
      name: `Glass Washer 40 Racks/hr Bar Glass Cleaner ${m}`,
      type: 'glass_washer',
      vtseModel: `VTSE-GW-40`
    };
  }

  // Default
  return {
    name: `Commercial Refrigeration Unit ${m}`,
    type: 'other',
    vtseModel: `VTSE-CR-${m.replace(/[^0-9]/g,'')}`
  };
}

function extractCapacity(model: string): number {
  const m = model.match(/(\d{2,4})/);
  if (!m) return 0;
  const num = parseInt(m[1]);
  // Heuristic: deep freezers are 70-1250L, visi coolers 20-1800L
  if (num < 20) return num * 10;
  if (num > 2000) return Math.floor(num / 10);
  return num;
}

function extractIceCapacity(model: string): number {
  const m = model.match(/(\d{2,4})/);
  if (!m) return 0;
  const num = parseInt(m[1]);
  // Ice machines: 30-900 kg/day; storage bins: 80-1000 kg
  if (num > 900) return Math.floor(num / 2);
  return num;
}

// ─── Content generators (simplified from main script) ───
const TYPE_LABELS: Record<string, string> = {
  visi_cooler: 'Visi Cooler', deep_freezer: 'Deep Freezer', vertical_freezer: 'Vertical Freezer',
  ice_machine: 'Ice Machine', ice_flake_machine: 'Ice Flake Machine', pastry_cabinet: 'Pastry Cabinet',
  preparation_table: 'Preparation Table', supermarket: 'Supermarket Refrigeration Unit',
  under_counter: 'Under Counter Refrigerator', upright_freezer: 'Upright Freezer',
  upright_refrigerator: 'Upright Refrigerator', medical_refrigerator: 'Medical Refrigerator',
  vaccine_freezer: 'Vaccine Freezer', water_cooler: 'Water Cooler', water_dispenser: 'Water Dispenser',
  back_bar: 'Back Bar Refrigerator', dishwasher: 'Commercial Dishwasher', glass_washer: 'Glass Washer',
  vending_machine: 'Vending Machine', other: 'Commercial Refrigeration Unit',
};

function generateShortDesc(name: string, type: string, model: string): string {
  const label = TYPE_LABELS[type] || 'Commercial Refrigeration Unit';
  return `The ${name} is a premium ${label.toLowerCase()} engineered by Vishvakarma Techno Steel Equipments (VTSE) for commercial use. Featuring energy-efficient compressor technology and SS 304 food-grade construction, this unit ensures reliable performance for restaurants, hotels, supermarkets, and food service establishments.\n\nAlso searched as: व्यावसायिक, વ્યાવસાયિક, industrial, heavy duty, ${label.toLowerCase()}, commercial refrigerator, SS 304 stainless steel, food grade, hygienic, energy saving, ${model}`;
}

function generateFullDesc(name: string, type: string, model: string): string {
  const label = TYPE_LABELS[type] || 'Commercial Refrigeration Unit';
  return `The ${name} is a high-performance ${label.toLowerCase()} manufactured by Vishvakarma Techno Steel Equipments (VTSE), designed to meet the rigorous demands of commercial kitchens, food retail, hospitality, and pharmaceutical sectors across India. Carrying the model designation ${model}, this appliance combines robust engineering with food-grade construction to deliver consistent performance in high-traffic environments.

Built with a heavy-duty exterior and precision-engineered interior, the ${label.toLowerCase()} features a corrosion-resistant body that withstands daily commercial use. The cabinet is insulated with high-density CFC-free polyurethane foam that minimizes thermal leakage, ensuring the interior maintains consistent temperatures even during frequent door openings. The door configuration is equipped with a self-closing mechanism and magnetic gasket seal to lock in cold air and reduce energy consumption.

Powering the ${label.toLowerCase()} is a branded hermetically sealed compressor with eco-friendly refrigerant (R134a/R290/R404a depending on model), engineered for low noise operation and reduced electricity consumption. The cooling system distributes cold air uniformly across all shelves, eliminating warm spots and ensuring product safety. An automatic defrost function prevents ice build-up, reducing maintenance downtime.

User-friendly features include an adjustable digital temperature controller with a clear LED display, allowing operators to set and monitor the ideal storage temperature for their specific products. Internal LED lighting illuminates the contents for easy visibility, while adjustable PVC-coated wire shelves can be repositioned to accommodate items of varying sizes. The unit sits on heavy-duty castor wheels for effortless repositioning during cleaning or layout changes.

Every ${label.toLowerCase()} from VTSE is built to comply with Indian and international safety standards, with electrical components that are CE-certified and a refrigeration circuit pressure-tested at the factory. The unit carries a comprehensive 1-year warranty on the compressor and other parts, backed by VTSE's pan-India service network. Optional AMC (Annual Maintenance Contract) packages are available for businesses seeking priority on-site support.

Vishvakarma Techno Steel Equipments (VTSE) has been a trusted name in commercial kitchen and refrigeration equipment manufacturing for over two decades. With an in-house fabrication facility, stringent quality control protocols, and a commitment to using only food-grade SS 304 stainless steel, VTSE delivers equipment that food service professionals rely on day after day. The ${name} continues this tradition—offering dependable performance, energy efficiency, and value for money that makes it the preferred choice for discerning buyers nationwide.`;
}

function generateTechSpecs(name: string, type: string, model: string): [string, string][] {
  const label = TYPE_LABELS[type] || 'Commercial Refrigeration Unit';
  const specs: [string, string][] = [
    ['Brand', 'Vishvakarma Techno Steel Equipments (VTSE)'],
    ['Model', model],
    ['Product Type', label],
    ['Body Material', 'SS 304 Stainless Steel (food-grade)'],
    ['Insulation', 'High-density CFC-free PUF (40-45 kg/m³)'],
    ['Refrigerant', 'R134a / R290 / R404a (eco-friendly)'],
    ['Compressor', 'Hermetically sealed, branded'],
    ['Power Supply', '220V / 50Hz, Single Phase'],
    ['Temperature Control', 'Digital thermostat with LED display'],
    ['Defrost System', 'Automatic with auto-condensate evaporation'],
    ['Lighting', 'Interior LED lighting'],
    ['Shelving', 'Adjustable PVC-coated wire shelves'],
    ['Mobility', 'Heavy-duty castor wheels (2 with brake)'],
    ['Warranty', '1 Year comprehensive + compressor warranty'],
  ];

  // Add type-specific specs
  const typeSpecs: Record<string, [string, string][]> = {
    deep_freezer: [
      ['Temperature Range', '-18°C to -22°C'],
      ['Cooling System', 'Static (direct cooling)'],
      ['Lid Type', 'Hard-top solid OR glass-top display'],
    ],
    ice_machine: [
      ['Ice Type', 'Cube / Crescent / Flake'],
      ['Production Capacity', '30-470 kg/day'],
      ['Storage Bin', 'Integrated food-grade SS'],
    ],
    ice_flake_machine: [
      ['Ice Type', 'Soft flake ice (-0.5°C)'],
      ['Production Capacity', '80-1000 kg/day'],
      ['Evaporator', 'Vertical auger stainless steel'],
    ],
    visi_cooler: [
      ['Temperature Range', '2°C to 8°C'],
      ['Cooling System', 'Forced-air (fan-assisted)'],
      ['Glass Door', 'Double-glazed tempered, heated'],
    ],
    back_bar: [
      ['Temperature Range', '2°C to 8°C'],
      ['Door', 'Double-glazed glass, self-closing'],
    ],
    pastry_cabinet: [
      ['Temperature Range', '2°C to 10°C'],
      ['Humidity Control', 'Adjustable'],
    ],
    vertical_freezer: [
      ['Temperature Range', '-18°C to -22°C'],
      ['Door', 'Triple-glazed heated glass'],
    ],
    dishwasher: [
      ['Wash Cycle', '60-180 seconds per rack'],
      ['Rinse Temperature', '82°C+ (sanitizing)'],
    ],
    glass_washer: [
      ['Wash Cycle', '60-120 seconds per rack'],
      ['Rinse Option', 'Hot or cold'],
    ],
    preparation_table: [
      ['Pan Well Temp', '1°C to 4°C'],
      ['Cabinet Temp', '2°C to 8°C'],
    ],
    vending_machine: [
      ['Zones', 'Separate chilled + ambient'],
      ['Payment', 'Cashless ready'],
    ],
  };

  if (typeSpecs[type]) specs.splice(4, 0, ...typeSpecs[type]);
  return specs;
}

function generateKeyFeatures(type: string): string[] {
  const base = [
    'Heavy-duty SS 304 food-grade stainless steel construction',
    'Eco-friendly refrigerant with branded hermetic compressor',
    'High-density PUF insulation minimizes thermal leakage',
    'Digital temperature controller with LED display',
    'Automatic defrost system with auto-condensate evaporation',
    'Interior LED lighting for clear visibility',
    'Adjustable PVC-coated wire shelves',
    'Heavy-duty castor wheels (2 with brake)',
    'Self-closing door with magnetic gasket seal',
    'Corrosion-resistant exterior for Indian climates',
    'Factory pressure-tested refrigeration circuit',
    '1-year warranty with pan-India service network',
  ];
  return base;
}

function generateSeoHashtags(name: string, type: string, model: string): string[] {
  const label = TYPE_LABELS[type] || 'CommercialRefrigeration';
  const camelLabel = label.replace(/\s+/g, '');
  return [
    camelLabel, `VTSE${camelLabel}`, 'CommercialRefrigeration',
    'VishvakarmaTechnoSteelEquipments', 'FoodGradeEquipment', 'SS304StainlessSteel',
    'EnergyEfficient', 'MadeInIndia', 'CommercialKitchenEquipment', 'HeavyDuty',
    model.replace(/[^a-zA-Z0-9]/g, ''), 'CommercialKitchen', 'IndiaManufacturer',
    'WholesalePrice', 'RestaurantEquipment', 'HotelEquipment', 'CateringEquipment',
  ];
}

// ─── Main ───
async function addNewProducts(candidatesFile: string) {
  const candidates = JSON.parse(await Bun.file(candidatesFile).text());
  console.log(`Adding ${candidates.length} new products...`);

  const token = getToken();
  let success = 0, fail = 0;

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const { name, type, vtseModel } = generateName(c.model, c.href);
    const imageB64 = c.image_b64 || '';

    const productData: any = {
      id: 'prod-new-' + Date.now().toString(36) + '-' + i,
      name,
      model: vtseModel,
      mainCategoryId: MAIN_CAT,
      subcategoryId: SUB_CAT,
      images: imageB64 ? [imageB64] : [],
      shortDesc: generateShortDesc(name, type, vtseModel),
      fullDesc: generateFullDesc(name, type, vtseModel),
      techSpecs: generateTechSpecs(name, type, vtseModel),
      keyFeatures: generateKeyFeatures(type),
      seoHashtags: generateSeoHashtags(name, type, vtseModel),
      capacity: extractCapacity(c.model) + ' L',
      power: '220V/50Hz',
      warranty: '1 Year',
      stockStatus: 'In Stock',
      badge: 'New',
      featured: false,
      active: true,
      rating: 4.5,
    };

    try {
      const resp = await fetch(`${API_BASE}/api/admin/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(productData),
      });

      if (!resp.ok) {
        const text = await resp.text();
        console.error(`[${i+1}/${candidates.length}] FAIL ${c.model}: ${resp.status} ${text.substring(0,200)}`);
        fail++;
      } else {
        console.log(`[${i+1}/${candidates.length}] OK ${c.model} -> ${name.substring(0,60)} [${type}]`);
        success++;
      }
    } catch (e: any) {
      console.error(`[${i+1}/${candidates.length}] ERROR ${c.model}: ${e.message}`);
      fail++;
    }

    await new Promise(r => setTimeout(r, 300));
  }

  console.log(`\nDone: ${success} success, ${fail} fail out of ${candidates.length}`);
}

const file = process.argv[2];
if (!file) {
  console.error('Usage: bun run add-new-products.ts <candidates.json>');
  process.exit(1);
}

addNewProducts(file).catch(e => { console.error(e); process.exit(1); });
