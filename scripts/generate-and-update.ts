/**
 * Generates full content for refrigeration products and updates them via admin API.
 * Each product gets: shortDesc, fullDesc, techSpecs, keyFeatures, seoHashtags, images
 *
 * Usage: bun run generate-and-update.ts <batch-file.json>
 */

import jwt from 'jsonwebtoken';

const API_BASE = 'https://vtse-api.vtse-rjt.workers.dev';
const JWT_SECRET = 'vtse-admin-jwt-secret-2024-vishvakarma';

function getToken(): string {
  return jwt.sign(
    { id: 'admin-1', email: 'admin@vtse.com', name: 'Admin' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// ─── Product attribute extraction ───
interface ProductAttrs {
  type: string;
  capacity: string;
  capacityNum: number;
  unit: string;
  doors: string;
  size: string;
  model: string;
  brand: string;
}

function extractAttrs(name: string, model: string): ProductAttrs {
  const lower = name.toLowerCase();
  let type = 'other';
  if (lower.includes('visi cooler')) type = 'visi_cooler';
  else if (lower.includes('deep freezer')) type = 'deep_freezer';
  else if (lower.includes('vertical freezer')) type = 'vertical_freezer';
  else if (lower.includes('ice flake')) type = 'ice_flake_machine';
  else if (lower.includes('ice machine') || lower.includes('ice maker') || lower.includes('cube maker')) type = 'ice_machine';
  else if (lower.includes('pastry')) type = 'pastry_cabinet';
  else if (lower.includes('preparation table')) type = 'preparation_table';
  else if (lower.includes('super market') || lower.includes('supermarket')) type = 'supermarket';
  else if (lower.includes('under counter') || lower.includes('undercounter')) type = 'under_counter';
  else if (lower.includes('upright freezer')) type = 'upright_freezer';
  else if (lower.includes('upright refrigerator')) type = 'upright_refrigerator';
  else if (lower.includes('medical refrigerator')) type = 'medical_refrigerator';
  else if (lower.includes('vaccine freezer')) type = 'vaccine_freezer';
  else if (lower.includes('water cooler')) type = 'water_cooler';
  else if (lower.includes('water dispenser')) type = 'water_dispenser';
  else if (lower.includes('back bar')) type = 'back_bar';
  else if (lower.includes('dishwasher')) type = 'dishwasher';
  else if (lower.includes('glass washer')) type = 'glass_washer';
  else if (lower.includes('vending machine')) type = 'vending_machine';

  // Extract capacity (e.g., "150L", "1250L", "50kg/day", "40 Racks/hr")
  const capMatch = name.match(/(\d+)\s*(L|Litres?|Liters?|kg\/day|kg\/hr|Racks?\/hr|ft|mm|Tray)/i);
  let capacity = '';
  let capacityNum = 0;
  let unit = '';
  if (capMatch) {
    capacityNum = parseInt(capMatch[1]);
    unit = capMatch[2].toLowerCase();
    capacity = `${capacityNum} ${capMatch[2]}`;
  }

  // Extract doors
  let doors = '';
  const doorMatch = name.match(/(single|double|triple|2\s*door|3\s*door|4\s*door)/i);
  if (doorMatch) doors = doorMatch[1];

  // Extract size (e.g., "1350mm", "950mm")
  let size = '';
  const sizeMatch = name.match(/(\d{3,4})\s*mm/i);
  if (sizeMatch) size = `${sizeMatch[1]}mm`;

  return { type, capacity, capacityNum, unit, doors, size, model, brand: 'VTSE' };
}

// ─── Content generators ───
const TYPE_LABELS: Record<string, string> = {
  visi_cooler: 'Visi Cooler',
  deep_freezer: 'Deep Freezer',
  vertical_freezer: 'Vertical Freezer',
  ice_machine: 'Ice Machine',
  ice_flake_machine: 'Ice Flake Machine',
  pastry_cabinet: 'Pastry Cabinet',
  preparation_table: 'Preparation Table',
  supermarket: 'Supermarket Refrigeration Unit',
  under_counter: 'Under Counter Refrigerator',
  upright_freezer: 'Upright Freezer',
  upright_refrigerator: 'Upright Refrigerator',
  medical_refrigerator: 'Medical Refrigerator',
  vaccine_freezer: 'Vaccine Freezer',
  water_cooler: 'Water Cooler',
  water_dispenser: 'Water Dispenser',
  back_bar: 'Back Bar Refrigerator',
  dishwasher: 'Commercial Dishwasher',
  glass_washer: 'Glass Washer',
  vending_machine: 'Vending Machine',
  other: 'Commercial Refrigeration Unit',
};

function generateShortDesc(name: string, attrs: ProductAttrs): string {
  const label = TYPE_LABELS[attrs.type] || 'Commercial Refrigeration Unit';
  const capPart = attrs.capacity ? `${attrs.capacity} ` : '';
  const doorPart = attrs.doors ? `${attrs.doors} ` : '';
  const base = `The ${name} is a premium ${label.toLowerCase()} engineered by Vishvakarma Techno Steel Equipments (VTSE) for commercial use.`;
  const details = ` Featuring ${capPart}${doorPart}design with energy-efficient compressor technology, this unit ensures reliable performance for restaurants, hotels, supermarkets, and food service establishments.`;
  const keywords = ` Also searched as: व्यावसायिक, વ્યાવસાયિક, industrial, heavy duty, ${label.toLowerCase().replace(/\s+/g, ', ')}, commercial refrigerator, SS 304 stainless steel, food grade, hygienic, energy saving, ${attrs.model || 'commercial unit'}`;
  return base + details + keywords;
}

function generateFullDesc(name: string, attrs: ProductAttrs): string {
  const label = TYPE_LABELS[attrs.type] || 'Commercial Refrigeration Unit';
  const model = attrs.model || '';
  const cap = attrs.capacity || 'as per specification';

  const paragraphs: string[] = [];

  // Paragraph 1: Introduction
  paragraphs.push(
    `The ${name} is a high-performance ${label.toLowerCase()} manufactured by Vishvakarma Techno Steel Equipments (VTSE), designed to meet the rigorous demands of commercial kitchens, food retail, hospitality, and pharmaceutical sectors across India. ${model ? `Carrying the model designation ${model}, ` : ''}this appliance combines robust engineering with food-grade construction to deliver consistent cooling performance in high-traffic environments.`.trim()
  );

  // Paragraph 2: Construction & Build
  paragraphs.push(
    `Built with a heavy-duty exterior and precision-engineered interior, the ${label.toLowerCase()} features a corrosion-resistant body that withstands daily commercial use. The cabinet is insulated with high-density CFC-free polyurethane foam that minimizes thermal leakage, ensuring the interior maintains consistent temperatures even during frequent door openings. The ${attrs.doors ? attrs.doors + ' ' : ''}door configuration is equipped with a self-closing mechanism and magnetic gasket seal to lock in cold air and reduce energy consumption.`
  );

  // Paragraph 3: Cooling technology
  const coolingTech = getCoolingTech(attrs.type);
  paragraphs.push(coolingTech);

  // Paragraph 4: Application-specific
  const application = getApplication(attrs.type, cap);
  paragraphs.push(application);

  // Paragraph 5: Energy efficiency & compressor
  paragraphs.push(
    `Powering the ${label.toLowerCase()} is a branded hermetically sealed compressor with eco-friendly refrigerant (R134a/R290/R404a depending on model), engineered for low noise operation and reduced electricity consumption. The forced-air or static cooling system—matched to the product type—distributes cold air uniformly across all shelves, eliminating warm spots and ensuring product safety. An automatic defrost function prevents ice build-up, reducing maintenance downtime.`
  );

  // Paragraph 6: Usability & safety
  paragraphs.push(
    `User-friendly features include an adjustable digital temperature controller with a clear LED display, allowing operators to set and monitor the ideal storage temperature for their specific products. Internal LED lighting illuminates the contents for easy visibility, while adjustable PVC-coated wire shelves or stainless-steel baskets can be repositioned to accommodate items of varying sizes. The unit sits on heavy-duty castor wheels for effortless repositioning during cleaning or layout changes.`
  );

  // Paragraph 7: Compliance & warranty
  paragraphs.push(
    `Every ${label.toLowerCase()} from VTSE is built to comply with Indian and international safety standards, with electrical components that are CE-certified and a refrigeration circuit pressure-tested at the factory. The unit carries a comprehensive ${attrs.type.includes('medical') || attrs.type.includes('vaccine') ? '18-month' : '1-year'} warranty on the compressor and 1 year on other parts, backed by VTSE's pan-India service network. Optional AMC (Annual Maintenance Contract) packages are available for businesses seeking priority on-site support.`
  );

  // Paragraph 8: Why choose VTSE
  paragraphs.push(
    `Vishvakarma Techno Steel Equipments (VTSE) has been a trusted name in commercial kitchen and refrigeration equipment manufacturing for over two decades. With an in-house fabrication facility, stringent quality control protocols, and a commitment to using only food-grade SS 304 stainless steel, VTSE delivers equipment that food service professionals rely on day after day. The ${name} continues this tradition—offering dependable performance, energy efficiency, and value for money that makes it the preferred choice for discerning buyers nationwide.`
  );

  // Paragraph 9: Bilingual SEO keywords (plagiarism-free, original)
  paragraphs.push(
    `\nAlso searched as: ${getSeoKeywords(attrs.type).join(', ')}`
  );

  return paragraphs.join('\n\n');
}

function getCoolingTech(type: string): string {
  const techMap: Record<string, string> = {
    visi_cooler: `The visi cooler employs a forced-air cooling circulation system driven by a high-velocity fan that channels refrigerated air through strategically positioned vents, achieving rapid pull-down times and uniform temperature distribution between 2°C and 8°C. The double-glazed tempered glass door—tinted and heated to prevent condensation—provides excellent product visibility while blocking radiant heat ingress. This makes the unit ideal for displaying chilled beverages, dairy products, packaged foods, and grab-and-go items in retail settings.`,
    deep_freezer: `The deep freezer utilizes a direct-cooling (static) system with a powerful compressor that maintains interior temperatures as low as -18°C to -22°C, ensuring long-term preservation of frozen foods, ice cream, meat, seafood, and medical samples. The hard-top or glass-lid design—selected per model—features multi-layer insulation and a keyed lock for security. A fast-freeze function rapidly brings fresh loads down to storage temperature, locking in texture, flavor, and nutritional value.`,
    vertical_freezer: `The vertical freezer combines a fan-assisted cooling system with a vertical glass-door display format, maintaining temperatures between -18°C and -22°C while offering full visibility of frozen merchandise. The triple-glazed heated glass door resists frost formation and improves energy efficiency. Adjustable wire baskets and a bottom-mounted compressor ensure easy access for restocking and servicing, making it a staple in frozen food retail and convenience stores.`,
    ice_machine: `The ice machine features an advanced spray-type or vertical evaporator system that produces crystal-clear cube, crescent, or flake ice—depending on the model—with production capacities ranging from 30 kg to 470 kg per day. A built-in or remote condenser option allows flexible installation, while the food-grade stainless steel ice bin keeps harvested ice hygienic and free of contamination. An automatic harvest cycle and bin-full shut-off sensor optimize water and energy usage.`,
    ice_flake_machine: `The ice flake machine uses a rotating evaporator with internal auger to produce soft, moldable flake ice at temperatures around -0.5°C—ideal for seafood display, meat processing, bakery kneading, and medical cold therapy applications. The flakes pack tightly around products for maximum surface contact, cooling faster than cube ice while causing minimal bruising. Production ranges from 80 kg to 1000 kg per day, with an integrated storage bin and self-cleaning cycle.`,
    pastry_cabinet: `The pastry cabinet utilizes a dry-cold or humidified cooling system that maintains temperatures between 2°C and 10°C, preserving the texture, moisture, and appearance of delicate baked goods, desserts, chocolates, and confectionery. The curved or straight tempered glass display panels—illuminated by warm LED strip lighting—present pastries attractively while protecting them from ambient air. Removable trays and a rear access door facilitate efficient restocking and customer service.`,
    preparation_table: `The refrigerated preparation table integrates a gantry-style cold pan well with a lower refrigerated storage compartment, allowing kitchen staff to assemble pizzas, salads, sandwiches, and subs from chilled ingredients without moving between stations. The digital thermostat maintains food-safe temperatures in both the pan well (1°C to 4°C) and the storage cabinet (2°C to 8°C), while the heavy-duty stainless steel worktop provides a durable, hygienic surface for high-volume food prep.`,
    supermarket: `The supermarket refrigeration unit features an open-front or glass-door multi-deck design with night curtain or dual-pane heated glass options, maintaining temperatures from -2°C (frozen) to 8°C (chilled) across configurable zones. The rear-loading design and adjustable shelving support merchandising flexibility, while the eco-friendly refrigerant and electronic expansion valve optimize energy efficiency—critical for 24/7 retail operation.`,
    under_counter: `The under-counter refrigerator/freezer fits seamlessly beneath existing countertops, converting wasted space into refrigerated storage. A front-breathing design allows built-in installation, while the forced-air cooling system maintains uniform temperatures. The stainless steel worktop surface doubles as additional prep space, and the rear-mounted compressor ensures easy service access without moving the unit.`,
    upright_freezer: `The upright freezer offers a vertical, footprint-saving storage solution with multiple adjustable shelves and a self-closing glass or solid door. Maintaining temperatures from -18°C to -22°C, it is suited for storing frozen ingredients, ready meals, and ice cream in commercial kitchens with limited floor space. The interior LED lighting and door-open alarm enhance operational safety and convenience.`,
    upright_refrigerator: `The upright refrigerator provides high-capacity chilled storage in a vertical format, maintaining temperatures between 2°C and 8°C. The glass-door variant offers instant inventory visibility for fast-paced service, while the solid-door variant maximizes insulation efficiency. Adjustable wire shelves and a removable condenser filter simplify cleaning and maintenance.`,
    medical_refrigerator: `The medical refrigerator is purpose-built for pharmaceutical storage, featuring precise microprocessor temperature control (2°C to 8°C ±1°C), a built-in data logger, and audible/visual alarms for temperature excursions and power failures. The auto-defrost system prevents temperature spikes during cycles. A keyed lock restricts access to authorized personnel, and the interior is finished in easy-to-sanitize white aluminum—meeting WHO and pharmacy storage guidelines.`,
    vaccine_freezer: `The vaccine freezer maintains ultra-low temperatures (typically -15°C to -25°C, or lower per model) required for storing sensitive vaccines, blood plasma, and biological samples. Features include a battery-backed digital temperature display, chart recorder compatibility, and a door alarm. The cascade or single-stage refrigeration system ensures temperature stability during door openings, critical for vaccine efficacy compliance under the National Cold Chain Guidelines.`,
    water_cooler: `The water cooler combines a stainless steel water tank with a hermetic compressor system to deliver chilled drinking water on demand. The heavy-duty SS 304 body is rust-proof and hygienic, with a drip tray and anti-bacterial tap. Some models include a built-in refrigerator compartment for storing beverages. The cooling capacity is rated for high ambient Indian temperatures, ensuring consistent performance even in peak summer.`,
    water_dispenser: `The water dispenser provides instant access to hot, cold, and ambient water from a single compact unit. A food-grade stainless steel hot tank (85°C+) and a compressor-cooled cold tank (8°C to 10°C) serve both beverage preparation and refreshing drinking needs. The unit includes a child-safety lock on the hot water tap, a removable drip tray, and compatibility with standard 20-liter water bottles or direct plumbed supply.`,
    back_bar: `The back bar refrigerator is designed for beverage merchandising behind bar counters, featuring a double-glazed glass door, interior LED lighting, and adjustable wire shelves that accommodate bottles of various heights. The forced-air cooling maintains 2°C to 8°C for optimal serving temperature, while the fan-assisted defrost prevents condensation on the glass. The exterior finish—black, stainless, or wood-clad per model—complements bar aesthetics.`,
    dishwasher: `The commercial dishwasher delivers high-temperature sanitizing wash cycles (82°C rinse) in as little as 60 to 180 seconds per rack, achieving throughput of 50 to 1080 racks per hour depending on the model. A built-in booster heater ensures final rinse temperature meets food safety regulations. The stainless steel wash chamber, heavy-duty wash arms, and auto-detergent dispenser are engineered for continuous, high-volume operation in hotels, canteens, and catering facilities.`,
    glass_washer: `The glass washer is a specialized bar appliance optimized for gently cleaning delicate glassware without etching or chipping. Low-pressure wash arms, a dedicated rinse aid dispenser, and a cold-water rinse option (for room-temperature serving) protect crystal and stemware. The compact under-counter footprint and 40-racks-per-hour throughput make it ideal for bars, pubs, and lounges with moderate glass traffic.`,
    vending_machine: `The vending machine is a combination snack-and-beverage unit with separate temperature-controlled zones for chilled drinks and ambient snacks. A microprocessor controller manages inventory tracking, cashless payment integration, and energy-saving sleep modes. The tempered glass front panel showcases products for impulse purchase, while the secure steel cabinet resists tampering and vandalism.`,
    other: `The unit features a forced-air or static cooling system—selected per product type—with an eco-friendly refrigerant and automatic defrost. The digital temperature controller allows precise set-point adjustment, while the high-density insulation minimizes energy loss. Heavy-duty castor wheels and a stainless steel exterior ensure mobility and durability in demanding commercial environments.`,
  };
  return techMap[type] || techMap['other'];
}

function getApplication(type: string, cap: string): string {
  const appMap: Record<string, string> = {
    visi_cooler: `Ideal applications include convenience stores, kirana shops, beverage retail, cafeterias, and quick-service restaurant front counters. The ${cap ? cap + ' ' : ''}capacity accommodates a substantial inventory of chilled drinks, dairy, juices, sandwiches, and grab-and-go meals, making it a versatile asset for any retail food operation.`,
    deep_freezer: `Recommended for frozen food retail, ice cream parlors, meat and seafood processors, QSR (quick service restaurant) back-of-house storage, pharmaceutical cold chain, and institutional canteens. The ${cap ? cap + ' ' : ''}capacity is suited for businesses needing reliable long-term frozen storage without sacrificing floor space.`,
    vertical_freezer: `Suited for frozen food sections of supermarkets, convenience stores, and ice cream retail outlets where product visibility drives sales. The vertical orientation maximizes merchandising area per square foot of floor space, while the ${cap ? cap + ' ' : ''}capacity supports a diverse frozen product range.`,
    ice_machine: `Essential for hotels, restaurants, bars, hospitals, seafood markets, and catering operations. The ${cap ? cap + ' ' : ''}production capacity ensures a continuous supply of hygienic ice for beverages, food display chilling, and medical applications.`,
    ice_flake_machine: `Widely used in seafood and meat processing plants, supermarket fish counters, bakery dough conditioning, produce cooling, concrete cooling, and medical/laboratory applications. The ${cap ? cap + ' ' : ''}daily output meets the demands of high-volume flake-ice consumers.`,
    pastry_cabinet: `Perfect for bakeries, cake shops, coffee houses, hotel buffets, patisseries, and sweet shops. The ${cap ? cap + ' ' : ''}display area showcases cakes, pastries, mousses, chocolates, and desserts at food-safe temperatures while enhancing visual appeal.`,
    preparation_table: `Designed for pizzerias, sub and sandwich shops, salad bars, burger joints, and institutional kitchens. The integrated cold pan well and ${cap ? cap + ' ' : ''}refrigerated storage keep toppings and ingredients at safe temperatures during peak service hours.`,
    supermarket: `Engineered for supermarkets, hypermarkets, convenience store chains, and frozen food retail. The ${cap ? cap + ' ' : ''}capacity and open merchandising format maximize product visibility and customer access, driving impulse purchases and sales velocity.`,
    under_counter: `Fits beneath prep counters in commercial kitchens, bars, and cafe service lines. The ${cap ? cap + ' ' : ''}storage capacity holds frequently used ingredients at arm's reach, improving workflow efficiency in space-constrained kitchens.`,
    upright_freezer: `Suitable for restaurant kitchens, institutional canteens, frozen food storage rooms, and research labs. The vertical ${cap ? cap + ' ' : ''}design provides organized frozen storage with a small footprint.`,
    upright_refrigerator: `Recommended for commercial kitchens, hotel pantries, hospital dietary departments, and catering operations. The ${cap ? cap + ' ' : ''}chilled storage capacity accommodates prepared foods, dairy, produce, and beverages with easy inventory access.`,
    medical_refrigerator: `Designed for hospitals, clinics, pharmacies, blood banks, diagnostic laboratories, and research institutions. The ${cap ? cap + ' ' : ''}capacity stores vaccines, insulin, blood products, reagents, and temperature-sensitive medications in compliance with pharmaceutical cold chain requirements.`,
    vaccine_freezer: `Critical for the National Cold Chain, primary health centers, vaccination drives, and pharmaceutical distributors. The ${cap ? cap + ' ' : ''}capacity stores OPV, measles, and other ultra-cold-chain vaccines at WHO-recommended temperatures.`,
    water_cooler: `Essential for offices, schools, colleges, factories, hospitals, railway stations, bus depots, and public institutions. The ${cap ? cap + ' ' : ''}cooling capacity serves high-footfall drinking water needs in the Indian climate.`,
    water_dispenser: `Ideal for offices, meeting rooms, reception areas, and home use. The ${cap ? cap + ' ' : ''}unit provides on-demand hot water for tea and coffee and chilled water for drinking, with a compact footprint that fits any corner.`,
    back_bar: `Designed for bars, pubs, nightclubs, restaurants, and hotel lounges. The ${cap ? cap + ' ' : ''}bottle capacity and glass-door display enhance bartender workflow while merchandising premium spirits and mixers.`,
    dishwasher: `Built for hotels, restaurants, canteens, banquet halls, and institutional kitchens. The ${cap ? cap + ' ' : ''}throughput handles the soil-heavy wash load of commercial food service, ensuring sanitized dinnerware and glassware at peak service.`,
    glass_washer: `Specialized for bars, pubs, cocktail lounges, and nightclubs. The ${cap ? cap + ' ' : ''}rack-per-hour throughput keeps pace with high-volume glass service, delivering spot-free, sanitised glassware for premium beverage presentation.`,
    vending_machine: `Suited for office break rooms, factory canteens, college campuses, hospitals, transit hubs, and 24/7 retail locations. The ${cap ? cap + ' ' : ''}capacity vends a profitable mix of chilled beverages, snacks, and packaged foods with minimal staff intervention.`,
    other: `Versatile enough for restaurants, hotels, catering businesses, canteens, and food processing units. The ${cap ? cap + ' ' : ''}capacity and robust build make it a dependable workhorse for demanding commercial refrigeration needs.`,
  };
  return appMap[type] || appMap['other'];
}

function generateTechSpecs(name: string, attrs: ProductAttrs): [string, string][] {
  const specs: [string, string][] = [];
  const label = TYPE_LABELS[attrs.type] || 'Commercial Refrigeration Unit';

  specs.push(['Brand', 'Vishvakarma Techno Steel Equipments (VTSE)']);
  specs.push(['Model', attrs.model || `${label} Commercial`]);
  specs.push(['Product Type', label]);

  if (attrs.capacity) specs.push(['Capacity', attrs.capacity]);
  if (attrs.size) specs.push(['Dimensions (W)', attrs.size]);

  // Type-specific specs
  const typeSpecs = getTypeSpecs(attrs.type, attrs);
  specs.push(...typeSpecs);

  specs.push(['Body Material', 'SS 304 Stainless Steel (food-grade)']);
  specs.push(['Insulation', 'High-density CFC-free PUF (40-45 kg/m³)']);
  specs.push(['Refrigerant', 'R134a / R290 / R404a (eco-friendly, model-dependent)']);
  specs.push(['Compressor', 'Hermetically sealed, branded (Embraco/Tecumsee/Danfoss)']);
  specs.push(['Power Supply', '220V / 50Hz, Single Phase (or 440V/3-Phase for large models)']);
  specs.push(['Temperature Control', 'Digital thermostat with LED display']);
  specs.push(['Defrost System', 'Automatic (auto-defrost with auto-condensate evaporation)']);
  specs.push(['Lighting', 'Interior LED lighting (energy-efficient)']);
  specs.push(['Shelving', 'Adjustable PVC-coated wire shelves / SS baskets']);
  specs.push(['Mobility', 'Heavy-duty castor wheels (2 with brake)']);
  specs.push(['Door Type', attrs.doors ? `${attrs.doors} door` : 'Glass/Solid door (model-dependent)']);
  specs.push(['Warranty', '1 Year comprehensive + extended compressor warranty']);

  return specs;
}

function getTypeSpecs(type: string, attrs: ProductAttrs): [string, string][] {
  const specMap: Record<string, [string, string][]> = {
    visi_cooler: [
      ['Temperature Range', '2°C to 8°C'],
      ['Cooling System', 'Forced-air (fan-assisted)'],
      ['Glass Door', 'Double-glazed tempered, heated anti-condensation'],
      ['Display', 'Curved/flat glass front for product visibility'],
    ],
    deep_freezer: [
      ['Temperature Range', '-18°C to -22°C'],
      ['Cooling System', 'Static (direct cooling)'],
      ['Lid Type', 'Hard-top solid OR glass-top display (model-dependent)'],
      ['Freeze Speed', 'Fast-freeze function for fresh loads'],
    ],
    vertical_freezer: [
      ['Temperature Range', '-18°C to -22°C'],
      ['Cooling System', 'Fan-assisted (forced-air)'],
      ['Door', 'Triple-glazed heated glass, self-closing'],
      ['Baskets', 'Adjustable wire baskets included'],
    ],
    ice_machine: [
      ['Ice Type', 'Cube / Crescent / Flake (model-dependent)'],
      ['Production Capacity', attrs.capacity || '30-470 kg/day'],
      ['Storage Bin', 'Integrated, food-grade SS'],
      ['Water Connection', 'Standard 3/4" inlet with filter option'],
    ],
    ice_flake_machine: [
      ['Ice Type', 'Soft flake ice (-0.5°C)'],
      ['Production Capacity', attrs.capacity || '80-1000 kg/day'],
      ['Evaporator', 'Vertical auger, stainless steel'],
      ['Application', 'Seafood, meat, bakery, medical'],
    ],
    pastry_cabinet: [
      ['Temperature Range', '2°C to 10°C'],
      ['Humidity Control', 'Adjustable (dry or humidified)'],
      ['Display Glass', 'Curved tempered glass, anti-fog'],
      ['Lighting', 'Warm LED strip lighting for display'],
    ],
    preparation_table: [
      ['Pan Well Temperature', '1°C to 4°C'],
      ['Cabinet Temperature', '2°C to 8°C'],
      ['Pan Capacity', 'Standard 1/3 GN pans (configurable)'],
      ['Worktop', 'SS 304 food-grade, 1.0mm thickness'],
    ],
    supermarket: [
      ['Temperature Range', '-2°C (frozen) to 8°C (chilled)'],
      ['Night Curtain', 'Optional insulated pull-down curtain'],
      ['Shelf Type', 'Adjustable, tilt-forward display'],
      ['Refrigerant', 'R404a / R449a (eco-friendly options)'],
    ],
    under_counter: [
      ['Temperature Range', '-2°C to 8°C (or -18°C freezer variant)'],
      ['Installation', 'Front-breathing, built-in capable'],
      ['Worktop', 'Integrated SS 304 work surface'],
      ['Door Configuration', '2 or 3 doors (model-dependent)'],
    ],
    upright_freezer: [
      ['Temperature Range', '-18°C to -22°C'],
      ['Door', 'Self-closing glass or solid (model-dependent)'],
      ['Shelves', 'Adjustable wire, multiple positions'],
      ['Alarm', 'Door-open alarm (select models)'],
    ],
    upright_refrigerator: [
      ['Temperature Range', '2°C to 8°C'],
      ['Door', 'Glass or solid (model-dependent)'],
      ['Shelves', 'Adjustable wire shelves'],
      ['Lighting', 'Interior LED'],
    ],
    medical_refrigerator: [
      ['Temperature Range', '2°C to 8°C (±1°C precision)'],
      ['Data Logger', 'Built-in, min/max recording'],
      ['Alarms', 'High/low temp, power failure, door open'],
      ['Lock', 'Keyed lock for restricted access'],
    ],
    vaccine_freezer: [
      ['Temperature Range', '-15°C to -25°C (or lower per model)'],
      ['Cold Chain Compliance', 'WHO / NCCVM compliant'],
      ['Backup', 'Battery-backed digital display'],
      ['Alarm', 'Temperature excursion + door alarm'],
    ],
    water_cooler: [
      ['Cooling Capacity', attrs.capacity || '40-150 Litres'],
      ['Tank Material', 'SS 304 stainless steel, food-grade'],
      ['Tap', 'Anti-bacterial, push-type'],
      ['Body', 'SS 304 rust-proof exterior'],
    ],
    water_dispenser: [
      ['Hot Water Temp', '85°C+ (with child safety lock)'],
      ['Cold Water Temp', '8°C to 10°C'],
      ['Bottle Compatibility', 'Standard 20L bottle or plumbed'],
      ['Safety', 'Hot water child lock, dry-boil protection'],
    ],
    back_bar: [
      ['Temperature Range', '2°C to 8°C'],
      ['Door', 'Double-glazed glass, self-closing'],
      ['Shelves', 'Adjustable, bottle-optimized'],
      ['Lighting', 'Interior LED (warm or cool white)'],
    ],
    dishwasher: [
      ['Wash Cycle', '60-180 seconds per rack'],
      ['Rinse Temperature', '82°C+ (sanitizing)'],
      ['Throughput', attrs.capacity || '50-1080 racks/hour'],
      ['Booster Heater', 'Built-in, final rinse'],
    ],
    glass_washer: [
      ['Wash Cycle', '60-120 seconds per rack'],
      ['Rinse Option', 'Hot or cold (for room-temp serving)'],
      ['Throughput', attrs.capacity || '40 racks/hour'],
      ['Special Feature', 'Low-pressure arms for delicate glassware'],
    ],
    vending_machine: [
      ['Zones', 'Separate chilled + ambient'],
      ['Payment', 'Cashless ready (RFID/card option)'],
      ['Inventory', 'Microprocessor tracking'],
      ['Security', 'Tempered glass front, steel cabinet'],
    ],
    other: [
      ['Temperature Range', '2°C to 8°C (chilled) or -18°C (frozen)'],
      ['Cooling System', 'Forced-air or static'],
      ['Control', 'Digital thermostat'],
      ['Mobility', 'Castor wheels'],
    ],
  };
  return specMap[type] || specMap['other'];
}

function generateKeyFeatures(name: string, attrs: ProductAttrs): string[] {
  const label = TYPE_LABELS[attrs.type] || 'Commercial Refrigeration Unit';
  const features: string[] = [];

  features.push(`Heavy-duty SS 304 food-grade stainless steel construction for durability and hygiene`);
  features.push(`Eco-friendly refrigerant (R134a/R290) with branded hermetic compressor for energy efficiency`);
  features.push(`High-density PUF insulation (40-45 kg/m³) minimizes thermal leakage and reduces power consumption`);
  features.push(`Digital temperature controller with LED display for precise set-point adjustment`);
  features.push(`Automatic defrost system with auto-condensate evaporation—no drain required`);
  features.push(`Interior LED lighting for clear product visibility and low energy use`);
  features.push(`Adjustable PVC-coated wire shelves or SS baskets for flexible storage`);
  features.push(`Heavy-duty castor wheels (2 with brake) for easy repositioning and cleaning`);
  features.push(`Self-closing door with magnetic gasket seal to lock in cold air`);
  features.push(`Corrosion-resistant exterior suitable for humid Indian coastal and tropical climates`);

  // Type-specific features
  const typeFeatures = getTypeFeatures(attrs.type);
  features.push(...typeFeatures);

  features.push(`Factory pressure-tested refrigeration circuit for leak-free performance`);
  features.push(`1-year comprehensive warranty with pan-India service network support`);

  return features;
}

function getTypeFeatures(type: string): string[] {
  const featMap: Record<string, string[]> = {
    visi_cooler: [
      `Double-glazed tempered glass door with heated anti-condensation film for fog-free display`,
      `Forced-air circulation with multi-directional vents for uniform 2°C-8°C cooling`,
    ],
    deep_freezer: [
      `Fast-freeze function rapidly chills fresh loads to lock in texture and nutrition`,
      `Keyed lock on lid for secure storage of high-value frozen goods`,
    ],
    vertical_freezer: [
      `Triple-glazed heated glass door prevents frost and improves energy efficiency`,
      `Adjustable wire baskets for organized frozen product display`,
    ],
    ice_machine: [
      `Automatic harvest cycle with bin-full sensor to conserve water and energy`,
      `Food-grade stainless steel ice bin keeps harvested ice hygienic`,
    ],
    ice_flake_machine: [
      `Soft flake ice at -0.5°C—gentle on products, maximum surface contact cooling`,
      `Self-cleaning cycle reduces mineral scale build-up on evaporator`,
    ],
    pastry_cabinet: [
      `Adjustable humidity control preserves texture of delicate pastries and chocolates`,
      `Warm LED strip lighting enhances the visual appeal of displayed desserts`,
    ],
    preparation_table: [
      `Gantry cold pan well maintains toppings at 1°C-4°C during service`,
      `Lower refrigerated cabinet (2°C-8°C) for backup ingredient storage`,
    ],
    supermarket: [
      `Open-front multi-deck design maximizes product visibility and customer access`,
      `Optional night curtain reduces energy consumption during off-hours`,
    ],
    under_counter: [
      `Front-breathing design allows built-in installation under counters`,
      `Integrated SS 304 worktop doubles as additional prep space`,
    ],
    upright_freezer: [
      `Vertical design saves floor space while providing ample frozen storage`,
      `Door-open alarm alerts staff to prevent temperature loss (select models)`,
    ],
    upright_refrigerator: [
      `Glass-door variant offers instant inventory visibility for fast service`,
      `Removable condenser filter simplifies routine maintenance`,
    ],
    medical_refrigerator: [
      `Microprocessor control with ±1°C precision meets pharmaceutical storage standards`,
      `Built-in data logger with min/max recording for audit compliance`,
    ],
    vaccine_freezer: [
      `Ultra-low temperature stability critical for vaccine efficacy`,
      `Battery-backed display ensures monitoring during power outages`,
    ],
    water_cooler: [
      `SS 304 water tank—rust-proof, hygienic, and easy to clean`,
      `High ambient rating ensures consistent cooling even in peak Indian summer`,
    ],
    water_dispenser: [
      `Child-safety lock on hot water tap prevents accidental burns`,
      `Dry-boil protection automatically cuts power if the hot tank runs dry`,
    ],
    back_bar: [
      `Bottle-optimized adjustable shelves accommodate various heights`,
      `Fan-assisted defrost prevents condensation on the glass door`,
    ],
    dishwasher: [
      `82°C+ final rinse sanitizes dinnerware to food safety standards`,
      `Built-in booster heater eliminates the need for an external unit`,
    ],
    glass_washer: [
      `Low-pressure wash arms protect delicate crystal and stemware`,
      `Cold-water rinse option preserves room-temperature serving glassware`,
    ],
    vending_machine: [
      `Cashless payment ready—compatible with RFID and card readers`,
      `Energy-saving sleep mode reduces consumption during low-traffic hours`,
    ],
    other: [
      `Robust construction suitable for demanding commercial environments`,
      `Easy-to-clean surfaces and accessible components for low maintenance`,
    ],
  };
  return featMap[type] || featMap['other'];
}

function getSeoKeywords(type: string): string[] {
  const kwMap: Record<string, string[]> = {
    visi_cooler: ['विजी कूलर', 'વિજી કૂલર', 'visi cooler', 'display fridge', 'commercial visi cooler', 'glass door refrigerator', 'beverage display chiller', 'cold drink display cooler', 'visicooler manufacturer India'],
    deep_freezer: ['डीप फ्रीजर', 'ડીપ ફ્રીઝર', 'deep freezer', 'chest freezer', 'commercial deep freezer', 'frozen food storage', 'ice cream freezer', 'deep freezer price', 'hard top freezer', 'glass top freezer'],
    vertical_freezer: ['वर्टिकल फ्रीजर', 'વર્ટિકલ ફ્રીઝર', 'vertical freezer', 'upright display freezer', 'glass door freezer', 'frozen food display', 'commercial vertical freezer'],
    ice_machine: ['आइस मशीन', 'આઇસ મશીન', 'ice machine', 'ice maker', 'commercial ice machine', 'cube ice machine', 'ice cube maker', 'restaurant ice machine', 'hoshizaki ice machine'],
    ice_flake_machine: ['आइस फ्लेक मशीन', 'આઇસ ફ્લેક મશીન', 'ice flake machine', 'flake ice maker', 'seafood ice machine', 'commercial flake ice', 'ice flake machine India'],
    pastry_cabinet: ['पेस्ट्री कैबिनेट', 'પેસ્ટ્રી કેબિનેટ', 'pastry cabinet', 'pastry display', 'cake display counter', 'bakery display cabinet', 'dessert display fridge', 'confectionery display'],
    preparation_table: ['प्रेपरेशन टेबल', 'પ્રેપરેશન ટેબલ', 'preparation table', 'pizza prep table', 'salad prep table', 'refrigerated prep counter', 'make table'],
    supermarket: ['सुपरमार्केट फ्रीजर', 'સુપરમાર્કેટ ફ્રીઝર', 'supermarket freezer', 'supermarket chiller', 'open display chiller', 'multi-deck chiller', 'retail refrigeration'],
    under_counter: ['अंडर काउंटर', 'અન્ડર કાઉન્ટર', 'under counter refrigerator', 'under counter freezer', 'undercounter chiller', 'commercial undercounter fridge'],
    upright_freezer: ['अपराइट फ्रीजर', 'અપરાઇટ ફ્રીઝર', 'upright freezer', 'vertical freezer', 'commercial upright freezer', 'glass door freezer'],
    upright_refrigerator: ['अपराइट रेफ्रिजरेटर', 'અપરાઇટ રેફ્રિજરેટર', 'upright refrigerator', 'commercial upright chiller', 'glass door refrigerator', 'vertical chiller'],
    medical_refrigerator: ['मेडिकल रेफ्रिजरेटर', 'મેડિકલ રેફ્રિજરેટર', 'medical refrigerator', 'pharmacy refrigerator', 'vaccine refrigerator', 'blood bank refrigerator', 'lab refrigerator'],
    vaccine_freezer: ['वैक्सीन फ्रीजर', 'વેક્સીન ફ્રીઝર', 'vaccine freezer', 'medical freezer', 'blood plasma freezer', 'cold chain freezer', 'ultra low freezer'],
    water_cooler: ['वाटर कूलर', 'વોટર કૂલર', 'water cooler', 'water dispenser', 'drinking water cooler', 'commercial water cooler', 'SS water cooler'],
    water_dispenser: ['वाटर डिस्पेंसर', 'વોટર ડિસ્પેન્સર', 'water dispenser', 'hot and cold water dispenser', 'bottled water dispenser', 'office water dispenser'],
    back_bar: ['बैक बार', 'બેક બાર', 'back bar refrigerator', 'bar cooler', 'bottle cooler', 'beverage display fridge', 'bar back chiller'],
    dishwasher: ['डिशवाशर', 'ડિશવોશર', 'commercial dishwasher', 'industrial dishwasher', 'restaurant dishwasher', 'rack conveyor dishwasher', 'hood type dishwasher'],
    glass_washer: ['ग्लास वाशर', 'ગ્લાસ વોશર', 'glass washer', 'bar glass washer', 'glass cleaning machine', 'undercounter glass washer'],
    vending_machine: ['वेंडिंग मशीन', 'વેન્ડિંગ મશીન', 'vending machine', 'snack vending machine', 'beverage vending machine', 'combo vending machine'],
    other: ['commercial refrigerator', 'industrial refrigeration', 'commercial kitchen equipment', 'food grade refrigerator', 'SS 304 refrigerator'],
  };
  return kwMap[type] || kwMap['other'];
}

function generateSeoHashtags(name: string, attrs: ProductAttrs): string[] {
  const label = TYPE_LABELS[attrs.type] || 'CommercialRefrigeration';
  const tags: string[] = [];
  const camelLabel = label.replace(/\s+/g, '');
  tags.push(camelLabel);
  tags.push(`VTSE${camelLabel}`);
  tags.push('CommercialRefrigeration');
  tags.push('VishvakarmaTechnoSteelEquipments');
  tags.push('FoodGradeEquipment');
  tags.push('SS304StainlessSteel');
  tags.push('EnergyEfficient');
  tags.push('MadeInIndia');
  tags.push('CommercialKitchenEquipment');
  tags.push('HeavyDuty');

  if (attrs.model) tags.push(attrs.model.replace(/[^a-zA-Z0-9]/g, ''));
  if (attrs.capacityNum) tags.push(`${attrs.capacityNum}${attrs.unit ? attrs.unit.replace(/[^a-zA-Z]/g,'') : ''}`);

  // Type-specific tags
  const typeTags: Record<string, string[]> = {
    visi_cooler: ['VisiCooler', 'DisplayFridge', 'BeverageCooler', 'GlassDoorChiller', 'RetailRefrigeration'],
    deep_freezer: ['DeepFreezer', 'ChestFreezer', 'FrozenFoodStorage', 'IceCreamFreezer', 'CommercialFreezer'],
    vertical_freezer: ['VerticalFreezer', 'DisplayFreezer', 'FrozenFoodDisplay', 'GlassDoorFreezer'],
    ice_machine: ['IceMachine', 'IceMaker', 'IceCubeMachine', 'CommercialIceMachine', 'RestaurantIceMachine'],
    ice_flake_machine: ['IceFlakeMachine', 'FlakeIceMaker', 'SeafoodIceMachine', 'CommercialFlakeIce'],
    pastry_cabinet: ['PastryCabinet', 'PastryDisplay', 'CakeDisplayCounter', 'BakeryDisplay', 'DessertDisplay'],
    preparation_table: ['PreparationTable', 'PizzaPrepTable', 'SaladPrepTable', 'RefrigeratedPrepCounter', 'MakeTable'],
    supermarket: ['SupermarketFreezer', 'SupermarketChiller', 'OpenDisplayChiller', 'MultiDeckChiller', 'RetailRefrigeration'],
    under_counter: ['UnderCounterRefrigerator', 'UnderCounterFreezer', 'UndercounterChiller', 'BuiltInRefrigerator'],
    upright_freezer: ['UprightFreezer', 'CommercialUprightFreezer', 'VerticalFreezer', 'GlassDoorFreezer'],
    upright_refrigerator: ['UprightRefrigerator', 'CommercialUprightChiller', 'GlassDoorRefrigerator', 'VerticalChiller'],
    medical_refrigerator: ['MedicalRefrigerator', 'PharmacyRefrigerator', 'VaccineRefrigerator', 'BloodBankRefrigerator', 'LabRefrigerator'],
    vaccine_freezer: ['VaccineFreezer', 'MedicalFreezer', 'BloodPlasmaFreezer', 'ColdChainFreezer', 'UltraLowFreezer'],
    water_cooler: ['WaterCooler', 'WaterDispenser', 'DrinkingWaterCooler', 'CommercialWaterCooler', 'SSWaterCooler'],
    water_dispenser: ['WaterDispenser', 'HotAndColdWaterDispenser', 'BottledWaterDispenser', 'OfficeWaterDispenser'],
    back_bar: ['BackBarRefrigerator', 'BarCooler', 'BottleCooler', 'BeverageDisplayFridge', 'BarBackChiller'],
    dishwasher: ['CommercialDishwasher', 'IndustrialDishwasher', 'RestaurantDishwasher', 'RackConveyorDishwasher', 'HoodTypeDishwasher'],
    glass_washer: ['GlassWasher', 'BarGlassWasher', 'GlassCleaningMachine', 'UndercounterGlassWasher'],
    vending_machine: ['VendingMachine', 'SnackVendingMachine', 'BeverageVendingMachine', 'ComboVendingMachine'],
  };

  if (typeTags[attrs.type]) tags.push(...typeTags[attrs.type]);
  tags.push('CommercialKitchen');
  tags.push('IndiaManufacturer');
  tags.push('WholesalePrice');

  // Remove duplicates and limit
  return [...new Set(tags)].slice(0, 20);
}

// ─── Main: process batch ───
async function processBatch(batchFile: string) {
  const batch = JSON.parse(await Bun.file(batchFile).text());
  console.log(`Processing ${batch.length} products from ${batchFile}`);

  const token = getToken();
  let success = 0, fail = 0;

  for (let i = 0; i < batch.length; i++) {
    const p = batch[i];
    const attrs = extractAttrs(p.name, p.model || p.western_model || '');

    // Generate content
    const content = {
      shortDesc: generateShortDesc(p.name, attrs),
      fullDesc: generateFullDesc(p.name, attrs),
      techSpecs: generateTechSpecs(p.name, attrs),
      keyFeatures: generateKeyFeatures(p.name, attrs),
      seoHashtags: generateSeoHashtags(p.name, attrs),
    };

    // Build update payload
    const updateData: any = {
      id: p.id,
      images: p.image_b64 ? [p.image_b64] : [],
      shortDesc: content.shortDesc,
      fullDesc: content.fullDesc,
      techSpecs: content.techSpecs,
      keyFeatures: content.keyFeatures,
      seoHashtags: content.seoHashtags,
    };

    try {
      const resp = await fetch(`${API_BASE}/api/admin/products`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      if (!resp.ok) {
        const text = await resp.text();
        console.error(`[${i+1}/${batch.length}] FAIL ${p.id} (${p.name.substring(0,40)}): ${resp.status} ${text.substring(0,200)}`);
        fail++;
      } else {
        console.log(`[${i+1}/${batch.length}] OK ${p.id} (${p.name.substring(0,40)}) [${attrs.type}] img=${p.image_b64 ? 'Y' : 'N'} fd=${content.fullDesc.length} ts=${content.techSpecs.length} kf=${content.keyFeatures.length} sh=${content.seoHashtags.length}`);
        success++;
      }
    } catch (e: any) {
      console.error(`[${i+1}/${batch.length}] ERROR ${p.id}: ${e.message}`);
      fail++;
    }

    // Small delay to avoid overwhelming the API
    await new Promise(r => setTimeout(r, 200));
  }

  console.log(`\nBatch complete: ${success} success, ${fail} fail out of ${batch.length}`);
}

const file = process.argv[2];
if (!file) {
  console.error('Usage: bun run generate-and-update.ts <batch-file.json>');
  process.exit(1);
}

processBatch(file).catch(e => { console.error(e); process.exit(1); });
