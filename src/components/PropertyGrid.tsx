import { AlertCircle, Loader2, MessageCircle, RefreshCw, RotateCcw } from 'lucide-react';
import { FilterState, PropertyListing } from '../types/realEstate';
import { BROKER_PHONE_RAW, buildWhatsAppUrl } from '../lib/security';
import { PropertyCard } from './PropertyCard';

interface PropertyGridProps {
  properties: PropertyListing[];
  totalApprovedCount: number;
  isLoading: boolean;
  loadError: string;
  onRetryFetch: () => void;
  filters: FilterState;
  onChangeListingType: (type: 'all' | 'sale' | 'rent') => void;
  onResetFilters: () => void;
  onSelectProperty: (property: PropertyListing) => void;
}

export function PropertyGrid({
  properties,
  totalApprovedCount,
  isLoading,
  loadError,
  onRetryFetch,
  filters,
  onChangeListingType,
  onResetFilters,
  onSelectProperty,
}: PropertyGridProps) {
  const customRequirementHref = buildWhatsAppUrl(
    BROKER_PHONE_RAW,
    `Hi Aaditya, I am looking for a ${
      filters.category !== 'all' ? filters.category : 'property'
    } ${filters.listingType === 'rent' ? 'on rent' : 'to buy'} in ${
      filters.location || 'Delhi NCR'
    }. Could you share verified options?`
  );

  return (
    <section id="listings" className="py-16 sm:py-20 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header + Quick Listing Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#D97706] tracking-wide mb-2">
              Curated Portfolio · Approved Inventory
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
              Featured Properties to Buy &amp; Rent
            </h2>
            <p className="mt-2 text-sm text-slate-600 tabular-nums">
              {isLoading ? (
                <span>Loading verified listings from Supabase...</span>
              ) : (
                <>
                  Showing <span className="font-semibold text-[#0F172A]">{properties.length}</span> of{' '}
                  <span className="font-semibold text-[#0F172A]">{totalApprovedCount}</span> verified
                  listings
                  {filters.location ? ` matching "${filters.location}"` : ''}
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl w-fit">
            {(
              [
                { id: 'all', label: 'All Listings' },
                { id: 'sale', label: 'For Sale' },
                { id: 'rent', label: 'For Rent' },
              ] as const
            ).map((tab) => {
              const active = filters.listingType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeListingType(tab.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Supabase Fetch Error State */}
        {loadError && !isLoading && (
          <div
            role="alert"
            className="mb-8 rounded-2xl bg-red-50 border border-red-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-sm font-bold text-red-900">
                  Failed to fetch properties from Supabase
                </h3>
                <p className="text-xs sm:text-sm text-red-700 mt-1 break-words">{loadError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetryFetch}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Fetch</span>
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Loader2 className="w-7 h-7 text-[#D97706] animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#0F172A]">
              Fetching verified properties from Supabase...
            </p>
          </div>
        ) : properties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
            {properties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                onSelectProperty={onSelectProperty}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 sm:p-14 text-center max-w-2xl mx-auto">
            <h3 className="font-display text-xl font-bold text-[#0F172A]">
              {totalApprovedCount === 0
                ? 'No approved properties published yet'
                : 'No matching verified properties right now'}
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {totalApprovedCount === 0
                ? 'Listings submitted via Post Property or approved in the Admin Panel will appear here directly from Supabase.'
                : 'Try clearing your filters to view all active homes, plots, and commercial listings—or message Aaditya directly for off-market inventory in your preferred sector.'}
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              {totalApprovedCount > 0 && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset All Filters</span>
                </button>
              )}
              <a
                href={customRequirementHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#059669] text-[#059669] hover:bg-[#059669] hover:text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Ask Aaditya on WhatsApp</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
