import { Platform } from 'react-native';
import type { Lang } from '@/i18n/translations';
import type {
  AmenitySlug,
  CitySlug,
  FurnishingOption,
  ListingStatus,
  LocationInfo,
  PropertyType,
  RentPeriod,
} from '@/types/api';

const LAKH = 100_000;

function getDefaultApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) {
    // On Android emulator, localhost maps to the emulator itself; use 10.0.2.2 automatically if localhost was left in .env
    if (Platform.OS === 'android' && fromEnv.includes('localhost')) {
      return fromEnv.replace('localhost', '10.0.2.2').replace(/\/$/, '');
    }
    return fromEnv.replace(/\/$/, '');
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';
}

export const API_BASE_URL = getDefaultApiUrl();

export function resolvePhotoUrl(url: string | null | undefined): string {
  if (!url) {
    return 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';
  }
  if (url.startsWith('/uploads/')) {
    return `${API_BASE_URL}${url}`;
  }
  return url;
}

export function mmkToLakhs(priceMmk: number): number {
  return Number((priceMmk / LAKH).toFixed(2));
}

export function lakhsToMmk(lakhs: number): number {
  return Math.round(lakhs * LAKH);
}

export function formatLakhs(
  priceMmk: number,
  rentPeriod?: RentPeriod | null,
  lang: Lang = 'en',
): string {
  const lakhs = priceMmk / LAKH;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: Number.isInteger(lakhs) ? 0 : 1,
  }).format(lakhs);

  if (lang === 'my') {
    const suffix = rentPeriod === 'month' ? ' / လ' : rentPeriod === 'year' ? ' / နှစ်' : '';
    return `${formatted} သိန်း${suffix}`;
  }
  const suffix = rentPeriod === 'month' ? ' / mo' : rentPeriod === 'year' ? ' / yr' : '';
  return `${formatted} Lakhs${suffix}`;
}

export function formatMmk(priceMmk: number, lang: Lang = 'en'): string {
  const formatted = new Intl.NumberFormat('en-US').format(priceMmk);
  return lang === 'my' ? `${formatted} ကျပ်` : `${formatted} MMK`;
}

export function formatSqft(areaSqft: number, lang: Lang = 'en'): string {
  const formatted = new Intl.NumberFormat('en-US').format(areaSqft);
  return lang === 'my' ? `${formatted} စတုရန်းပေ` : `${formatted} sqft`;
}

