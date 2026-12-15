import { Search, MapPin, Building2, IndianRupee, RotateCcw } from 'lucide-react';
import { FilterState, ListingType, PropertyCategory } from '../types/realEstate';
import { FEATURED_LOCATIONS, HERO_BACKDROP_IMAGE, PROPERTY_CATEGORIES } from '../data/properties';

interface HeroSectionProps {
  filters: FilterState;
  onChangeFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  onScrollToListings: () => void;
  matchCount: number;
}

const SALE_BUDGET_OPTIONS = [
  { value: 'any', label: 'Any Sale Budget' },
  { value: 'sale-under-1cr', label: 'Under ₹1 Cr' },
  { value: 'sale-1cr-2.5cr', label: '₹1 Cr – ₹2.5 Cr' },
  { value: 'sale-above-2.5cr', label: '₹2.5 Cr & Above' },
];

const RENT_BUDGET_OPTIONS = [
  { value: 'any', label: 'Any Monthly Rent' },
  { value: 'rent-under-50k', label: 'Under ₹50,000/mo' },
  { value: 'rent-50k-1l', label: '₹50,000 – ₹1 Lakh/mo' },
  { value: 'rent-above-1l', label: '₹1 Lakh+/mo' },
];

const ALL_BUDGET_OPTIONS = [
  { value: 'any', label: 'Any Budget' },
  { value: 'sale-under-1cr', label: 'Buy: Under ₹1 Cr' },
  { value: 'sale-1cr-2.5cr', label: 'Buy: ₹1 Cr – ₹2.5 Cr' },
  { value: 'sale-above-2.5cr', label: 'Buy: ₹2.5 Cr+' },
  { value: 'rent-under-50k', label: 'Rent: Under ₹50k/mo' },
  { value: 'rent-above-1l', label: 'Rent: ₹1 Lakh+/mo' },
];

