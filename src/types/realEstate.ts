export type ListingType = 'sale' | 'rent';

export type PropertyCategory =
  | 'Flat/Apartment'
  | 'Builder Floor'
  | 'Independent House'
  | 'Plot/Land'
  | 'Commercial Shop';

export type PropertyStatus = 'approved' | 'pending' | 'rejected';

export type AreaUnit = 'sq. ft.' | 'sq. yds.';

export interface PropertyListing {
  id: string;
  listingType: ListingType;
  title: string;
  category: PropertyCategory;
  locality: string;
  subLocality?: string;
  priceInr: number; // Full INR amount (total price for sale, monthly rent for rent)
  area: number;
  areaUnit: AreaUnit;
  bhk?: string; // e.g., "4 BHK", "3 BHK", "Corner Plot", "Ground Floor"
  facing?: string;
  furnishing?: string;
  possession?: string;
  description: string;
  amenities: string[];
  imageUrl: string;
  fallbackImageUrl: string;
  galleryUrls?: string[];
  verifiedByAaditya: boolean;
  status: PropertyStatus;
  ownerName?: string;
  ownerPhone?: string;
  createdAt: string;
}

export interface SiteVisitLead {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyLocality: string;
  listingType: ListingType;
  buyerName: string;
  buyerPhone: string;
  preferredDate: string;
  timeSlot: string;
  createdAt: string;
}

export interface FilterState {
  listingType: 'all' | ListingType;
  location: string;
  category: 'all' | PropertyCategory;
  budget: string;
}

export interface AdminSession {
  email: string;
  accessToken: string | null;
  mode: 'supabase' | 'demo';
  authenticatedAt: string;
}
