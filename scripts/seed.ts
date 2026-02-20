/**
 * SCW — Script de datos de ejemplo (seed)
 *
 * Uso:
 *   FIREBASE_PROJECT_ID=your-project npx ts-node scripts/seed.ts
 *
 * O con el emulador local:
 *   FIRESTORE_EMULATOR_HOST=localhost:8080 FIREBASE_PROJECT_ID=demo-scw npx ts-node scripts/seed.ts
 */

import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp({ projectId: process.env['FIREBASE_PROJECT_ID'] ?? 'demo-scw' });
}

const db = admin.firestore();
const batch = () => db.batch();

const SERVICE_TYPES = [
  { id: 'scw-express', code: 'SCW_EXPRESS', name: 'SCW EXPRESS', description: 'Lavado exterior', includes: ['Lavado exterior'], active: true, sortOrder: 1 },
  { id: 'scw-esencial', code: 'SCW_ESENCIAL', name: 'SCW ESENCIAL', description: 'Lavado exterior y aspirado', includes: ['Lavado exterior', 'Aspirado'], active: true, sortOrder: 2 },
  { id: 'scw-gold', code: 'SCW_GOLD', name: 'SCW GOLD', description: 'Lavado exterior, aspirado y teflón', includes: ['Lavado exterior', 'Aspirado', 'Teflón'], active: true, sortOrder: 3 },
  { id: 'scw-platinum', code: 'SCW_PLATINUM', name: 'SCW PLATINUM', description: 'Gold + descontaminado y encerado', includes: ['Lavado exterior', 'Aspirado', 'Teflón', 'Descontaminado', 'Encerado'], active: true, sortOrder: 4 },
  { id: 'scw-deluxe', code: 'SCW_DELUXE', name: 'SCW DELUXE', description: 'Gold + lavado de vestiduras', includes: ['Lavado exterior', 'Aspirado', 'Teflón', 'Lavado de vestiduras'], active: true, sortOrder: 5 },
  { id: 'scw-black', code: 'SCW_BLACK', name: 'SCW BLACK', description: 'Gold + pulido y encerado', includes: ['Lavado exterior', 'Aspirado', 'Teflón', 'Pulido', 'Encerado'], active: true, sortOrder: 6 },
];

const SIZE_CATEGORIES = [
  { id: 'coche', name: 'COCHE', displayName: 'Coche', active: true, sortOrder: 1 },
  { id: 'camioneta', name: 'CAMIONETA', displayName: 'Camioneta', active: true, sortOrder: 2 },
  { id: 'camioneta-mediana', name: 'CAMIONETA_MEDIANA', displayName: 'Camioneta Mediana', active: true, sortOrder: 3 },
  { id: 'camioneta-grande', name: 'CAMIONETA_GRANDE', displayName: 'Camioneta Grande', active: true, sortOrder: 4 },
  { id: 'van', name: 'VAN', displayName: 'Van', active: true, sortOrder: 5 },
];

// Pricing matrix: [serviceId, sizeId, priceMXN]
const PRICING: Array<[string, string, number]> = [
  ['scw-express', 'coche', 199], ['scw-express', 'camioneta', 249], ['scw-express', 'camioneta-mediana', 299], ['scw-express', 'camioneta-grande', 349], ['scw-express', 'van', 399],
  ['scw-esencial', 'coche', 299], ['scw-esencial', 'camioneta', 349], ['scw-esencial', 'camioneta-mediana', 399], ['scw-esencial', 'camioneta-grande', 449], ['scw-esencial', 'van', 499],
  ['scw-gold', 'coche', 449], ['scw-gold', 'camioneta', 549], ['scw-gold', 'camioneta-mediana', 649], ['scw-gold', 'camioneta-grande', 749], ['scw-gold', 'van', 849],
  ['scw-platinum', 'coche', 699], ['scw-platinum', 'camioneta', 849], ['scw-platinum', 'camioneta-mediana', 999], ['scw-platinum', 'camioneta-grande', 1149], ['scw-platinum', 'van', 1299],
  ['scw-deluxe', 'coche', 799], ['scw-deluxe', 'camioneta', 999], ['scw-deluxe', 'camioneta-mediana', 1199], ['scw-deluxe', 'camioneta-grande', 1399], ['scw-deluxe', 'van', 1599],
  ['scw-black', 'coche', 999], ['scw-black', 'camioneta', 1249], ['scw-black', 'camioneta-mediana', 1499], ['scw-black', 'camioneta-grande', 1749], ['scw-black', 'van', 1999],
];

