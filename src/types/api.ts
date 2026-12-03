export type CitySlug = 'yangon' | 'mandalay' | 'bago';
export type ListingType = 'sale' | 'rent';
export type PropertyType = 'condo' | 'apartment' | 'house' | 'land' | 'commercial';
export type ListingStatus = 'active' | 'sold' | 'rented' | 'archived';
export type FurnishingOption = 'unfurnished' | 'partially_furnished' | 'fully_furnished';
export type RentPeriod = 'month' | 'year';
export type ListingSort = 'newest' | 'price_asc' | 'price_desc' | 'area_desc';

export type AmenitySlug =
  | 'lift'
  | 'backup_generator'
  | 'security_24_7'
  | 'car_parking'
  | 'air_conditioning'
  | 'swimming_pool'
  | 'gym'
  | 'solar_inverter'
  | 'water_heater'
  | 'garden'
  | 'balcony'
  | 'fiber_internet';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  bio: string | null;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface TownshipInfo {
  value: string;
  labelEn: string;
  labelMy: string;
}

export interface LocationInfo {
  slug: CitySlug;
  name: string;
  nameMy?: string;
  tagline: string;
  taglineMy?: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  townships: string[];
  townshipsDetailed?: TownshipInfo[];
  activeCount: number;
  saleCount: number;
  rentCount: number;
}

export interface ListingPhoto {
  id: string;
  url: string;
  caption: string | null;
  sortOrder: number;
  isCover: boolean;
}

export interface ListingSummary {
  id: string;
  slug: string;
  title: string;
  titleMy?: string | null;
  listingType: ListingType;
  propertyType: PropertyType;
  status: ListingStatus;
  priceMmk: number;
  rentPeriod: RentPeriod | null;
  city: CitySlug;
  township: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  areaSqft: number;
  floorLevel: number | null;
  furnishing: FurnishingOption;
  featured: boolean;
  viewsCount: number;
  coverPhotoUrl: string | null;
  photoCount: number;
  isFavorited: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ListingDetail extends ListingSummary {
  description: string;
  descriptionMy?: string | null;
  latitude: number | null;
  longitude: number | null;
  amenities: AmenitySlug[];
  contactName: string;
  contactPhone: string;
  photos: ListingPhoto[];
  owner: {
    id: string;
    name: string;
    avatarUrl: string | null;
    bio: string | null;
    createdAt: string;
  };
  similarListings: ListingSummary[];
}

export interface PaginatedListingsResponse {
  data: ListingSummary[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ListingSearchParams {
  q?: string;
  listingType?: ListingType;
  city?: CitySlug;
  township?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  minBathrooms?: number;
  furnishing?: FurnishingOption;
  featured?: boolean;
  sort?: ListingSort;
  page?: number;
  limit?: number;
}

export interface ListingWritePayload {
  title: string;
  titleMy?: string | null;
  description: string;
  descriptionMy?: string | null;
  listingType: ListingType;
  propertyType: PropertyType;
  priceMmk: number;
  rentPeriod: RentPeriod | null;
  city: CitySlug;
  township: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  areaSqft: number;
  floorLevel?: number | null;
  furnishing: FurnishingOption;
  amenities: AmenitySlug[];
  contactName: string;
  contactPhone: string;
  photos: Array<{
    url: string;
    caption?: string | null;
    isCover?: boolean;
  }>;
  status?: ListingStatus;
}

export interface ReceivedInquiry {
  id: string;
  listingId: string;
  listingTitle: string;
  listingTitleMy?: string | null;
  listingSlug: string;
  listingCity: CitySlug;
  listingTownship: string;
  listingType: ListingType;
  senderName: string;
  senderPhone: string;
  senderEmail: string | null;
  message: string;
  createdAt: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}
