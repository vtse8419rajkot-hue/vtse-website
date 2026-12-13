/**
 * Ensures ALL refrigeration products have 100+ hashtags.
 * Adds supplementary hashtags to products that are below 100.
 * Usage: bun run scripts/ensure-100-hashtags.ts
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

function getType(name: string): string {
  const nl = name.toLowerCase();
  if (nl.includes('visi cooler')) return 'visi_cooler';
  if (nl.includes('deep freezer') || (nl.includes('chest') && nl.includes('freezer'))) return 'deep_freezer';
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

// Extra hashtags to supplement each type and reach 100+
const EXTRA_TAGS: Record<string, string[]> = {
  visi_cooler: [
    'RefrigeratedMerchandiser', 'BeverageMerchandiser', 'ChilledDisplayUnit',
    'ColdDisplayCabinet', 'CoolerForRetail', 'CoolerForShop', 'CoolerForBakery',
    'VisiCoolerForSupermarket', 'VisiCoolerForConvenienceStore', 'VisiCoolerForKirana',
    'DoubleGlassDoorCooler', 'TripleGlassDoorCooler', 'SingleGlassDoorCooler',
  ],
  deep_freezer: [
    'HardTopChestFreezer', 'GlassTopChestFreezer', 'SolidLidChestFreezer',
    'EutecticFreezer', 'CombinationFreezer', 'MobileFreezer', 'ChestFreezerOnWheels',
    'DeepFreezerForPharmacy', 'DeepFreezerForLab', 'DeepFreezerForVaccine',
    'DeepFreezerForIceCreamParlor', 'DeepFreezerForMeatShop', 'DeepFreezerForSeafood',
    'FastFreezeFunction', 'KeyLockFreezer', 'CasterWheelsFreezer',
  ],
  vertical_freezer: [
    'VerticalDisplayFreezer', 'FrozenFoodDisplayCabinet', 'GlassDoorDisplayFreezer',
    'TripleGlazedGlassFreezer', 'HeatedGlassDoorFreezer', 'SelfClosingFreezerDoor',
    'VerticalFreezerForSupermarket', 'VerticalFreezerForConvenienceStore',
    'VerticalFreezerForIceCream', 'VerticalFreezerForMeat', 'VerticalFreezerForSeafood',
    'FrozenFoodRetail', 'IceCreamRetail', 'FreezerForRetail', 'FreezerForStore',
  ],
  ice_flake_machine: [
    'FlakeIceMachineManufacturer', 'FlakeIce80kg', 'FlakeIce150kg', 'FlakeIce300kg',
    'FlakeIce500kg', 'FlakeIce750kg', 'FlakeIce1000kg', 'SeafoodFlakeIce',
    'MeatFlakeIce', 'BakeryFlakeIce', 'MedicalFlakeIce', 'ConcreteCoolingFlakeIce',
    'IndustrialFlakeIce', 'CommercialFlakeIceMaker', 'StainlessSteelFlakeIceMachine',
  ],
  ice_machine: [
    'IceCubeMaker30kg', 'IceCubeMaker50kg', 'IceCubeMaker100kg', 'IceCubeMaker200kg',
    'IceCubeMaker500kg', 'CubeIceMachineManufacturer', 'CrescentIceMachine',
    'IceMachineForBar', 'IceMachineForCocktail', 'IceMachineForBeverage',
    'IceMachineForSeafood', 'IceMachineForHospital', 'CrystalClearCubeIce',
    'HoshizakiStyleIceMachine', 'IceStorageBin', 'IceDispenserMachine',
  ],
  pastry_cabinet: [
    'PastryDisplayFridgeManufacturer', 'CakeDisplayCabinet', 'BakeryDisplayFridge',
    'MithaiDisplayCounter', 'ChocolateDisplayCabinet', 'DessertDisplayFridge',
    'ConfectioneryDisplayFridge', 'SweetShopDisplay', 'BakeryDisplayCounter',
    'PastryDisplayForBakery', 'PastryDisplayForCafe', 'PastryDisplayForHotel',
    'CurvedGlassPastryCabinet', 'AdjustableHumidityCabinet', 'AntiFogGlassCabinet',
  ],
  preparation_table: [
    'RefrigeratedPrepTableManufacturer', 'PizzaPrepTableRefrigerated',
    'SaladPrepTableRefrigerated', 'SandwichPrepTable', 'SubPrepTable',
    'GantryPrepTable', 'MakeTableRefrigerated', 'PrepTableWithGastronorm',
    'PrepTableForPizzaShop', 'PrepTableForSandwichShop', 'PrepTableForSaladBar',
    'PrepTableForBurgerJoint', 'PrepTableForQSR', 'PrepTableWithColdPans',
    'RefrigeratedWorkTable',
  ],
  supermarket: [
    'SupermarketChillerManufacturer', 'OpenFrontChiller', 'MultiDeckDisplayChiller',
    'OpenDisplayFreezer', 'SupermarketDisplayCooler', 'RetailDisplayChiller',
    'SupermarketRefrigerationManufacturer', 'OpenChillerForSupermarket',
    'MultiDeckForSupermarket', 'NightCurtainChiller', 'RetailRefrigerationIndia',
    'SupermarketEquipmentIndia', 'HypermarketEquipment', 'GroceryStoreChiller',
    'ConvenienceStoreChiller',
  ],
  under_counter: [
    'UnderCounterRefrigeratorManufacturer', 'UndercounterFreezerManufacturer',
    'UndercounterChillerManufacturer', 'BuiltInUnderCounter', 'UnderCounterWithWorktop',
    'UnderCounterForBar', 'UnderCounterForRestaurant', 'UnderCounterForCafe',
    'UnderCounterForHotel', 'UnderCounterForCatering', 'UnderCounterForQSR',
    'FrontBreathingUnderCounter', 'CommercialUnderCounterFridge',
    'UnderCounterSS304', 'UnderCounterWithCastors',
  ],
  upright_freezer: [
    'UprightFreezerManufacturer', 'CommercialUprightFreezerManufacturer',
    'GlassDoorUprightFreezer', 'SolidDoorUprightFreezer', 'SelfClosingUprightFreezer',
    'UprightFreezerForRestaurant', 'UprightFreezerForHotel', 'UprightFreezerForCatering',
    'UprightFreezerForInstitution', 'UprightFreezerForLab', 'UprightFreezerForHospital',
    'VerticalFreezerSS304', 'UprightFreezerWithAlarm', 'UprightFreezerWithLED',
    'AdjustableShelvesFreezer',
  ],
  upright_refrigerator: [
    'UprightRefrigeratorManufacturer', 'CommercialUprightRefrigeratorManufacturer',
    'GlassDoorUprightRefrigerator', 'SolidDoorUprightRefrigerator',
    'UprightChillerManufacturer', 'UprightRefrigeratorForRestaurant',
    'UprightRefrigeratorForHotel', 'UprightRefrigeratorForHospital',
    'UprightRefrigeratorForCatering', 'UprightRefrigeratorForInstitution',
    'VerticalChillerSS304', 'UprightChillerWithLED', 'AdjustableShelvesChiller',
    'RemovableCondenserFilter', 'CommercialVerticalRefrigerator',
  ],
  medical_refrigerator: [
    'MedicalRefrigeratorManufacturer', 'PharmacyRefrigeratorManufacturer',
    'VaccineRefrigeratorManufacturer', 'BloodBankRefrigeratorManufacturer',
    'LabRefrigeratorManufacturer', 'MedicalFridgeForHospital',
    'MedicalFridgeForPharmacy', 'MedicalFridgeForClinic', 'MedicalFridgeForLab',
    'MedicalFridgeForBloodBank', 'MedicalFridgeForDiagnostic', 'WHOCompliantRefrigerator',
    'PlusMinus1DegreeFridge', 'DataLoggerRefrigerator', 'PharmaColdStorageFridge',
    'MicroprocessorControlledFridge', 'KeyLockMedicalFridge', 'AutoDefrostMedicalFridge',
  ],
  vaccine_freezer: [
    'VaccineFreezerManufacturer', 'MedicalFreezerManufacturer',
    'BloodPlasmaFreezerManufacturer', 'ColdChainFreezerManufacturer',
    'UltraLowFreezerManufacturer', 'VaccineFreezerForHospital',
    'VaccineFreezerForPHC', 'VaccineFreezerForPharma', 'VaccineFreezerForBloodBank',
    'VaccineFreezerForResearch', 'WHOCompliantFreezer', 'NCCVMCompliantFreezer',
    'Minus25DegreeFreezer', 'Minus40DegreeFreezer', 'CascadeSystemFreezer',
    'BatteryBackedFreezer', 'ChartRecorderFreezer', 'TemperatureExcursionAlarm',
  ],
  water_cooler: [
    'WaterCoolerManufacturer', 'CommercialWaterCoolerManufacturer',
    'SSWaterCoolerManufacturer', 'StainlessSteelWaterCoolerManufacturer',
    'WallMountWaterCooler', 'FloorStandingWaterCooler', 'WaterCoolerForOffice',
    'WaterCoolerForSchool', 'WaterCoolerForCollege', 'WaterCoolerForFactory',
    'WaterCoolerForHospital', 'WaterCoolerForPublic', 'WaterCoolerForRailway',
    'WaterCoolerForBusDepot', 'WaterCoolerWithRefrigerator', 'HighAmbientWaterCooler',
    'RustProofWaterCooler', 'HygienicWaterCooler',
  ],
  water_dispenser: [
    'WaterDispenserManufacturer', 'HotAndColdWaterDispenserManufacturer',
    'BottledWaterDispenserManufacturer', 'OfficeWaterDispenserManufacturer',
    'WaterDispenserForOffice', 'WaterDispenserForHome', 'WaterDispenserForMeeting',
    'WaterDispenserForReception', 'WaterDispenserForCorporate', 'WaterDispenserForCoworking',
    'HotWaterDispenser', 'ColdWaterDispenser', 'ChildSafetyLockDispenser',
    'DryBoilProtection', 'PlumbedWaterDispenser', 'BottleCompatibleDispenser',
    'FloorStandingDispenser', 'TableTopDispenser',
  ],
  back_bar: [
    'BackBarRefrigeratorManufacturer', 'BarCoolerManufacturer',
    'BottleCoolerManufacturer', 'BeverageDisplayFridgeManufacturer',
    'BarBackChillerManufacturer', 'BackBarForBar', 'BackBarForPub',
    'BackBarForNightclub', 'BackBarForRestaurant', 'BackBarForHotel',
    'BackBarForLounge', 'BackBarForCocktailBar', 'BackBarForWineBar',
    'DoubleGlazedBackBar', 'BottleOptimizedBackBar', 'SelfClosingBackBar',
    'InteriorLEDBackBar', 'FanAssistedBackBar',
  ],
  dishwasher: [
    'CommercialDishwasherManufacturer', 'IndustrialDishwasherManufacturer',
    'RestaurantDishwasherManufacturer', 'RackConveyorDishwasherManufacturer',
    'HoodTypeDishwasherManufacturer', 'UndercounterDishwasherManufacturer',
    'DishwasherForHotel', 'DishwasherForRestaurant', 'DishwasherForCanteen',
    'DishwasherForBanquet', 'DishwasherForInstitution', 'DishwasherForCatering',
    'DishwasherForHospital', '82DegreeRinseDishwasher', 'BoosterHeaterDishwasher',
    'SanitizingDishwasher', 'HighTempDishwasher', '60SecondCycleDishwasher',
  ],
  glass_washer: [
    'GlassWasherManufacturer', 'BarGlassWasherManufacturer',
    'GlassCleaningMachineManufacturer', 'UndercounterGlassWasherManufacturer',
    'StemwareWasherManufacturer', 'CrystalWasherManufacturer',
    'GlassWasherForBar', 'GlassWasherForPub', 'GlassWasherForNightclub',
    'GlassWasherForLounge', 'GlassWasherForCocktailBar', 'GlassWasherForHotelBar',
    'LowPressureGlassWasher', 'RinseAidGlassWasher', 'ColdWaterRinseGlassWasher',
    'SpotFreeGlassWasher', '60SecondGlassWasher', '120SecondGlassWasher',
  ],
  vending_machine: [
    'VendingMachineManufacturer', 'SnackVendingMachineManufacturer',
    'BeverageVendingMachineManufacturer', 'ComboVendingMachineManufacturer',
    'VendingMachineForOffice', 'VendingMachineForFactory', 'VendingMachineForCollege',
    'VendingMachineForHospital', 'VendingMachineForTransit', 'VendingMachineForRetail',
    'CashlessVendingMachine', 'RFIDVendingMachine', 'CardReaderVendingMachine',
    'AutomatedVendingMachine', 'SelfServiceVendingMachine', '24HourVendingMachine',
    'TamperProofVendingMachine', 'MicroprocessorVendingMachine',
  ],
  other: [
    'CommercialRefrigerationManufacturer', 'IndustrialRefrigerationManufacturer',
    'CommercialKitchenEquipmentManufacturer', 'RestaurantEquipmentManufacturer',
    'HotelEquipmentManufacturer', 'CateringEquipmentManufacturer',
    'SS304EquipmentManufacturer', 'FoodGradeEquipmentManufacturer',
    'EnergyEfficientRefrigeration', 'EcoFriendlyRefrigeration',
    'HermeticCompressorRefrigeration', 'DigitalThermostatRefrigeration',
    'AutoDefrostRefrigeration', 'LEDLightingRefrigeration', 'AdjustableShelvesRefrigeration',
    'CastorWheelsRefrigeration', 'MadeInIndiaRefrigeration', 'WholesaleRefrigeration',
  ],
};

async function main() {
  const resp = await fetch(`${API_BASE}/api/products/list`);
  const allProducts = await resp.json() as any[];
  const refrig = allProducts.filter(p => p.mainCategoryId === 'cat-commercial-kitchen' && p.subcategoryId === 'sub-fp-5');
  console.log(`Processing ${refrig.length} products...`);

  const token = getToken();
  let success = 0, fail = 0, alreadyOk = 0;

  for (let i = 0; i < refrig.length; i++) {
    const p = refrig[i];

    // Get current hashtags
    const fullResp = await fetch(`${API_BASE}/api/products/${p.id}`);
    const full = await fullResp.json() as any;
    const currentTags = new Set<string>(full.seoHashtags || []);

    if (currentTags.size >= 100) {
      alreadyOk++;
      continue;
    }

    // Add extra tags for this type
    const type = getType(p.name);
    const extra = EXTRA_TAGS[type] || EXTRA_TAGS['other'];
    extra.forEach(t => currentTags.add(t));

    // Add generic refrigeration tags if still below 100
    const GENERIC_TAGS = [
      'RefrigerationEquipmentIndia', 'CommercialRefrigerationIndia',
      'IndustrialRefrigerationIndia', 'RefrigerationSupplierIndia',
      'RefrigerationManufacturerIndia', 'RefrigerationDealersIndia',
      'RefrigerationDistributorIndia', 'RefrigerationWholesaleIndia',
      'BuyRefrigerationIndia', 'RefrigerationOnlineIndia',
      'RefrigerationForSaleIndia', 'RefrigerationNearMe',
      'BestRefrigerationIndia', 'TopRefrigerationIndia',
      'QualityRefrigerationIndia', 'PremiumRefrigerationIndia',
      'HeavyDutyRefrigeration', 'CommercialGradeRefrigeration',
      'ProfessionalRefrigeration', 'IndustrialGradeRefrigeration',
    ];
    for (const t of GENERIC_TAGS) {
      if (currentTags.size >= 105) break;
      currentTags.add(t);
    }

    const finalTags = Array.from(currentTags).slice(0, 115);

    try {
      const updateResp = await fetch(`${API_BASE}/api/admin/products`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: p.id,
          seoHashtags: finalTags,
        }),
      });

      if (!updateResp.ok) {
        console.error(`[${i+1}] FAIL ${p.id}: ${updateResp.status}`);
        fail++;
      } else {
        console.log(`[${i+1}/${refrig.length}] OK ${p.id} (${p.name.substring(0,40)}) [${type}] ${currentTags.size}->${finalTags.length} hashtags`);
        success++;
      }
    } catch (e: any) {
      console.error(`[${i+1}] ERROR ${p.id}: ${e.message}`);
      fail++;
    }

    await new Promise(r => setTimeout(r, 200));
  }

  console.log(`\nDone: ${success} updated, ${alreadyOk} already 100+, ${fail} fail`);
}

main().catch(e => { console.error(e); process.exit(1); });
