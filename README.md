# SCW — Lavado de Autos a Domicilio 🚗🧼

Plataforma MVP de reservación de lavado de autos a domicilio para CDMX y Zona Metropolitana (Huixquilucan, Naucalpan, Atizapán, Tlalnepantla).

---

## Índice

1. [Arquitectura](#arquitectura)
2. [Requisitos previos](#requisitos-previos)
3. [Configuración local](#configuración-local)
4. [Variables de entorno](#variables-de-entorno)
5. [Correr el proyecto localmente](#correr-el-proyecto-localmente)
6. [Datos de prueba (Seed)](#datos-de-prueba-seed)
7. [Tests](#tests)
8. [Despliegue a producción](#despliegue-a-producción)
9. [Estructura del proyecto](#estructura-del-proyecto)
10. [Roles y permisos](#roles-y-permisos)
11. [Servicios disponibles](#servicios-disponibles)

---

## Arquitectura

```
monorepo (Turborepo + npm workspaces)
├── packages/
│   └── shared/          # Tipos TypeScript, schemas Zod, lógica de dominio pura
├── apps/
│   ├── functions/       # Firebase Cloud Functions v2 (backend)
│   ├── mobile/          # App React Native + Expo (iOS + Android)
│   └── web-admin/       # Panel administrativo Next.js 14
└── scripts/
    └── seed.ts          # Script para poblar datos de catálogo en Firestore
```

**Stack:**
- **Backend:** Firebase (Auth + Firestore + Cloud Functions + Storage)
- **Pagos:** Stripe (modo prueba / producción) + interfaz IPaymentProvider para migración futura a Conekta
- **Mapas:** Google Maps Directions API (optimización de rutas)
- **App móvil:** React Native + Expo (iOS 16+ / Android 10+)
- **Panel admin:** Next.js 14 App Router + Tailwind CSS

---

## Requisitos previos

| Herramienta | Versión mínima |
|---|---|
| Node.js | 18.x LTS |
| npm | 9.x |
| Firebase CLI | 13.x (`npm i -g firebase-tools`) |
| Expo CLI | `npm i -g expo-cli` |
| Java JDK (emuladores Android) | 11+ |

---

## Configuración local

### 1. Clonar el repositorio

```bash
git clone <repo-url>
cd AIFirstClaude
```

### 2. Instalar dependencias

```bash
npm install
```

Esto instala las dependencias de todos los workspaces (shared, functions, mobile, web-admin) en un solo paso gracias a Turborepo.

### 3. Configurar Firebase

```bash
firebase login
firebase use --add   # selecciona tu proyecto Firebase
```

O bien edita `.firebaserc` con el ID de tu proyecto:

```json
{
  "projects": {
    "default": "TU-PROJECT-ID"
  }
}
```

### 4. Copiar archivos de entorno

```bash
cp .env.example .env
cp apps/web-admin/.env.example apps/web-admin/.env.local
```

Edita ambos archivos con tus valores reales (ver sección [Variables de entorno](#variables-de-entorno)).

### 5. Configurar secretos en Firebase (Cloud Functions)

```bash
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
firebase functions:secrets:set GOOGLE_MAPS_API_KEY
```

Cada comando pedirá el valor de forma interactiva (nunca se guarda en código fuente).

---

## Variables de entorno

### Raíz del proyecto (`.env`)

```env
# Firebase Admin SDK (para scripts locales y emuladores)
FIREBASE_PROJECT_ID=tu-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@tu-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Stripe (modo prueba)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Google Maps
GOOGLE_MAPS_API_KEY=AIza...
```

> **Nota:** Para el emulador local, el SDK de admin se inicializa automáticamente sin credenciales adicionales.

### Panel admin (`apps/web-admin/.env.local`)

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=tu-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=tu-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=tu-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
```

### App móvil (`apps/mobile/app.json`)

Las claves de Firebase para la app móvil se configuran a través de los archivos nativos:
- **iOS:** `apps/mobile/ios/GoogleService-Info.plist` (descargar de Firebase Console)
- **Android:** `apps/mobile/android/app/google-services.json` (descargar de Firebase Console)

Para Stripe en la app:
```json
"extra": {
  "stripePublishableKey": "pk_test_..."
}
```

---

## Correr el proyecto localmente

### Emuladores de Firebase

```bash
# Inicia todos los emuladores (Auth, Firestore, Functions, Storage)
firebase emulators:start
```

Los emuladores estarán disponibles en:
- **UI:** http://localhost:4000
- **Auth:** http://localhost:9099
- **Firestore:** http://localhost:8080
- **Functions:** http://localhost:5001
- **Storage:** http://localhost:9199

### Panel admin (Next.js)

```bash
cd apps/web-admin
npm run dev
# → http://localhost:3000
```

### App móvil (Expo)

```bash
cd apps/mobile
npm start
# Escanea el QR con Expo Go o presiona 'i' para iOS / 'a' para Android
```

Para correr en simulador iOS:
```bash
npm run ios
```

Para correr en emulador Android:
```bash
npm run android
```

### Cloud Functions (modo desarrollo)

Las funciones se compilan automáticamente al iniciar los emuladores con `--watch`:

```bash
firebase emulators:start --only functions
# En otra terminal:
cd apps/functions && npm run build:watch
```

---

## Datos de prueba (Seed)

El script de seed puebla Firestore con todos los datos de catálogo necesarios para operar:

- 6 tipos de servicio (SCW EXPRESS, BASIC, STANDARD, PREMIUM, FULL DETAIL, BLACK)
- 5 categorías de tamaño de vehículo (Compacto → Camioneta Grande)
- 30 entradas de precio (6 servicios × 5 tamaños)
- 30 entradas de duración
- 6 ventanas horarias (07:00–19:00, cada 2 horas, lunes a domingo)
- 8 marcas de vehículos y 27 modelos populares en México
- Configuración general de la app (lead time, buffer, cobertura)

### Ejecutar seed contra el emulador

```bash
# Asegúrate de que los emuladores estén corriendo
firebase emulators:start --only firestore

# En otra terminal:
cd /ruta/del/proyecto
npx ts-node --esm scripts/seed.ts
```

### Ejecutar seed contra producción

```bash
# Asegúrate de tener las credenciales correctas en .env
FIREBASE_PROJECT_ID=tu-project-id npx ts-node --esm scripts/seed.ts
```

> ⚠️ **Precaución:** El seed usa `set` con merge, por lo que es idempotente. Puedes correrlo múltiples veces sin duplicar datos.

---

## Tests

```bash
# Todos los tests (desde la raíz del monorepo)
npm test

# Solo tests de lógica de dominio (packages/shared)
cd packages/shared && npm test

# Con cobertura
cd packages/shared && npm test -- --coverage
```

Los 35 tests cubren:
- **scheduling.test.ts** (20 tests): ventanas disponibles, slots libres, lead time, buffer
- **cancellation.test.ts** (10 tests): regla de 24h, reservaciones del mismo día, estados inválidos
- **pricing.test.ts** (5 tests): lookup de precios y duraciones, cobertura de matriz

---

## Despliegue a producción

### 1. Compilar todo

```bash
npm run build
```

### 2. Desplegar reglas de Firestore y Storage

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage:rules
```

### 3. Desplegar Cloud Functions

```bash
firebase deploy --only functions
```

> La primera vez puede tardar 5–10 minutos mientras se construyen los contenedores.

### 4. Desplegar panel admin (Next.js)

Opción A — **Firebase Hosting:**
```bash
cd apps/web-admin && npm run build
firebase deploy --only hosting
```

Opción B — **Vercel (recomendado):**
```bash
# Instala Vercel CLI
npm i -g vercel

cd apps/web-admin
vercel --prod
```

Configura las variables de entorno en el dashboard de Vercel.

### 5. Publicar app móvil

```bash
cd apps/mobile

# Build de producción con EAS Build (recomendado)
npx eas build --platform all --profile production

# Enviar a App Store Connect / Google Play Console
npx eas submit --platform all
```

Configura tu cuenta de EAS en `apps/mobile/eas.json`.

### 6. Configurar Stripe Webhook en producción

En el [Dashboard de Stripe](https://dashboard.stripe.com/webhooks), crea un webhook apuntando a:

```
https://TU-REGION-TU-PROJECT.cloudfunctions.net/stripeWebhook
```

Eventos requeridos:
- `payment_intent.succeeded`
- `payment_intent.payment_failed`

Copia el **Signing secret** y actualiza el secreto:
```bash
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
```

---

## Estructura del proyecto

```
.
├── .github/
│   └── workflows/
│       └── ci.yml              # CI: typecheck + tests en cada PR
├── apps/
│   ├── functions/
│   │   └── src/
│   │       ├── _shared/        # Admin SDK, Stripe, helpers de scheduling
│   │       ├── auth/           # Triggers de Auth (onCreate, setUserRole)
│   │       ├── catalogs/       # CRUD de catálogos (precios, servicios, ventanas)
│   │       ├── reservations/   # Disponibilidad, crear, cancelar, actualizar estado
│   │       ├── admin/          # Asignación de lavadores
│   │       ├── payments/       # Stripe PaymentIntent, pagos en efectivo, webhook
│   │       └── routing/        # Optimización de rutas con Google Maps
│   ├── mobile/
│   │   └── src/
│   │       ├── navigation/     # Navegadores por rol (cliente / lavador / auth)
│   │       ├── screens/
│   │       │   ├── customer/   # Login, Registro, Inicio, Reservar, Historial, Perfil
│   │       │   └── washer/     # Agenda, Detalle de trabajo, Ruta
│   │       ├── services/       # Firebase init + wrappers de httpsCallable
│   │       └── store/          # Estado global con Zustand (auth)
│   └── web-admin/
│       └── src/
│           ├── app/            # Rutas Next.js (dashboard, reservaciones, lavadores, ...)
│           ├── components/ui/  # Sidebar, AdminLayout
│           └── lib/            # Firebase init, authStore
├── packages/
│   └── shared/
│       └── src/
│           ├── types/          # Interfaces TypeScript del dominio
│           ├── schemas/        # Schemas de validación Zod
│           └── domain/         # Lógica pura: scheduling, cancellation, pricing
├── scripts/
│   └── seed.ts                 # Datos iniciales de catálogo
├── firebase.json               # Configuración de Firebase (functions, hosting, emulators)
├── firestore.rules             # Reglas de seguridad RBAC completas
├── firestore.indexes.json      # Índices compuestos
├── storage.rules               # Reglas de Storage (fotos de trabajo, perfiles)
└── turbo.json                  # Pipeline de Turborepo
```

---

## Roles y permisos

| Rol | Acceso |
|---|---|
| `customer` | Sus propias reservaciones, vehículos, pagos |
| `washer` | Sus trabajos asignados, actualización de estado, fotos |
| `dispatcher` | Todas las reservaciones, asignación de lavadores, rutas |
| `super_admin` | Todo lo anterior + catálogos, roles de usuario, reportes, auditoría |

Los roles se asignan como **Custom Claims de Firebase Auth** y se verifican tanto en las reglas de Firestore como en cada Cloud Function.

Para asignar un rol (solo `super_admin`):
```javascript
// Desde el panel admin → página de clientes
// O directamente via callable:
const setUserRole = httpsCallable(functions, 'setUserRole');
await setUserRole({ targetUserId: 'uid-del-usuario', newRole: 'washer' });
```

---

## Servicios disponibles

| Código | Nombre | Descripción |
|---|---|---|
| `SCW_EXPRESS` | Express | Lavado exterior rápido |
| `SCW_BASIC` | Básico | Exterior + aspirado básico |
| `SCW_STANDARD` | Estándar | Exterior + interior completo |
| `SCW_PREMIUM` | Premium | Todo + encerado y pulido |
| `SCW_FULL_DETAIL` | Full Detail | Detallado profesional completo |
| `SCW_BLACK` | Black | Servicio VIP con productos premium |

Los precios y duraciones se configuran en el panel admin (Catálogos → Matriz de Precios / Duraciones) y son específicos por categoría de tamaño de vehículo.

**Categorías de tamaño:**
- `COMPACT` — Compacto (Aveo, Versa, Spark)
- `SEDAN` — Sedán mediano (Jetta, Corolla, Civic)
- `SUV_SMALL` — SUV Chica (Ecosport, HR-V, Tracker)
- `SUV_LARGE` — SUV / Pickup Mediana (RAV4, CR-V, Frontier)
- `VAN_TRUCK` — Camioneta Grande / Van (Tahoe, Expedition, Transit)

---

## Cumplimiento LFPDPPP

La app cumple con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares:

- Checkbox de consentimiento explícito en el registro (no pre-seleccionado)
- Enlace al Aviso de Privacidad en registro y perfil
- Enlace a Términos y Condiciones en registro
- Los datos personales solo se usan para la prestación del servicio

---

## CI/CD

Cada Pull Request ejecuta automáticamente:

1. **Typecheck** — `packages/shared`, `apps/functions`, `apps/web-admin`
2. **Tests** — 35 tests unitarios de lógica de dominio con Jest
3. **Cobertura** — Artefacto de cobertura disponible en GitHub Actions

El pipeline está definido en `.github/workflows/ci.yml`.

---

## Soporte y contribuciones

Para reportar bugs o sugerir mejoras, abre un issue en el repositorio.

Para contribuir:
1. Crea un branch desde `main`: `git checkout -b feat/nombre-de-feature`
2. Implementa tus cambios con tests
3. Abre un Pull Request con descripción clara

---

*SCW Platform — MVP v1.0*
