# ShweHome Mobile (`shwehome-mobile`)

React Native + Expo mobile client for **ShweHome** — Myanmar's Multi-City Property Portal across **Yangon**, **Mandalay**, and **Bago** (Buy / Sell / Rent).

## Tech Stack
- **Expo SDK 58** (`expo ~58.1.1`) + **Expo Router** (`src/app/`)
- **React 19.3** + **React Native 0.88** + **TypeScript (strict)**
- **TanStack Query v5** (`@tanstack/react-query`)
- **Phosphor Icons** (`phosphor-react-native` + `react-native-svg`)
- **Persistence & Media:** `expo-secure-store` (with Web `localStorage` fallback), `expo-image`, `expo-image-picker`
- **Features:** Light/Dark/System theme (`mist` + `emerald` palette), English (`en`) / Burmese (`my`, မြန်မာ) bilingual support, cascading City → Township filtering, Lakhs MMK pricing, swipeable photo carousel & lightbox, one-tap `tel:` calls, inquiries, saved homes, and full property publishing/editing.

## Setup

1. Copy `.env.example` to `.env` and set your API URL:
   ```bash
   cp .env.example .env
   ```
   Default:
   ```env
   EXPO_PUBLIC_API_URL=http://localhost:4000
   ```
   *(On Android emulator, `localhost` is automatically mapped to `10.0.2.2` at runtime; on a physical phone via Expo Go, set your machine's LAN IP such as `http://192.168.x.x:4000`.)*

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the ShweHome API (`api/` repo) on port `4000`, then launch the mobile app:
   ```bash
   npm run web      # Expo Web preview
   npm run android  # Android emulator
   npm run ios      # iOS simulator
   npm start        # Expo Go QR / Metro dev server
   ```

## Scripts
- `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`)
- `npm run export:web` — Export static web bundle (`dist/`)
- `npm run start` / `web` / `android` / `ios` — Start Expo Metro server

## Demo Credentials
- **Email:** `demo@shwehome.mm`
- **Password:** `Password123!`