export function formatRelativeDate(isoDate: string, lang: Lang = 'en'): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffHours = Math.floor(diffMs / 3_600_000);
  if (diffHours < 1) return lang === 'my' ? 'ယခုလေးတင်' : 'Just now';
  if (diffHours < 24) return lang === 'my' ? `${diffHours} နာရီ` : `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return lang === 'my' ? `${diffDays} ရက်` : `${diffDays}d ago`;
  return new Date(isoDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const CITY_LABELS: Record<CitySlug, string> = {
  yangon: 'Yangon',
  mandalay: 'Mandalay',
  bago: 'Bago',
};

export const CITY_LABELS_MY: Record<CitySlug, string> = {
  yangon: 'ရန်ကုန်',
  mandalay: 'မန္တလေး',
  bago: 'ပဲခူး',
};

export const TOWNSHIP_LABELS_MY: Record<string, string> = {
  Bahan: 'ဗဟန်း',
  Yankin: 'ရန်ကင်း',
  Kamayut: 'ကမာရွတ်',
  Sanchaung: 'စမ်းချောင်း',
  Hlaing: 'လှိုင်',
  Mayangone: 'မရမ်းကုန်း',
  Dagon: 'ဒဂုံ',
  Lanmadaw: 'လမ်းမတော်',
  Pazundaung: 'ပုဇွန်တောင်',
  Thingangyun: 'သင်္ဃန်းကျွန်း',
  'South Okkalapa': 'တောင်ဥက္ကလာပ',
  'Thanlyin (Star City)': 'သန်လျင် (Star City)',
  'Hlaingthaya (Pun Hlaing)': 'လှိုင်သာယာ (ပန်းလှိုင်)',
  Chanayethazan: 'ချမ်းအေးသာစံ',
  Chanmyathazi: 'ချမ်းမြသာစည်',
  'Maha Aungmyay': 'မဟာအောင်မြေ',
  Aungmyaythazan: 'အောင်မြေသာစံ',
  Pyigyidagun: 'ပြည်ကြီးတံခွန်',
  Amarapura: 'အမရပူရ',
  Patheingyi: 'ပုသိမ်ကြီး',
  'Bago Township': 'ပဲခူးမြို့နယ်',
  Pyay: 'ပြည်',
  Taungoo: 'တောင်ငူ',
  Nyaunglebin: 'ညောင်လေးပင်',
  Waw: 'ဝေါ',
  Thanatpin: 'သနပ်ပင်',
  'Daik-U': 'ဒိုက်ဦး',
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  condo: 'Condo',
  apartment: 'Apartment',
  house: 'House / Villa',
  land: 'Land Plot',
  commercial: 'Commercial',
};

export const PROPERTY_TYPE_LABELS_MY: Record<PropertyType, string> = {
  condo: 'ကွန်ဒို',
  apartment: 'တိုက်ခန်း',
  house: 'လုံးချင်းအိမ်',
  land: 'မြေကွက်',
  commercial: 'စီးပွားရေး/ဆိုင်ခန်း',
};

export const FURNISHING_LABELS: Record<FurnishingOption, string> = {
  unfurnished: 'Unfurnished',
  partially_furnished: 'Partially Furnished',
  fully_furnished: 'Fully Furnished',
};

export const FURNISHING_LABELS_MY: Record<FurnishingOption, string> = {
  unfurnished: 'ပရိဘောဂမပါ',
  partially_furnished: 'တစ်စိတ်တစ်ပိုင်းပါ',
  fully_furnished: 'ပရိဘောဂအပြည့်အစုံ',
};

export const STATUS_LABELS: Record<ListingStatus, string> = {
  active: 'Active',
  sold: 'Sold',
  rented: 'Rented',
  archived: 'Archived',
};

export const STATUS_LABELS_MY: Record<ListingStatus, string> = {
  active: 'ဖော်ပြနေဆဲ',
  sold: 'ရောင်းပြီး',
  rented: 'ငှားပြီး',
  archived: 'သိမ်းဆည်းထား',
};

export const AMENITY_LABELS: Record<AmenitySlug, string> = {
  lift: 'Lift / Elevator',
  backup_generator: 'Backup Generator',
  security_24_7: '24/7 Security',
  car_parking: 'Car Parking',
  air_conditioning: 'Air Conditioning',
  swimming_pool: 'Swimming Pool',
  gym: 'Fitness Gym',
  solar_inverter: 'Solar / Inverter',
  water_heater: 'Water Heater',
  garden: 'Private Garden',
  balcony: 'Balcony',
  fiber_internet: 'Fiber Internet',
};

export const AMENITY_LABELS_MY: Record<AmenitySlug, string> = {
  lift: 'ဓာတ်လှေကား',
  backup_generator: 'မီးစက်အရန်',
  security_24_7: '၂၄ နာရီ လုံခြုံရေး',
  car_parking: 'ကားပါကင်',
  air_conditioning: 'အဲကွန်း',
  swimming_pool: 'ရေကူးကန်',
  gym: 'အားကစားခန်းမ (Gym)',
  solar_inverter: 'ဆိုလာ / အင်ဗာတာ',
  water_heater: 'ရေပူစက်',
  garden: 'ကိုယ်ပိုင်ခြံဝင်း',
  balcony: 'ဝရန်တာ',
  fiber_internet: 'ဖိုက်ဘာအင်တာနက်',
};

export function getCityLabel(city: CitySlug, lang: Lang): string {
  return lang === 'my' ? CITY_LABELS_MY[city] : CITY_LABELS[city];
}

export function getLocationName(loc: LocationInfo, lang: Lang): string {
  return lang === 'my' ? (loc.nameMy ?? CITY_LABELS_MY[loc.slug] ?? loc.name) : loc.name;
}

export function getLocationTagline(loc: LocationInfo, lang: Lang): string {
  return lang === 'my' ? (loc.taglineMy ?? loc.tagline) : loc.tagline;
}

export function getTownshipLabel(township: string, lang: Lang): string {
  return lang === 'my' ? (TOWNSHIP_LABELS_MY[township] ?? township) : township;
}

export function getPropertyTypeLabel(type: PropertyType, lang: Lang): string {
  return lang === 'my' ? PROPERTY_TYPE_LABELS_MY[type] : PROPERTY_TYPE_LABELS[type];
}

export function getFurnishingLabel(opt: FurnishingOption, lang: Lang): string {
  return lang === 'my' ? FURNISHING_LABELS_MY[opt] : FURNISHING_LABELS[opt];
}

export function getStatusLabel(status: ListingStatus, lang: Lang): string {
  return lang === 'my' ? STATUS_LABELS_MY[status] : STATUS_LABELS[status];
}

export function getAmenityLabel(slug: AmenitySlug, lang: Lang): string {
  return lang === 'my' ? (AMENITY_LABELS_MY[slug] ?? slug) : (AMENITY_LABELS[slug] ?? slug);
}

export function getListingTitle(
  item: { title: string; titleMy?: string | null },
  lang: Lang,
): string {
  return lang === 'my' && item.titleMy ? item.titleMy : item.title;
}

export function getListingDescription(
  item: { description: string; descriptionMy?: string | null },
  lang: Lang,
): string {
  return lang === 'my' && item.descriptionMy ? item.descriptionMy : item.description;
}

export const ALL_CITIES: CitySlug[] = ['yangon', 'mandalay', 'bago'];

export const ALL_PROPERTY_TYPES: PropertyType[] = [
  'condo',
  'apartment',
  'house',
  'land',
  'commercial',
];

export const ALL_AMENITIES: AmenitySlug[] = [
  'lift',
  'backup_generator',
  'security_24_7',
  'car_parking',
  'air_conditioning',
  'swimming_pool',
  'gym',
  'solar_inverter',
  'water_heater',
  'garden',
  'balcony',
  'fiber_internet',
];