// Duration matrix: [serviceId, sizeId, minutes]
const DURATIONS: Array<[string, string, number]> = [
  ['scw-express', 'coche', 30], ['scw-express', 'camioneta', 45], ['scw-express', 'camioneta-mediana', 50], ['scw-express', 'camioneta-grande', 60], ['scw-express', 'van', 70],
  ['scw-esencial', 'coche', 45], ['scw-esencial', 'camioneta', 60], ['scw-esencial', 'camioneta-mediana', 70], ['scw-esencial', 'camioneta-grande', 80], ['scw-esencial', 'van', 90],
  ['scw-gold', 'coche', 60], ['scw-gold', 'camioneta', 75], ['scw-gold', 'camioneta-mediana', 90], ['scw-gold', 'camioneta-grande', 105], ['scw-gold', 'van', 120],
  ['scw-platinum', 'coche', 90], ['scw-platinum', 'camioneta', 110], ['scw-platinum', 'camioneta-mediana', 130], ['scw-platinum', 'camioneta-grande', 150], ['scw-platinum', 'van', 170],
  ['scw-deluxe', 'coche', 120], ['scw-deluxe', 'camioneta', 150], ['scw-deluxe', 'camioneta-mediana', 180], ['scw-deluxe', 'camioneta-grande', 210], ['scw-deluxe', 'van', 240],
  ['scw-black', 'coche', 150], ['scw-black', 'camioneta', 180], ['scw-black', 'camioneta-mediana', 210], ['scw-black', 'camioneta-grande', 240], ['scw-black', 'van', 270],
];

// Time windows: Lun-Dom 07:00-19:00, cada 2h
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const TIME_WINDOWS = [
  { id: 'tw-07-09', label: '07:00 - 09:00', startTime: '07:00', endTime: '09:00', daysOfWeek: ALL_DAYS, active: true, sortOrder: 1 },
  { id: 'tw-09-11', label: '09:00 - 11:00', startTime: '09:00', endTime: '11:00', daysOfWeek: ALL_DAYS, active: true, sortOrder: 2 },
  { id: 'tw-11-13', label: '11:00 - 13:00', startTime: '11:00', endTime: '13:00', daysOfWeek: ALL_DAYS, active: true, sortOrder: 3 },
  { id: 'tw-13-15', label: '13:00 - 15:00', startTime: '13:00', endTime: '15:00', daysOfWeek: ALL_DAYS, active: true, sortOrder: 4 },
  { id: 'tw-15-17', label: '15:00 - 17:00', startTime: '15:00', endTime: '17:00', daysOfWeek: ALL_DAYS, active: true, sortOrder: 5 },
  { id: 'tw-17-19', label: '17:00 - 19:00', startTime: '17:00', endTime: '19:00', daysOfWeek: ALL_DAYS, active: true, sortOrder: 6 },
];

const VEHICLE_MAKES = [
  { id: 'nissan', name: 'Nissan', active: true },
  { id: 'volkswagen', name: 'Volkswagen', active: true },
  { id: 'chevrolet', name: 'Chevrolet', active: true },
  { id: 'toyota', name: 'Toyota', active: true },
  { id: 'honda', name: 'Honda', active: true },
  { id: 'ford', name: 'Ford', active: true },
  { id: 'kia', name: 'Kia', active: true },
  { id: 'hyundai', name: 'Hyundai', active: true },
];