export function HeroSection({
  filters,
  onChangeFilters,
  onResetFilters,
  onScrollToListings,
  matchCount,
}: HeroSectionProps) {
  const budgetOptions =
    filters.listingType === 'sale'
      ? SALE_BUDGET_OPTIONS
      : filters.listingType === 'rent'
        ? RENT_BUDGET_OPTIONS
        : ALL_BUDGET_OPTIONS;

  const hasActiveFilter =
    filters.listingType !== 'all' ||
    filters.location.trim() !== '' ||
    filters.category !== 'all' ||
    filters.budget !== 'any';

  const handleTabChange = (tab: 'all' | ListingType) => {
    onChangeFilters({
      ...filters,
      listingType: tab,
      budget: 'any',
    });
  };

  return (
    <section id="top" className="relative overflow-hidden bg-[#0F172A]">
      {/* Architectural Twilight Backdrop */}
      <div className="absolute inset-0">
        <img
          src={HERO_BACKDROP_IMAGE}
          alt="Luxury contemporary Indian residence in Delhi NCR at twilight"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/88 via-[#0F172A]/78 to-[#0F172A]/92"
          aria-hidden="true"
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24">
        {/* Editorial Hero Copy */}
        <div className="max-w-3xl">
          <p className="text-sm font-medium text-[#F59E0B] tracking-wide mb-3">
            Principal Broker: Aaditya · Delhi NCR Verified Inventory
          </p>
          <h1
            className="font-display font-extrabold text-white tracking-tight leading-[1.12] [text-wrap:balance]"
            style={{ fontSize: 'clamp(2rem, 4.1vw, 3.35rem)' }}
          >
            Verified Homes, Plots &amp; Commercial Spaces to Buy or Rent — Curated by Aaditya
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-200/95 leading-relaxed max-w-2xl">
            Every property is physically inspected for clear title, accurate pricing, and direct
            owner negotiations across Rohini, Pitampura, Dwarka, South Delhi, and Gurgaon.
          </p>
        </div>

        {/* Interactive Search & Filter Bar */}
        <div className="mt-10 bg-white rounded-2xl border border-slate-200/90 shadow-2xl shadow-slate-950/30 p-4 sm:p-6">
          {/* Top Row: Segmented Listing Tabs + Quick Locality Shortcuts */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div
              role="tablist"
              aria-label="Listing Type Filter"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'sale', label: 'For Sale' },
                  { id: 'rent', label: 'For Rent' },
                ] as const
              ).map((tab) => {
                const active = filters.listingType === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(tab.id)}
                    className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0F172A] text-white shadow-sm'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="font-medium text-slate-700">Popular Areas:</span>
              {FEATURED_LOCATIONS.map((loc) => {
                const isSelected = filters.location.toLowerCase() === loc.toLowerCase();
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() =>
                      onChangeFilters({
                        ...filters,
                        location: isSelected ? '' : loc,
                      })
                    }
                    className={`transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'font-semibold text-[#D97706] underline underline-offset-4'
                        : 'hover:text-[#0F172A]'
                    }`}
                  >
                    {loc}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Inputs Row */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* Location Search */}
            <div className="md:col-span-4">
              <label
                htmlFor="hero-location-search"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Location / Locality
              </label>
              <div className="relative">
                <MapPin
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="hero-location-search"
                  type="text"
                  list="delhi-ncr-locations"
                  value={filters.location}
                  onChange={(e) => onChangeFilters({ ...filters, location: e.target.value })}
                  placeholder="Rohini, Pitampura, Dwarka, South Delhi, Gurgaon"
                  className="w-full h-11 pl-10 pr-3.5 text-sm text-[#0F172A] bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                />
                <datalist id="delhi-ncr-locations">
                  {FEATURED_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* Property Type */}
            <div className="md:col-span-3">
              <label
                htmlFor="hero-property-type"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Property Type
              </label>
              <div className="relative">
                <Building2
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  id="hero-property-type"
                  value={filters.category}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      category: e.target.value as 'all' | PropertyCategory,
                    })
                  }
                  className="w-full h-11 pl-10 pr-8 text-sm text-[#0F172A] bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10 cursor-pointer"
                >
                  <option value="all">All Property Types</option>
                  {PROPERTY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Budget Filter */}
            <div className="md:col-span-3">
              <label
                htmlFor="hero-budget-filter"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Budget (₹)
              </label>
              <div className="relative">
                <IndianRupee
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  id="hero-budget-filter"
                  value={filters.budget}
                  onChange={(e) => onChangeFilters({ ...filters, budget: e.target.value })}
                  className="w-full h-11 pl-10 pr-8 text-sm text-[#0F172A] bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10 cursor-pointer"
                >
                  {budgetOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Search Action */}
            <div className="md:col-span-2 flex items-center gap-2">
              <button
                type="button"
                onClick={onScrollToListings}
                className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-white bg-[#D97706] hover:bg-[#B45309] rounded-xl transition-colors cursor-pointer whitespace-nowrap shadow-sm"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>View ({matchCount})</span>
              </button>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  title="Reset all filters"
                  aria-label="Reset all filters"
                  className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quiet Quantitative Proof Strip directly adjacent to Hero Claim */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 border-t border-white/15 text-white">
          <div>
            <p className="font-display text-2xl font-bold tabular-nums">100%</p>
            <p className="text-xs text-slate-300 mt-0.5">Physically Verified Titles</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold tabular-nums">5 Core Zones</p>
            <p className="text-xs text-slate-300 mt-0.5">Rohini, Pitampura, Dwarka, S. Delhi, Gurgaon</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold tabular-nums">Zero Spam</p>
            <p className="text-xs text-slate-300 mt-0.5">Admin-Approved Owner Listings Only</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold tabular-nums">Direct Access</p>
            <p className="text-xs text-slate-300 mt-0.5">Speak Directly with Principal Broker Aaditya</p>
          </div>
        </div>
      </div>
    </section>
  );
}
