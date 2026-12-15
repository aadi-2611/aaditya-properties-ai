import { PropertyCategory, PropertyListing, SiteVisitLead } from '../types/realEstate';

export const HERO_BACKDROP_IMAGE = '/src/assets/images/hero_luxury_villa_1797335938126.jpg';

export const LOCAL_CATEGORY_IMAGES: Record<PropertyCategory, string> = {
  'Builder Floor': '/src/assets/images/prop_builder_floor_1797335938556.jpg',
  'Flat/Apartment': '/src/assets/images/prop_penthouse_flat_1797335940108.jpg',
  'Independent House': '/src/assets/images/prop_independent_house_1797335940264.jpg',
  'Commercial Shop': '/src/assets/images/prop_commercial_shop_1797335942181.jpg',
  'Plot/Land': '/src/assets/images/prop_residential_plot_1797335941178.jpg',
};

/**
 * Validated Unsplash real estate image URLs requested for optional presets & external gallery support.
 * Paired with local generated high-resolution fallbacks for zero-broken-image reliability.
 */
export const VERIFIED_UNSPLASH_PRESETS: Array<{ label: string; url: string; fallback: string }> = [
  {
    label: 'Luxury Villa Exterior',
    url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800',
    fallback: LOCAL_CATEGORY_IMAGES['Independent House'],
  },
  {
    label: 'Contemporary Builder Floor',
    url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800',
    fallback: LOCAL_CATEGORY_IMAGES['Builder Floor'],
  },
  {
    label: 'Modern Residence Facade',
    url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800',
    fallback: HERO_BACKDROP_IMAGE,
  },
  {
    label: 'Sunlit Luxury Apartment',
    url: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800',
    fallback: LOCAL_CATEGORY_IMAGES['Flat/Apartment'],
  },
  {
    label: 'Commercial Showroom Plaza',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800',
    fallback: LOCAL_CATEGORY_IMAGES['Commercial Shop'],
  },
  {
    label: 'Prime Residential Land',
    url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
    fallback: LOCAL_CATEGORY_IMAGES['Plot/Land'],
  },
];

export const FEATURED_LOCATIONS = [
  'Rohini',
  'Pitampura',
  'Dwarka',
  'South Delhi',
  'Gurgaon',
] as const;

export const PROPERTY_CATEGORIES: PropertyCategory[] = [
  'Flat/Apartment',
  'Builder Floor',
  'Independent House',
  'Plot/Land',
  'Commercial Shop',
];