const VEHICLE_MODELS = [
  { id: 'nissan-versa', makeId: 'nissan', name: 'Versa', sizeCategoryId: 'coche', active: true },
  { id: 'nissan-march', makeId: 'nissan', name: 'March', sizeCategoryId: 'coche', active: true },
  { id: 'nissan-sentra', makeId: 'nissan', name: 'Sentra', sizeCategoryId: 'coche', active: true },
  { id: 'nissan-kicks', makeId: 'nissan', name: 'Kicks', sizeCategoryId: 'camioneta', active: true },
  { id: 'nissan-xtrail', makeId: 'nissan', name: 'X-Trail', sizeCategoryId: 'camioneta-mediana', active: true },
  { id: 'nissan-np300', makeId: 'nissan', name: 'NP300', sizeCategoryId: 'camioneta-grande', active: true },
  { id: 'vw-jetta', makeId: 'volkswagen', name: 'Jetta', sizeCategoryId: 'coche', active: true },
  { id: 'vw-passat', makeId: 'volkswagen', name: 'Passat', sizeCategoryId: 'coche', active: true },
  { id: 'vw-tiguan', makeId: 'volkswagen', name: 'Tiguan', sizeCategoryId: 'camioneta-mediana', active: true },
  { id: 'vw-touareg', makeId: 'volkswagen', name: 'Touareg', sizeCategoryId: 'camioneta-grande', active: true },
  { id: 'chevy-aveo', makeId: 'chevrolet', name: 'Aveo', sizeCategoryId: 'coche', active: true },
  { id: 'chevy-trax', makeId: 'chevrolet', name: 'Trax', sizeCategoryId: 'camioneta', active: true },
  { id: 'chevy-equinox', makeId: 'chevrolet', name: 'Equinox', sizeCategoryId: 'camioneta-mediana', active: true },
  { id: 'chevy-traverse', makeId: 'chevrolet', name: 'Traverse', sizeCategoryId: 'camioneta-grande', active: true },
  { id: 'toyota-corolla', makeId: 'toyota', name: 'Corolla', sizeCategoryId: 'coche', active: true },
  { id: 'toyota-rav4', makeId: 'toyota', name: 'RAV4', sizeCategoryId: 'camioneta-mediana', active: true },
  { id: 'toyota-highlander', makeId: 'toyota', name: 'Highlander', sizeCategoryId: 'camioneta-grande', active: true },
  { id: 'honda-civic', makeId: 'honda', name: 'Civic', sizeCategoryId: 'coche', active: true },
  { id: 'honda-hrv', makeId: 'honda', name: 'HR-V', sizeCategoryId: 'camioneta', active: true },
  { id: 'honda-crv', makeId: 'honda', name: 'CR-V', sizeCategoryId: 'camioneta-mediana', active: true },
  { id: 'ford-fiesta', makeId: 'ford', name: 'Fiesta', sizeCategoryId: 'coche', active: true },
  { id: 'ford-escape', makeId: 'ford', name: 'Escape', sizeCategoryId: 'camioneta-mediana', active: true },
  { id: 'ford-explorer', makeId: 'ford', name: 'Explorer', sizeCategoryId: 'camioneta-grande', active: true },
  { id: 'kia-rio', makeId: 'kia', name: 'Rio', sizeCategoryId: 'coche', active: true },
  { id: 'kia-sportage', makeId: 'kia', name: 'Sportage', sizeCategoryId: 'camioneta-mediana', active: true },
  { id: 'hyundai-accent', makeId: 'hyundai', name: 'Accent', sizeCategoryId: 'coche', active: true },
  { id: 'hyundai-tucson', makeId: 'hyundai', name: 'Tucson', sizeCategoryId: 'camioneta-mediana', active: true },
];

