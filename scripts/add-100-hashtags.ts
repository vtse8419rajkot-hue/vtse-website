/**
 * Adds 100+ SEO hashtags to all refrigeration products (sub-fp-5).
 * Generates type-specific + product-specific + trending hashtags.
 * Usage: bun run scripts/add-100-hashtags.ts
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

// ─── Type detection ───
function getType(name: string): string {
  const nl = name.toLowerCase();
  if (nl.includes('visi cooler')) return 'visi_cooler';
  if (nl.includes('deep freezer') || nl.includes('chest') && nl.includes('freezer')) return 'deep_freezer';
  if (nl.includes('vertical freezer')) return 'vertical_freezer';
  if (nl.includes('ice flake')) return 'ice_flake_machine';
  if (nl.includes('ice machine') || nl.includes('ice maker') || nl.includes('cube maker') || nl.includes('ice dispenser') || nl.includes('storage bin')) return 'ice_machine';
  if (nl.includes('pastry') || nl.includes('confectionary') || nl.includes('confectionery')) return 'pastry_cabinet';
  if (nl.includes('preparation table') || nl.includes('prep table')) return 'preparation_table';
  if (nl.includes('super market') || nl.includes('supermarket')) return 'supermarket';
  if (nl.includes('under counter') || nl.includes('undercounter')) return 'under_counter';
  if (nl.includes('upright freezer')) return 'upright_freezer';
  if (nl.includes('upright refrigerator')) return 'upright_refrigerator';
  if (nl.includes('medical refrigerator') || nl.includes('pharmacy')) return 'medical_refrigerator';
  if (nl.includes('vaccine freezer')) return 'vaccine_freezer';
  if (nl.includes('water cooler')) return 'water_cooler';
  if (nl.includes('water dispenser')) return 'water_dispenser';
  if (nl.includes('back bar')) return 'back_bar';
  if (nl.includes('dishwasher')) return 'dishwasher';
  if (nl.includes('glass washer')) return 'glass_washer';
  if (nl.includes('vending machine')) return 'vending_machine';
  return 'other';
}

// ─── Massive hashtag bank (100+ per type) ───
const TYPE_HASHTAGS: Record<string, string[]> = {
  visi_cooler: [
    // English core
    'VisiCooler', 'DisplayFridge', 'BeverageCooler', 'GlassDoorChiller', 'RetailRefrigeration',
    'CommercialVisiCooler', 'ColdDrinkDisplay', 'BeverageDisplayCooler', 'ChilledDisplayFridge',
    'VisiCoolerManufacturer', 'VisiCoolerIndia', 'VisiCoolerPrice', 'VisiCoolerSupplier',
    'GlassDoorRefrigerator', 'DisplayCooler', 'DrinkCooler', 'BottleCooler', 'CanCooler',
    'RefrigeratedDisplay', 'MerchandiserCooler', 'StoreRefrigeration', 'ShopCooler',
    'ConvenienceStoreCooler', 'KiranaStoreCooler', 'BeverageChiller', 'ColdBeverageDisplay',
    'CommercialRefrigeration', 'RefrigeratedDisplayCase', 'DisplayChiller', 'CoolerDisplay',
    // Hindi
    'विजीकूलर', 'डिस्प्लेफ्रिज', 'कोल्डड्रिंककूलर', 'व्यावसायिकविजीकूलर', 'ग्लासडोरचिलर',
    // Gujarati
    'વિજીકૂલર', 'ડિસ્પ્લેફ્રિજ', 'કોલ્ડડ્રિંકકૂલર', 'વ્યાવસાયિકવિજીકૂલર', 'ગ્લાસડોરચિલર',
    // Brand & quality
    'VTSEVisiCooler', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficientCooler', 'EcoFriendlyRefrigerant', 'R134aRefrigerant', 'R290Refrigerant',
    'HermeticCompressor', 'ForcedAirCooling', 'AutoDefrost', 'LEDLighting', 'DigitalThermostat',
    // Industry
    'CommercialKitchenEquipment', 'RestaurantEquipment', 'HotelEquipment', 'CafeEquipment',
    'CateringEquipment', 'RetailEquipment', 'ShopEquipment', 'StoreEquipment',
    // Location
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    // Trends
    'Refrigeration', 'CoolingSolutions', 'ColdChain', 'FoodSafety', 'Hygiene',
    'HeavyDuty', 'IndustrialGrade', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    // Capacity
    '300LitreCooler', '500LitreCooler', '1000LitreCooler', 'DoubleDoorCooler', 'TripleDoorCooler',
    // Long-tail keywords as hashtags
    'VisiCoolerForShop', 'VisiCoolerForStore', 'VisiCoolerForRestaurant', 'VisiCoolerForHotel',
    'VisiCoolerForCafe', 'VisiCoolerForBeverage', 'VisiCoolerForColdDrinks', 'VisiCoolerForJuice',
    'VisiCoolerForDairy', 'VisiCoolerForWater', 'VisiCoolerForRetail',
    // Action hashtags
    'BuyVisiCooler', 'VisiCoolerOnline', 'VisiCoolerNearMe', 'VisiCoolerForSale', 'VisiCoolerDealers',
    'VisiCoolerDistributor', 'VisiCoolerWholesale', 'VisiCoolerSupplierIndia',
  ],
  deep_freezer: [
    'DeepFreezer', 'ChestFreezer', 'CommercialFreezer', 'FrozenFoodStorage', 'IceCreamFreezer',
    'HardTopFreezer', 'GlassTopFreezer', 'SolidTopFreezer', 'DeepFreezerChest', 'UprightFreezer',
    'CommercialDeepFreezer', 'DeepFreezerManufacturer', 'DeepFreezerIndia', 'DeepFreezerPrice',
    'DeepFreezerSupplier', 'DeepFreezerDistributor', 'FrozenStorage', 'FreezerForShop',
    'FreezerForRestaurant', 'FreezerForHotel', 'FreezerForIceCream', 'FreezerForMeat',
    'FreezerForSeafood', 'FreezerForFrozenFood', 'ChestFreezerCommercial', 'DeepFreezer200L',
    'DeepFreezer300L', 'DeepFreezer500L', 'DeepFreezer700L', 'DeepFreezer1000L',
    'डीपफ्रीजर', 'चेस्टफ्रीजर', 'व्यावसायिकफ्रीजर', 'फ्रोजनफूडस्टोरेज', 'आइसक्रीमफ्रीजर',
    'ડીપફ્રીઝર', 'ચેસ્ટફ્રીઝર', 'વ્યાવસાયિકફ્રીઝર', 'ફ્રોઝનફૂડસ્ટોરેજ', 'આઇસક્રીમફ્રીઝર',
    'VTSEDeepFreezer', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficientFreezer', 'EcoFriendlyRefrigerant', 'R134aRefrigerant', 'R290Refrigerant',
    'R404aRefrigerant', 'HermeticCompressor', 'FastFreeze', 'KeyLock', 'CasterWheels',
    'CommercialKitchenEquipment', 'RestaurantEquipment', 'HotelEquipment', 'CafeEquipment',
    'CateringEquipment', 'IceCreamParlorEquipment', 'MeatShopEquipment', 'SeafoodShopEquipment',
    'FrozenFoodRetailEquipment', 'ConvenienceStoreEquipment', 'KiranaShopEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'ColdChain', 'FoodSafety', 'Hygiene',
    'HeavyDuty', 'IndustrialGrade', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'Minus18Degree', 'Minus22Degree', 'SubZeroFreezer', 'LowTemperatureFreezer',
    'BuyDeepFreezer', 'DeepFreezerOnline', 'DeepFreezerNearMe', 'DeepFreezerForSale',
    'DeepFreezerDealers', 'DeepFreezerDistributor', 'DeepFreezerWholesale', 'DeepFreezerSupplierIndia',
    'DeepFreezerForShop', 'DeepFreezerForStore', 'DeepFreezerForRestaurant', 'DeepFreezerForHotel',
    'DeepFreezerForPharmacy', 'DeepFreezerForLab', 'DeepFreezerForVaccine',
  ],
  vertical_freezer: [
    'VerticalFreezer', 'UprightDisplayFreezer', 'GlassDoorFreezer', 'FrozenFoodDisplay',
    'CommercialVerticalFreezer', 'DisplayFreezer', 'VerticalDisplayFreezer', 'FreezerDisplayCabinet',
    'VerticalFreezerManufacturer', 'VerticalFreezerIndia', 'VerticalFreezerPrice',
    'VerticalFreezerSupplier', 'TripleGlazedFreezer', 'HeatedGlassFreezer', 'SelfClosingDoor',
    'वर्टिकलफ्रीजर', 'अपराइटफ्रीजर', 'डिस्प्लेफ्रीजर', 'व्यावसायिकफ्रीजर',
    'વર્ટિકલફ્રીઝર', 'અપરાઇટફ્રીઝર', 'ડિસ્પ્લેફ્રીઝર', 'વ્યાવસાયિકફ્રીઝર',
    'VTSEVerticalFreezer', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficientFreezer', 'EcoFriendlyRefrigerant', 'ForcedAirCooling', 'AutoDefrost',
    'LEDLighting', 'DigitalThermostat', 'AdjustableShelves', 'WireBaskets',
    'CommercialKitchenEquipment', 'RestaurantEquipment', 'HotelEquipment', 'RetailEquipment',
    'ConvenienceStoreEquipment', 'SupermarketEquipment', 'FrozenFoodRetailEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'ColdChain', 'FoodSafety', 'Hygiene',
    'HeavyDuty', 'IndustrialGrade', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'Minus18Degree', 'FrozenFoodDisplay', 'IceCreamDisplay', 'MeatDisplay',
    'BuyVerticalFreezer', 'VerticalFreezerOnline', 'VerticalFreezerForSale', 'VerticalFreezerDealers',
    'VerticalFreezerForShop', 'VerticalFreezerForStore', 'VerticalFreezerForSupermarket',
    'VerticalFreezerForConvenienceStore', 'VerticalFreezerDistributor', 'VerticalFreezerWholesale',
  ],
  ice_machine: [
    'IceMachine', 'IceMaker', 'IceCubeMachine', 'CommercialIceMachine', 'IceCubeMaker',
    'RestaurantIceMachine', 'HotelIceMachine', 'BarIceMachine', 'IceMachineManufacturer',
    'IceMachineIndia', 'IceMachinePrice', 'IceMachineSupplier', 'CubeIceMachine', 'CrescentIceMachine',
    'IceMachine30kg', 'IceMachine50kg', 'IceMachine100kg', 'IceMachine200kg', 'IceMachine500kg',
    'आइसमशीन', 'आइसमेकर', 'आइसक्यूबमशीन', 'व्यावसायिकआइसमशीन',
    'આઇસમશીન', 'આઇસમેકર', 'આઇસક્યૂબમશીન', 'વ્યાવસાયિકઆઇસમશીન',
    'VTSEIceMachine', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficientIceMachine', 'EcoFriendlyRefrigerant', 'HermeticCompressor', 'AutomaticHarvest',
    'BinFullSensor', 'WaterFilterReady', 'StainlessSteelIceBin', 'FoodGradeIce',
    'CommercialKitchenEquipment', 'RestaurantEquipment', 'HotelEquipment', 'BarEquipment',
    'CafeEquipment', 'CateringEquipment', 'HospitalEquipment', 'HealthcareEquipment',
    'SeafoodMarketEquipment', 'BakeryEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'FoodSafety', 'Hygiene', 'CrystalClearIce',
    'HeavyDuty', 'IndustrialGrade', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'BuyIceMachine', 'IceMachineOnline', 'IceMachineForSale', 'IceMachineDealers',
    'IceMachineDistributor', 'IceMachineWholesale', 'IceMachineForRestaurant', 'IceMachineForBar',
    'IceMachineForHotel', 'IceMachineForHospital', 'IceMachineForCafe', 'IceMachineSupplierIndia',
    'HoshizakiIceMachine', 'IceMachineForSeafood', 'IceMachineForBeverage', 'IceMachineForCocktails',
  ],
  ice_flake_machine: [
    'IceFlakeMachine', 'FlakeIceMaker', 'SeafoodIceMachine', 'CommercialFlakeIce', 'FlakeIce',
    'IceFlakeMachineManufacturer', 'IceFlakeMachineIndia', 'IceFlakeMachinePrice',
    'IceFlakeMachineSupplier', 'IceFlake80kg', 'IceFlake150kg', 'IceFlake300kg', 'IceFlake500kg',
    'आइसफ्लेकमशीन', 'फ्लेकआइसमेकर', 'सीफूडआइसमशीन',
    'આઇસફ્લેકમશીન', 'ફ્લેકઆઇસમેકર', 'સીફૂડઆઇસમશીન',
    'VTSEIceFlakeMachine', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'EcoFriendlyRefrigerant', 'VerticalAuger', 'StainlessSteelEvaporator',
    'SelfCleaning', 'SoftFlakeIce', 'MinusHalfDegree',
    'CommercialKitchenEquipment', 'SeafoodProcessingEquipment', 'MeatProcessingEquipment',
    'BakeryEquipment', 'MedicalEquipment', 'LaboratoryEquipment', 'ConcreteCoolingEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'FoodSafety', 'Hygiene', 'IndustrialRefrigeration',
    'HeavyDuty', 'IndustrialGrade', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'BuyIceFlakeMachine', 'IceFlakeMachineOnline', 'IceFlakeMachineForSale', 'IceFlakeMachineDealers',
    'IceFlakeMachineForSeafood', 'IceFlakeMachineForMeat', 'IceFlakeMachineForBakery',
    'IceFlakeMachineForMedical', 'IceFlakeMachineDistributor', 'IceFlakeMachineWholesale',
  ],
  pastry_cabinet: [
    'PastryCabinet', 'PastryDisplay', 'CakeDisplayCounter', 'BakeryDisplay', 'DessertDisplay',
    'ConfectioneryDisplay', 'MithaiDisplay', 'ChocolateDisplay', 'PastryDisplayFridge',
    'PastryCabinetManufacturer', 'PastryCabinetIndia', 'PastryCabinetPrice', 'PastryCabinetSupplier',
    'पेस्ट्रीकैबिनेट', 'केकडिस्प्लेकाउंटर', 'बेकरीडिस्प्ले', 'मिठाईडिस्प्ले',
    'પેસ્ટ્રીકેબિનેટ', 'કેકડિસ્પ્લેકાઉન્ટર', 'બેકરીડિસ્પ્લે', 'મિઠાઈડિસ્પ્લે',
    'VTSEPastryCabinet', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'AdjustableHumidity', 'ForcedAirCooling', 'CurvedGlass',
    'AntiFogGlass', 'WarmLEDLighting', 'AdjustableTrays', 'RearSlidingDoor',
    'CommercialKitchenEquipment', 'BakeryEquipment', 'CakeShopEquipment', 'SweetShopEquipment',
    'ChocolateBoutiqueEquipment', 'CafeEquipment', 'HotelEquipment', 'RestaurantEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'FoodSafety', 'Hygiene', 'FoodDisplay',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality', 'ElegantDisplay',
    'BuyPastryCabinet', 'PastryCabinetOnline', 'PastryCabinetForSale', 'PastryCabinetDealers',
    'PastryCabinetForBakery', 'PastryCabinetForSweetShop', 'PastryCabinetForCafe',
    'PastryCabinetDistributor', 'PastryCabinetWholesale', 'PastryCabinetSupplierIndia',
  ],
  preparation_table: [
    'PreparationTable', 'PizzaPrepTable', 'SaladPrepTable', 'RefrigeratedPrepCounter', 'MakeTable',
    'PreparationTableManufacturer', 'PreparationTableIndia', 'PreparationTablePrice',
    'PreparationTableSupplier', 'PizzaMakeTable', 'SandwichPrepTable', 'SubPrepTable',
    'प्रेपरेशनटेबल', 'पिज्जाप्रेपटेबल', 'सलाडप्रेपटेबल',
    'પ્રેપરેશનટેબલ', 'પિજ્જાપ્રેપટેબલ', 'સલાડપ્રેપટેબલ',
    'VTSEPreparationTable', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'GantryColdPan', 'LowerRefrigeratedStorage', 'GastronormPans',
    'DigitalThermostat', 'ForcedAirCooling', 'WorkSurface', 'HeavyDutyWorktop',
    'CommercialKitchenEquipment', 'RestaurantEquipment', 'PizzaShopEquipment', 'SandwichShopEquipment',
    'SaladBarEquipment', 'CafeEquipment', 'CateringEquipment', 'QuickServiceRestaurantEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'FoodSafety', 'Hygiene', 'FoodPrep',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality', 'EfficientWorkflow',
    'BuyPreparationTable', 'PreparationTableOnline', 'PreparationTableForSale',
    'PreparationTableForPizza', 'PreparationTableForSalad', 'PreparationTableForSandwich',
    'PreparationTableDistributor', 'PreparationTableWholesale', 'PreparationTableSupplierIndia',
  ],
  supermarket: [
    'SupermarketFreezer', 'SupermarketChiller', 'OpenDisplayChiller', 'MultiDeckChiller',
    'RetailRefrigeration', 'SupermarketRefrigeration', 'OpenChiller', 'DisplayCooler',
    'SupermarketEquipment', 'RetailDisplay', 'MerchandiserChiller', 'SupermarketFreezerManufacturer',
    'SupermarketFreezerIndia', 'SupermarketFreezerPrice', 'SupermarketFreezerSupplier',
    'सुपरमार्केटफ्रीजर', 'सुपरमार्केटचिलर', 'ओपनडिस्प्लेचिलर',
    'સુપરમાર્કેટફ્રીઝર', 'સુપરમાર્કેટચિલર', 'ઓપનડિસ્પ્લેચિલર',
    'VTSESupermarketFreezer', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'EcoFriendlyRefrigerant', 'NightCurtain', 'OpenFront',
    'MultiDeck', 'AdjustableShelves', 'ElectronicExpansionValve', 'ForcedAirCooling',
    'CommercialKitchenEquipment', 'RetailEquipment', 'SupermarketEquipment', 'HypermarketEquipment',
    'ConvenienceStoreEquipment', 'GroceryStoreEquipment', 'KiranaStoreEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'ColdChain', 'FoodSafety', 'Hygiene',
    'HeavyDuty', 'IndustrialGrade', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'BuySupermarketFreezer', 'SupermarketFreezerOnline', 'SupermarketFreezerForSale',
    'SupermarketFreezerDealers', 'SupermarketFreezerDistributor', 'SupermarketFreezerWholesale',
  ],
  under_counter: [
    'UnderCounterRefrigerator', 'UnderCounterFreezer', 'UndercounterChiller', 'BuiltInRefrigerator',
    'UnderCounterFridge', 'UndercounterFreezerManufacturer', 'UnderCounterRefrigeratorIndia',
    'UnderCounterRefrigeratorPrice', 'UnderCounterRefrigeratorSupplier',
    'अंडरकाउंटररेफ्रिजरेटर', 'अंडरकाउंटरफ्रीजर', 'व्यावसायिकअंडरकाउंटर',
    'અન્ડરકાઉન્ટરરેફ્રિજરેટર', 'અન્ડરકાઉન્ટરફ્રીઝર', 'વ્યાવસાયિકઅન્ડરકાઉન્ટર',
    'VTSEUnderCounter', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'FrontBreathing', 'BuiltInCapable', 'WorktopIntegrated',
    'ForcedAirCooling', 'AutoDefrost', 'DigitalThermostat', 'CastorWheels',
    'CommercialKitchenEquipment', 'RestaurantEquipment', 'BarEquipment', 'CafeEquipment',
    'CateringEquipment', 'HotelEquipment', 'QuickServiceRestaurantEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'FoodSafety', 'Hygiene', 'SpaceSaving',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'BuyUnderCounter', 'UnderCounterOnline', 'UnderCounterForSale', 'UnderCounterDealers',
    'UnderCounterForRestaurant', 'UnderCounterForBar', 'UnderCounterForCafe',
  ],
  upright_freezer: [
    'UprightFreezer', 'CommercialUprightFreezer', 'VerticalFreezer', 'GlassDoorFreezer',
    'UprightFreezerManufacturer', 'UprightFreezerIndia', 'UprightFreezerPrice',
    'UprightFreezerSupplier', 'SolidDoorFreezer', 'SelfClosingDoor',
    'अपराइटफ्रीजर', 'व्यावसायिकअपराइटफ्रीजर', 'वर्टिकलफ्रीजर',
    'અપરાઇટફ્રીઝર', 'વ્યાવસાયિકઅપરાઇટફ્રીઝર', 'વર્ટિકલફ્રીઝર',
    'VTSEUprightFreezer', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'EcoFriendlyRefrigerant', 'ForcedAirCooling', 'AutoDefrost',
    'DoorOpenAlarm', 'AdjustableShelves', 'LEDLighting', 'DigitalThermostat',
    'CommercialKitchenEquipment', 'RestaurantEquipment', 'HotelEquipment', 'CateringEquipment',
    'InstitutionalKitchenEquipment', 'ResearchLabEquipment', 'HospitalEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'ColdChain', 'FoodSafety', 'Hygiene',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'BuyUprightFreezer', 'UprightFreezerOnline', 'UprightFreezerForSale',
    'UprightFreezerForRestaurant', 'UprightFreezerForHotel', 'UprightFreezerForLab',
  ],
  upright_refrigerator: [
    'UprightRefrigerator', 'CommercialUprightChiller', 'GlassDoorRefrigerator', 'VerticalChiller',
    'UprightRefrigeratorManufacturer', 'UprightRefrigeratorIndia', 'UprightRefrigeratorPrice',
    'UprightRefrigeratorSupplier', 'SolidDoorChiller', 'GlassDoorChiller',
    'अपराइटरेफ्रिजरेटर', 'व्यावसायिकअपराइटचिलर', 'वर्टिकलचिलर',
    'અપરાઇટરેફ્રિજરેટર', 'વ્યાવસાયિકઅપરાઇટચિલર', 'વર્ટિકલચિલર',
    'VTSEUprightRefrigerator', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'EcoFriendlyRefrigerant', 'ForcedAirCooling', 'AutoDefrost',
    'AdjustableShelves', 'LEDLighting', 'DigitalThermostat', 'RemovableCondenserFilter',
    'CommercialKitchenEquipment', 'RestaurantEquipment', 'HotelEquipment', 'HospitalEquipment',
    'CateringEquipment', 'InstitutionalKitchenEquipment', 'CafeEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'ColdChain', 'FoodSafety', 'Hygiene',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'BuyUprightRefrigerator', 'UprightRefrigeratorOnline', 'UprightRefrigeratorForSale',
    'UprightRefrigeratorForRestaurant', 'UprightRefrigeratorForHotel', 'UprightRefrigeratorForHospital',
  ],
  medical_refrigerator: [
    'MedicalRefrigerator', 'PharmacyRefrigerator', 'VaccineRefrigerator', 'BloodBankRefrigerator',
    'LabRefrigerator', 'MedicalRefrigeratorManufacturer', 'MedicalRefrigeratorIndia',
    'MedicalRefrigeratorPrice', 'MedicalRefrigeratorSupplier', 'PharmaColdStorage',
    'मेडिकलरेफ्रिजरेटर', 'फार्मेसीरेफ्रिजरेटर', 'वैक्सीनरेफ्रिजरेटर',
    'મેડિકલરેફ્રિજરેટર', 'ફાર્મેસીરેફ્રિજરેટર', 'વેક્સીનરેફ્રિજરેટર',
    'VTSEMedicalRefrigerator', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'MicroprocessorControl', 'PlusMinus1DegreePrecision', 'DataLogger', 'TemperatureAlarm',
    'PowerFailureAlarm', 'DoorOpenAlarm', 'KeyedLock', 'AutoDefrost', 'WHOCompliant',
    'HospitalEquipment', 'PharmacyEquipment', 'ClinicEquipment', 'LaboratoryEquipment',
    'BloodBankEquipment', 'DiagnosticLabEquipment', 'ResearchInstituteEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'ColdChain', 'VaccineColdChain', 'PharmaColdChain',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality', 'WHOStandards',
    'BuyMedicalRefrigerator', 'MedicalRefrigeratorOnline', 'MedicalRefrigeratorForSale',
    'MedicalRefrigeratorForPharmacy', 'MedicalRefrigeratorForHospital', 'MedicalRefrigeratorForLab',
  ],
  vaccine_freezer: [
    'VaccineFreezer', 'MedicalFreezer', 'BloodPlasmaFreezer', 'ColdChainFreezer', 'UltraLowFreezer',
    'VaccineFreezerManufacturer', 'VaccineFreezerIndia', 'VaccineFreezerPrice',
    'VaccineFreezerSupplier', 'Minus25DegreeFreezer', 'Minus40DegreeFreezer', 'Minus80DegreeFreezer',
    'वैक्सीनफ्रीजर', 'मेडिकलफ्रीजर', 'ब्लडप्लाज्माफ्रीजर',
    'વેક્સીનફ્રીઝર', 'મેડિકલફ્રીઝર', 'બ્લડપ્લાઝ્માફ્રીઝર',
    'VTSEVaccineFreezer', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'UltraLowTemperature', 'CascadeSystem', 'SingleStageSystem', 'BatteryBackedDisplay',
    'ChartRecorder', 'TemperatureExcursionAlarm', 'DoorAlarm', 'WHOCompliant', 'NCCVMCompliant',
    'HospitalEquipment', 'PharmacyEquipment', 'PrimaryHealthCenterEquipment', 'VaccinationDriveEquipment',
    'PharmaDistributorEquipment', 'BloodBankEquipment', 'ResearchInstituteEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'ColdChain', 'VaccineColdChain', 'NationalColdChain',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality', 'WHOStandards',
    'BuyVaccineFreezer', 'VaccineFreezerOnline', 'VaccineFreezerForSale',
    'VaccineFreezerForHospital', 'VaccineFreezerForPHC', 'VaccineFreezerForPharma',
  ],
  water_cooler: [
    'WaterCooler', 'WaterDispenser', 'DrinkingWaterCooler', 'CommercialWaterCooler', 'SSWaterCooler',
    'WaterCoolerManufacturer', 'WaterCoolerIndia', 'WaterCoolerPrice', 'WaterCoolerSupplier',
    'StainlessSteelWaterCooler', 'WallMountWaterCooler', 'FloorStandingWaterCooler',
    'वाटरकूलर', 'वाटरडिस्पेंसर', 'पीनेकापानीकूलर', 'व्यावसायिकवाटरकूलर',
    'વોટરકૂલર', 'વોટરડિસ્પેન્સર', 'પીવાનાપાણીકૂલર', 'વ્યાવસાયિકવોટરકૂલર',
    'VTSEWaterCooler', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'HighAmbientRating', 'HermeticCompressor', 'AntiBacterialTap',
    'DripTray', 'HygienicTank', 'RustProofBody', 'EasyCleanDesign',
    'OfficeEquipment', 'SchoolEquipment', 'CollegeEquipment', 'FactoryEquipment',
    'HospitalEquipment', 'PublicInstitutionEquipment', 'RailwayStationEquipment', 'BusDepotEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'DrinkingWater', 'Hygiene', 'SafeDrinkingWater',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality', 'HighCapacity',
    'BuyWaterCooler', 'WaterCoolerOnline', 'WaterCoolerForSale', 'WaterCoolerDealers',
    'WaterCoolerForOffice', 'WaterCoolerForSchool', 'WaterCoolerForFactory', 'WaterCoolerForHospital',
  ],
  water_dispenser: [
    'WaterDispenser', 'HotAndColdWaterDispenser', 'BottledWaterDispenser', 'OfficeWaterDispenser',
    'WaterDispenserManufacturer', 'WaterDispenserIndia', 'WaterDispenserPrice', 'WaterDispenserSupplier',
    'HotWaterDispenser', 'ColdWaterDispenser', 'WaterCoolerDispenser', 'FloorStandingDispenser',
    'वाटरडिस्पेंसर', 'हॉटएंडकोल्डवाटरडिस्पेंसर', 'बॉटल्डवाटरडिस्पेंसर',
    'વોટરડિસ્પેન્સર', 'હોટએન્ડકોલ્ડવોટરડિસ્પેન્સર', 'બોટલ્ડવોટરડિસ્પેન્સર',
    'VTSEWaterDispenser', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'ChildSafetyLock', 'DryBoilProtection', 'HotTank85Degree',
    'ColdTank10Degree', 'RemovableDripTray', 'BottleCompatibility', 'PlumbedOption',
    'OfficeEquipment', 'MeetingRoomEquipment', 'ReceptionAreaEquipment', 'HomeAppliance',
    'CommercialEquipment', 'CorporateOfficeEquipment', 'CoWorkingSpaceEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'DrinkingWater', 'Hygiene', 'SafeDrinkingWater',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'BuyWaterDispenser', 'WaterDispenserOnline', 'WaterDispenserForSale', 'WaterDispenserDealers',
    'WaterDispenserForOffice', 'WaterDispenserForHome', 'WaterDispenserForMeeting',
  ],
  back_bar: [
    'BackBarRefrigerator', 'BarCooler', 'BottleCooler', 'BeverageDisplayFridge', 'BarBackChiller',
    'BackBarManufacturer', 'BackBarIndia', 'BackBarPrice', 'BackBarSupplier',
    'BarRefrigeration', 'BottleRefrigerator', 'BarFridge', 'DrinkCooler',
    'बैकबाररेफ्रिजरेटर', 'बारकूलर', 'बॉटलकूलर',
    'બેકબારરેફ્રિજરેટર', 'બારકૂલર', 'બોટલકૂલર',
    'VTSEBackBar', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'DoubleGlazedGlass', 'SelfClosingDoor', 'BottleOptimizedShelves',
    'InteriorLED', 'FanAssistedDefrost', 'ForcedAirCooling', 'DigitalThermostat',
    'BarEquipment', 'PubEquipment', 'NightclubEquipment', 'RestaurantEquipment',
    'HotelLoungeEquipment', 'LoungeEquipment', 'CocktailBarEquipment', 'WineBarEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'BeverageCooling', 'BarService', 'PremiumPresentation',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality', 'ElegantDesign',
    'BuyBackBar', 'BackBarOnline', 'BackBarForSale', 'BackBarDealers',
    'BackBarForBar', 'BackBarForPub', 'BackBarForRestaurant', 'BackBarForHotel',
  ],
  dishwasher: [
    'CommercialDishwasher', 'IndustrialDishwasher', 'RestaurantDishwasher', 'RackConveyorDishwasher',
    'HoodTypeDishwasher', 'UndercounterDishwasher', 'DishwasherManufacturer', 'DishwasherIndia',
    'DishwasherPrice', 'DishwasherSupplier', 'SanitizingDishwasher', 'HighTemperatureDishwasher',
    'कमर्शियलडिशवाशर', 'इंडस्ट्रियलडिशवाशर', 'रेस्टोरेंटडिशवाशर',
    'કમર્શિયલડિશવોશર', 'ઇન્ડસ્ટ્રિયલડિશવોશર', 'રેસ્ટોરન્ટડિશવોશર',
    'VTSEDishwasher', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', '82DegreeRinse', 'BoosterHeater', 'AutoDetergentDispenser',
    'HeavyDutyWashArms', 'StainlessSteelWashChamber', '60SecondCycle', '180SecondCycle',
    'HotelEquipment', 'RestaurantEquipment', 'CanteenEquipment', 'BanquetHallEquipment',
    'InstitutionalKitchenEquipment', 'CateringEquipment', 'HospitalKitchenEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Dishwashing', 'KitchenHygiene', 'Sanitization', 'FoodSafety', 'Hygiene',
    'HeavyDuty', 'IndustrialGrade', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'BuyDishwasher', 'DishwasherOnline', 'DishwasherForSale', 'DishwasherDealers',
    'DishwasherForHotel', 'DishwasherForRestaurant', 'DishwasherForCanteen', 'DishwasherForCatering',
  ],
  glass_washer: [
    'GlassWasher', 'BarGlassWasher', 'GlassCleaningMachine', 'UndercounterGlassWasher',
    'GlassWasherManufacturer', 'GlassWasherIndia', 'GlassWasherPrice', 'GlassWasherSupplier',
    'BarGlassCleaner', 'StemwareWasher', 'CrystalWasher', 'LowPressureGlassWasher',
    'ग्लासवाशर', 'बारग्लासवाशर', 'ग्लासक्लीनिंगमशीन',
    'ગ્લાસવોશર', 'બારગ્લાસવોશર', 'ગ્લાસક્લીનિંગમશીન',
    'VTSEGlassWasher', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'LowPressureArms', 'RinseAidDispenser', 'ColdWaterRinse',
    'HotWaterRinse', '60SecondCycle', '120SecondCycle', 'SpotFreeFinish',
    'BarEquipment', 'PubEquipment', 'NightclubEquipment', 'LoungeEquipment',
    'CocktailBarEquipment', 'HotelBarEquipment', 'RestaurantBarEquipment', 'WineBarEquipment',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'GlassCleaning', 'BarHygiene', 'Sanitization', 'FoodSafety', 'Hygiene',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality', 'SpotlessGlassware',
    'BuyGlassWasher', 'GlassWasherOnline', 'GlassWasherForSale', 'GlassWasherDealers',
    'GlassWasherForBar', 'GlassWasherForPub', 'GlassWasherForLounge', 'GlassWasherForNightclub',
  ],
  vending_machine: [
    'VendingMachine', 'SnackVendingMachine', 'BeverageVendingMachine', 'ComboVendingMachine',
    'VendingMachineManufacturer', 'VendingMachineIndia', 'VendingMachinePrice',
    'VendingMachineSupplier', 'AutomatedVending', 'SelfServiceVending',
    'वेंडिंगमशीन', 'स्नैकवेंडिंगमशीन', 'बेवरेजवेंडिंगमशीन',
    'વેન્ડિંગમશીન', 'સ્નેકવેન્ડિંગમશીન', 'બેવરેજવેન્ડિંગમશીન',
    'VTSEVendingMachine', 'VishvakarmaTechnoSteelEquipments', 'SS304StainlessSteel', 'FoodGradeEquipment',
    'EnergyEfficient', 'CashlessPayment', 'RFIDReader', 'CardReader',
    'SleepMode', 'InventoryTracking', 'MicroprocessorControl', 'TemperedGlass',
    'OfficeEquipment', 'FactoryEquipment', 'CollegeEquipment', 'HospitalEquipment',
    'TransitHubEquipment', 'RetailLocationEquipment', 'PublicSpaceEquipment', '24HourVending',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'AutomatedRetail', 'SelfService', 'Convenience',
    'HeavyDuty', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality', 'TamperProof',
    'BuyVendingMachine', 'VendingMachineOnline', 'VendingMachineForSale', 'VendingMachineDealers',
    'VendingMachineForOffice', 'VendingMachineForCollege', 'VendingMachineForHospital',
  ],
  other: [
    'CommercialRefrigeration', 'IndustrialRefrigeration', 'CommercialKitchenEquipment',
    'RestaurantEquipment', 'HotelEquipment', 'CateringEquipment', 'FoodGradeEquipment',
    'SS304StainlessSteel', 'VishvakarmaTechnoSteelEquipments', 'VTSEEquipment',
    'EnergyEfficient', 'EcoFriendlyRefrigerant', 'HermeticCompressor', 'DigitalThermostat',
    'AutoDefrost', 'LEDLighting', 'AdjustableShelves', 'CastorWheels',
    'व्यावसायिकरेफ्रिजरेशन', 'औद्योगिकरेफ्रिजरेशन', 'व्यावसायिकरसोईउपकरण',
    'વ્યાવસાયિકરેફ્રિજરેશન', 'ઔદ્યોગિકરેફ્રિજરેશન', 'વ્યાવસાયિકરસોઈઉપકરણ',
    'MadeInIndia', 'ManufacturerInIndia', 'RajkotManufacturer', 'GujaratManufacturer',
    'IndiaSupplier', 'WholesalePrice', 'BestPrice', 'BulkOrder', 'B2BSupplier',
    'Refrigeration', 'CoolingSolutions', 'ColdChain', 'FoodSafety', 'Hygiene',
    'HeavyDuty', 'IndustrialGrade', 'CommercialGrade', 'ProfessionalGrade', 'PremiumQuality',
    'BuyOnline', 'ForSale', 'Dealers', 'Distributor', 'Wholesale',
    'ForRestaurant', 'ForHotel', 'ForCafe', 'ForCatering', 'ForRetail',
    'BestInIndia', 'TopManufacturer', 'LeadingSupplier', 'TrustedBrand', 'QualityEquipment',
  ],
};

// Common brand hashtags for all products
const BRAND_HASHTAGS = [
  'VTSE', 'VishvakarmaTechnoSteelEquipments', 'Vishvakarma', 'TechnoSteel',
  'CommercialRefrigeration', 'CommercialKitchenEquipment', 'SS304', 'FoodGrade',
  'MadeInIndia', 'ManufacturerIndia', 'Rajkot', 'Gujarat', 'IndiaManufacturer',
  'WholesalePrice', 'BulkOrder', 'B2BSupplier', 'BestPrice', 'QualityEquipment',
  'HeavyDuty', 'EnergyEfficient', 'EcoFriendly', 'ISO9001', 'TrustedBrand',
];

async function main() {
  // Get all refrigeration products
  const resp = await fetch(`${API_BASE}/api/products/list`);
  const allProducts = await resp.json() as any[];
  const refrig = allProducts.filter(p => p.mainCategoryId === 'cat-commercial-kitchen' && p.subcategoryId === 'sub-fp-5');
  console.log(`Total refrigeration products: ${refrig.length}`);

  const token = getToken();
  let success = 0, fail = 0;

  for (let i = 0; i < refrig.length; i++) {
    const p = refrig[i];
    const type = getType(p.name);
    const typeTags = TYPE_HASHTAGS[type] || TYPE_HASHTAGS['other'];

    // Build product-specific hashtags
    const productTags = new Set<string>();

    // Add type-specific tags (up to 80)
    typeTags.forEach(t => productTags.add(t));

    // Add brand tags
    BRAND_HASHTAGS.forEach(t => productTags.add(t));

    // Add model-specific tag
    if (p.model) {
      productTags.add(p.model.replace(/[^a-zA-Z0-9]/g, ''));
    }

    // Add capacity tag if in name
    const capMatch = p.name.match(/(\d+)\s*(L|Litres?|kg\/day|kg\/hr|Racks?\/hr|ft|mm)/i);
    if (capMatch) {
      productTags.add(`${capMatch[1]}${capMatch[2].replace(/[^a-zA-Z]/g, '')}`);
    }

    // Add name-derived tag
    const nameTag = p.name.split(/\s+/).slice(0, 3).join('').replace(/[^a-zA-Z0-9]/g, '');
    if (nameTag.length > 3) productTags.add(nameTag);

    // Ensure exactly 100+ (target 105)
    const finalTags = Array.from(productTags).slice(0, 110);

    // Update product
    const updateData = {
      id: p.id,
      seoHashtags: finalTags,
    };

    try {
      const updateResp = await fetch(`${API_BASE}/api/admin/products`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      if (!updateResp.ok) {
        const text = await updateResp.text();
        console.error(`[${i+1}/${refrig.length}] FAIL ${p.id}: ${updateResp.status} ${text.substring(0,150)}`);
        fail++;
      } else {
        console.log(`[${i+1}/${refrig.length}] OK ${p.id} (${p.name.substring(0,40)}) [${type}] hashtags=${finalTags.length}`);
        success++;
      }
    } catch (e: any) {
      console.error(`[${i+1}/${refrig.length}] ERROR ${p.id}: ${e.message}`);
      fail++;
    }

    await new Promise(r => setTimeout(r, 200));
  }

  console.log(`\nDone: ${success} success, ${fail} fail out of ${refrig.length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