export const INITIAL_PROPERTIES: PropertyListing[] = [
  {
    id: 'prop-pitampura-bf-01',
    listingType: 'sale',
    title: '4 BHK Luxury Builder Floor with Stilt Parking',
    category: 'Builder Floor',
    locality: 'Pitampura',
    subLocality: 'Kohat Enclave, North-West Delhi',
    priceInr: 24_500_000, // ₹2.45 Cr
    area: 2250,
    areaUnit: 'sq. ft.',
    bhk: '4 BHK',
    facing: 'Park Facing · North-East',
    furnishing: 'Semi-Furnished',
    possession: 'Ready to Move',
    description:
      'Newly constructed freehold 4 BHK builder floor on a 250 sq. yd. plot near Kohat Enclave Metro. Features Italian marble flooring, Otis private lift, modular kitchen with built-in appliances, and dedicated stilt parking for two SUVs.',
    amenities: [
      'Private Otis Elevator',
      '2 Covered Stilt Car Parks',
      'Italian Statuario Flooring',
      'Modular Chimney & Hob',
      '24x7 CCTV & Video Door Phone',
      'Freehold Registry Ready',
    ],
    imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800',
    fallbackImageUrl: LOCAL_CATEGORY_IMAGES['Builder Floor'],
    verifiedByAaditya: true,
    status: 'approved',
    ownerName: 'Rajesh Malhotra',
    ownerPhone: '9811245678',
    createdAt: '2026-12-01T09:30:00Z',
  },
  {
    id: 'prop-rohini-house-02',
    listingType: 'sale',
    title: 'Independent Duplex Kothi with Private Lawn',
    category: 'Independent House',
    locality: 'Rohini',
    subLocality: 'Sector 13, Rohini',
    priceInr: 13_500_000, // ₹1.35 Cr
    area: 160,
    areaUnit: 'sq. yds.',
    bhk: '4 BHK Duplex',
    facing: 'East Facing',
    furnishing: 'Semi-Furnished',
    possession: 'Ready to Move',
    description:
      'Well-maintained 160 sq. yd. independent duplex residence situated on a wide 40-ft sector road in Rohini Sector 13. Clear DDA freehold title, full roof rights, sunlit terrace sit-out, and close proximity to reputed schools and metro connectivity.',
    amenities: [
      'DDA Freehold Title',
      'Complete Roof & Terrace Rights',
      'Wide 40-ft Sector Road',
      'Solar Water Heater & Inverter Backup',
      'Landscaped Front Courtyard',
      'Gated Block Security',
    ],
    imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800',
    fallbackImageUrl: LOCAL_CATEGORY_IMAGES['Independent House'],
    verifiedByAaditya: true,
    status: 'approved',
    ownerName: 'Sandeep Gupta',
    ownerPhone: '9810345612',
    createdAt: '2026-12-03T11:15:00Z',
  },
  {
    id: 'prop-south-delhi-apt-03',
    listingType: 'sale',
    title: '3 BHK Sunlit Sky Residence in Greater Kailash II',
    category: 'Flat/Apartment',
    locality: 'South Delhi',
    subLocality: 'Greater Kailash Part II',
    priceInr: 38_500_000, // ₹3.85 Cr
    area: 2600,
    areaUnit: 'sq. ft.',
    bhk: '3 BHK + Study',
    facing: 'South-East · Corner',
    furnishing: 'Fully Furnished',
    possession: 'Ready to Move',
    description:
      'Bespoke 3 BHK + Study luxury apartment overlooking M-Block greens in Greater Kailash II. Curated walnut wood paneling, floor-to-ceiling double-glazed soundproof glass, VRV air conditioning, and servant quarter with separate entry.',
    amenities: [
      'Daikin VRV Air Conditioning',
      'Dedicated Servant Quarter',
      'Double-Glazed Acoustic Windows',
      '100% Power Backup',
      'Concierge & Biometric Access',
      'Walking Distance to M-Block Market',
    ],
    imageUrl: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800',
    fallbackImageUrl: LOCAL_CATEGORY_IMAGES['Flat/Apartment'],
    verifiedByAaditya: true,
    status: 'approved',
    ownerName: 'Meenakshi Khanna',
    ownerPhone: '9871122334',
    createdAt: '2026-12-05T14:20:00Z',
  },
  {
    id: 'prop-gurgaon-plot-04',
    listingType: 'sale',
    title: 'RERA-Approved Corner Residential Plot in Gated Township',
    category: 'Plot/Land',
    locality: 'Gurgaon',
    subLocality: 'Sector 67A, Sohna Road Corridor',
    priceInr: 8_500_000, // ₹85 Lakhs
    area: 200,
    areaUnit: 'sq. yds.',
    bhk: 'Corner Plot',
    facing: 'North-East · Two-Side Open',
    furnishing: 'Ready for Construction',
    possession: 'Immediate Registry',
    description:
      'Prime 200 sq. yd. two-side open residential plot inside a fully developed gated township off Golf Course Extension / Sohna Road. Immediate registry, underground electricity, 24-meter approach road, and clubhouse access included.',
    amenities: [
      'HRERA Approved Township',
      'Two-Side Open Corner Parcel',
      'Underground Utilities & Water Line',
      '24-Hour Gated Perimeter Security',
      'Clubhouse & Central Green Park',
      'Loan Approved by SBI & HDFC',
    ],
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
    fallbackImageUrl: LOCAL_CATEGORY_IMAGES['Plot/Land'],
    verifiedByAaditya: true,
    status: 'approved',
    ownerName: 'Vikramjit Yadav',
    ownerPhone: '9818099887',
    createdAt: '2026-12-07T08:45:00Z',
  },
  {
    id: 'prop-dwarka-rent-05',
    listingType: 'rent',
    title: '3 BHK Park-Facing Society Apartment near Metro',
    category: 'Flat/Apartment',
    locality: 'Dwarka',
    subLocality: 'Sector 10, Dwarka',
    priceInr: 42_000, // ₹42,000/mo
    area: 1750,
    areaUnit: 'sq. ft.',
    bhk: '3 BHK',
    facing: 'Central Park Facing',
    furnishing: 'Semi-Furnished',
    possession: 'Available Immediately',
    description:
      'Spacious 3 BHK apartment in a prestigious CGHS society just 400 meters from Dwarka Sector 10 Metro Station. Includes full-height wardrobes in all bedrooms, modular kitchen with IGL piped gas, split ACs, and reserved covered parking.',
    amenities: [
      '400m to Sector 10 Metro',
      'IGL Piped Gas Connection',
      'Full Power Backup',
      'Gated CGHS Society Park',
      'Reserved Covered Car Park',
      'Family & Corporate Lease Friendly',
    ],
    imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800',
    fallbackImageUrl: HERO_BACKDROP_IMAGE,
    verifiedByAaditya: true,
    status: 'approved',
    ownerName: 'Anil Sharma',
    ownerPhone: '9811776655',
    createdAt: '2026-12-09T10:10:00Z',
  },
  {
    id: 'prop-gurgaon-comm-06',
    listingType: 'rent',
    title: 'Ground-Floor Glass Front Commercial Showroom',
    category: 'Commercial Shop',
    locality: 'Gurgaon',
    subLocality: 'Sector 49, Golf Course Extension Road',
    priceInr: 115_000, // ₹1.15 Lakh/mo
    area: 1420,
    areaUnit: 'sq. ft.',
    bhk: 'Double-Height Retail',
    facing: 'Main Boulevard Facing',
    furnishing: 'Warm Shell · Glass Facade',
    possession: 'Ready for Fit-Out',
    description:
      'High-visibility ground-floor corner commercial retail unit in a bustling Grade-A high-street plaza with heavy daily footfall. Ideal for flagship retail showroom, diagnostic clinic, cafe, or boutique banking branch.',
    amenities: [
      '18-ft Double-Height Glazed Frontage',
      'High-Footfall Corner Plaza',
      'Central HVAC & 100% DG Backup',
      'Ample Multi-Level Visitor Parking',
      'Fire NOC & Commercial Compliance',
      'Direct Boulevard Visibility',
    ],
    imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800',
    fallbackImageUrl: LOCAL_CATEGORY_IMAGES['Commercial Shop'],
    verifiedByAaditya: true,
    status: 'approved',
    ownerName: 'Nitin Bansal',
    ownerPhone: '9810998811',
    createdAt: '2026-12-11T16:00:00Z',
  },
  // Pre-seeded pending owner listing (STRICTLY hidden from public listings until approved in Admin Panel)
  {
    id: 'prop-pending-rohini-07',
    listingType: 'sale',
    title: '3 BHK Newly Built Second Floor with Lift in Rohini Sec 9',
    category: 'Builder Floor',
    locality: 'Rohini',
    subLocality: 'Sector 9, Near Rohini West Metro',
    priceInr: 16_800_000, // ₹1.68 Cr
    area: 1550,
    areaUnit: 'sq. ft.',
    bhk: '3 BHK',
    facing: 'East Facing',
    furnishing: 'Semi-Furnished',
    possession: 'Ready to Move',
    description:
      'Owner-submitted 3 BHK builder floor with brand-new lift, covered parking, and modular kitchen. Awaiting physical verification and approval by Principal Broker Aaditya.',
    amenities: [
      'Lift with Backup',
      'Stilt Car Parking',
      'Modular Kitchen',
      'Near Metro Station',
    ],
    imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800',
    fallbackImageUrl: LOCAL_CATEGORY_IMAGES['Builder Floor'],
    verifiedByAaditya: false,
    status: 'pending',
    ownerName: 'Harish Verma',
    ownerPhone: '9811432190',
    createdAt: '2026-12-14T12:40:00Z',
  },
];

export const INITIAL_SITE_VISIT_LEADS: SiteVisitLead[] = [
  {
    id: 'lead-init-01',
    propertyId: 'prop-pitampura-bf-01',
    propertyTitle: '4 BHK Luxury Builder Floor with Stilt Parking',
    propertyLocality: 'Pitampura',
    listingType: 'sale',
    buyerName: 'Prashant Arora',
    buyerPhone: '9871234560',
    preferredDate: '2026-12-18',
    timeSlot: '11:00 AM – 01:00 PM',
    createdAt: '2026-12-14T10:15:00Z',
  },
];