const APP_CONFIG = {
  bufferMinutes: 15,
  minLeadTimeHours: 3,
  cancellationLeadTimeHours: 24,
  operationZones: [
    { id: 'cdmx', name: 'CDMX', state: 'Ciudad de México', municipalities: ['Benito Juárez', 'Coyoacán', 'Miguel Hidalgo', 'Cuauhtémoc', 'Álvaro Obregón', 'Iztapalapa', 'Tlalpan', 'Gustavo A. Madero', 'Azcapotzalco', 'Xochimilco'], active: true },
    { id: 'edomex-norte', name: 'Edomex Norte', state: 'Estado de México', municipalities: ['Huixquilucan', 'Naucalpan', 'Atizapán', 'Tlalnepantla'], active: true },
  ],
};

async function seed() {
  console.log('🌱 Iniciando seed de datos SCW...\n');

  // Services
  console.log('📦 Servicios...');
  let b = db.batch();
  for (const s of SERVICE_TYPES) {
    b.set(db.collection('serviceTypes').doc(s.id), { ...s, createdAt: admin.firestore.FieldValue.serverTimestamp() });
  }
  await b.commit();
  console.log(`   ✓ ${SERVICE_TYPES.length} servicios`);

  // Size categories
  console.log('🚗 Categorías de tamaño...');
  b = db.batch();
  for (const s of SIZE_CATEGORIES) {
    b.set(db.collection('vehicleSizeCategories').doc(s.id), s);
  }
  await b.commit();
  console.log(`   ✓ ${SIZE_CATEGORIES.length} categorías`);

  // Pricing
  console.log('💰 Precios...');
  b = db.batch();
  for (const [svcId, sizeId, price] of PRICING) {
    b.set(db.collection('pricingMatrix').doc(`${svcId}_${sizeId}`), {
      serviceTypeId: svcId, sizeCategoryId: sizeId, priceMXN: price,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(), updatedByAdminId: 'seed',
    });
  }
  await b.commit();
  console.log(`   ✓ ${PRICING.length} entradas de precios`);

  // Durations
  console.log('⏱  Duraciones...');
  b = db.batch();
  for (const [svcId, sizeId, dur] of DURATIONS) {
    b.set(db.collection('durationMatrix').doc(`${svcId}_${sizeId}`), {
      serviceTypeId: svcId, sizeCategoryId: sizeId, durationMinutes: dur,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(), updatedByAdminId: 'seed',
    });
  }
  await b.commit();
  console.log(`   ✓ ${DURATIONS.length} entradas de duraciones`);

  // Time windows
  console.log('🕐 Ventanas horarias...');
  b = db.batch();
  for (const tw of TIME_WINDOWS) {
    b.set(db.collection('timeWindows').doc(tw.id), tw);
  }
  await b.commit();
  console.log(`   ✓ ${TIME_WINDOWS.length} ventanas`);

  // Vehicle makes
  console.log('🏭 Marcas de vehículos...');
  b = db.batch();
  for (const m of VEHICLE_MAKES) {
    b.set(db.collection('vehicleMakes').doc(m.id), m);
  }
  await b.commit();
  console.log(`   ✓ ${VEHICLE_MAKES.length} marcas`);

  // Vehicle models
  console.log('🚘 Modelos de vehículos...');
  b = db.batch();
  for (const m of VEHICLE_MODELS) {
    b.set(db.collection('vehicleModels').doc(m.id), m);
  }
  await b.commit();
  console.log(`   ✓ ${VEHICLE_MODELS.length} modelos`);

  // App config
  console.log('⚙️  Configuración...');
  await db.collection('appConfig').doc('main').set({
    ...APP_CONFIG,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  console.log('   ✓ Config guardada');

  console.log('\n✅ Seed completado exitosamente.');
  console.log('\nPróximos pasos:');
  console.log('1. Crea un usuario admin en Firebase Auth');
  console.log('2. Llama a la función setUserRole para darle rol super_admin');
  console.log('3. Inicia sesión en el panel web: http://localhost:3001');
}

seed().then(() => process.exit(0)).catch(err => { console.error('❌ Error en seed:', err); process.exit(1); });
