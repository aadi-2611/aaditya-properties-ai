import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AdminSession, FilterState, PropertyListing, SiteVisitLead } from './types/realEstate';
import {
  deletePropertyInSupabase,
  fetchAllPropertiesForAdminFromSupabase,
  fetchApprovedPropertiesFromSupabase,
  fetchLeadsForAdminFromSupabase,
  signOutAdmin,
  submitApprovedPropertyByAdminToSupabase,
  submitPendingPropertyToSupabase,
  submitSiteVisitLeadToSupabase,
  updatePropertyStatusInSupabase,
} from './lib/supabaseClient';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { PropertyGrid } from './components/PropertyGrid';
import { PropertyDetailModal } from './components/PropertyDetailModal';
import { PostPropertySection } from './components/PostPropertySection';
import { EmiCalculatorSection } from './components/EmiCalculatorSection';
import { AdminPanelModal } from './components/AdminPanelModal';
import { Footer } from './components/Footer';
import { IntroSplash } from './components/IntroSplash';

const DEFAULT_FILTERS: FilterState = {
  listingType: 'all',
  location: '',
  category: 'all',
  budget: 'any',
};

interface ToastNotification {
  id: number;
  type: 'error' | 'success';
  title: string;
  message: string;
}

function matchesBudget(property: PropertyListing, budgetKey: string): boolean {
  if (budgetKey === 'any') return true;

  switch (budgetKey) {
    case 'sale-under-1cr':
      return property.listingType === 'sale' && property.priceInr < 10_000_000;
    case 'sale-1cr-2.5cr':
      return (
        property.listingType === 'sale' &&
        property.priceInr >= 10_000_000 &&
        property.priceInr <= 25_000_000
      );
    case 'sale-above-2.5cr':
      return property.listingType === 'sale' && property.priceInr > 25_000_000;
    case 'rent-under-50k':
      return property.listingType === 'rent' && property.priceInr < 50_000;
    case 'rent-50k-1l':
      return (
        property.listingType === 'rent' &&
        property.priceInr >= 50_000 &&
        property.priceInr <= 100_000
      );
    case 'rent-above-1l':
      return property.listingType === 'rent' && property.priceInr > 100_000;
    default:
      return true;
  }
}

export default function App() {
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [siteVisitLeads, setSiteVisitLeads] = useState<SiteVisitLead[]>([]);
  const [isLoadingProperties, setIsLoadingProperties] = useState<boolean>(true);
  const [propertiesLoadError, setPropertiesLoadError] = useState<string>('');
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [selectedProperty, setSelectedProperty] = useState<PropertyListing | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [heroUnveiled, setHeroUnveiled] = useState(false);

  // Admin session held strictly in React memory (never persisted in localStorage)
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);

  const showToast = useCallback((type: 'error' | 'success', title: string, message: string) => {
    const id = Date.now();
    setToast({ id, type, title, message });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 7000);
  }, []);

  const loadApprovedFromSupabase = useCallback(async () => {
    setIsLoadingProperties(true);
    setPropertiesLoadError('');
    try {
      const remoteApproved = await fetchApprovedPropertiesFromSupabase();
      setProperties(remoteApproved);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to load properties from Supabase.';
      setProperties([]);
      setPropertiesLoadError(message);
      showToast('error', 'Supabase Select Error', message);
    } finally {
      setIsLoadingProperties(false);
    }
  }, [showToast]);

  // Always fetch live approved properties from Supabase on initial load
  useEffect(() => {
    loadApprovedFromSupabase();
  }, [loadApprovedFromSupabase]);

  // Public storefront strictly reads ONLY `status === 'approved'` rows (RLS-compatible)
  const approvedProperties = useMemo(
    () => properties.filter((p) => p.status === 'approved'),
    [properties]
  );

  const pendingCount = useMemo(
    () => properties.filter((p) => p.status === 'pending').length,
    [properties]
  );

  const filteredProperties = useMemo(() => {
    const queryLoc = filters.location.trim().toLowerCase();

    return approvedProperties.filter((property) => {
      if (filters.listingType !== 'all' && property.listingType !== filters.listingType) {
        return false;
      }
      if (filters.category !== 'all' && property.category !== filters.category) {
        return false;
      }
      if (queryLoc) {
        const haystack = `${property.locality} ${property.subLocality || ''} ${property.title}`.toLowerCase();
        if (!haystack.includes(queryLoc)) {
          return false;
        }
      }
      if (!matchesBudget(property, filters.budget)) {
        return false;
      }
      return true;
    });
  }, [approvedProperties, filters]);

  const scrollToListings = () => {
    document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNavigateBuy = () => {
    setFilters((prev) => ({ ...prev, listingType: 'sale', budget: 'any' }));
    scrollToListings();
  };

  const handleNavigateRent = () => {
    setFilters((prev) => ({ ...prev, listingType: 'rent', budget: 'any' }));
    scrollToListings();
  };

  const handleSelectFooterLocation = (loc: string) => {
    setFilters((prev) => ({ ...prev, location: loc }));
    scrollToListings();
  };

  const handleBookSiteVisit = async (lead: SiteVisitLead) => {
    try {
      await submitSiteVisitLeadToSupabase(lead);
      setSiteVisitLeads((prev) => [lead, ...prev]);
      showToast(
        'success',
        'Site Visit Booked',
        `Saved site visit request for ${lead.buyerName}.`
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to save site visit lead in Supabase.';
      showToast('error', 'Supabase Insert Error', message);
      throw new Error(message);
    }
  };

  const handleSubmitPendingProperty = async (listing: PropertyListing) => {
    const enforcedPending: PropertyListing = {
      ...listing,
      status: 'pending',
      verifiedByAaditya: false,
    };

    try {
      await submitPendingPropertyToSupabase(enforcedPending);
      setProperties((prev) => [enforcedPending, ...prev]);
      showToast(
        'success',
        'Property Submitted',
        `"${enforcedPending.title}" saved to Supabase as pending approval.`
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to insert property into Supabase.';
      showToast('error', 'Supabase Insert Error', message);
      throw new Error(message);
    }
  };

  const handleApproveProperty = async (id: string) => {
    if (!adminSession) {
      const msg = 'Admin authentication session required.';
      showToast('error', 'Authentication Required', msg);
      throw new Error(msg);
    }

    try {
      await updatePropertyStatusInSupabase(id, 'approved', adminSession);
      setProperties((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: 'approved', verifiedByAaditya: true } : item
        )
      );
      showToast('success', 'Property Approved', 'Listing approved and published live.');
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to update property status in Supabase.';
      showToast('error', 'Supabase Update Error', message);
      throw new Error(message);
    }
  };

  const handleRejectProperty = async (id: string) => {
    if (!adminSession) {
      const msg = 'Admin authentication session required.';
      showToast('error', 'Authentication Required', msg);
      throw new Error(msg);
    }

    try {
      await updatePropertyStatusInSupabase(id, 'rejected', adminSession);
      setProperties((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'rejected' } : item))
      );
      showToast('success', 'Property Rejected', 'Pending listing marked as rejected.');
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to reject property in Supabase.';
      showToast('error', 'Supabase Update Error', message);
      throw new Error(message);
    }
  };

  const handleDeleteProperty = async (id: string) => {
    if (!adminSession) {
      const msg = 'Admin authentication session required.';
      showToast('error', 'Authentication Required', msg);
      throw new Error(msg);
    }

    try {
      await deletePropertyInSupabase(id, adminSession);
      setProperties((prev) => prev.filter((item) => item.id !== id));
      showToast('success', 'Property Deleted', 'Listing removed from Supabase.');
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to delete property from Supabase.';
      showToast('error', 'Supabase Delete Error', message);
      throw new Error(message);
    }
  };

  const handleAdminAddApprovedProperty = async (listing: PropertyListing) => {
    if (!adminSession) {
      const msg = 'Admin authentication session required.';
      showToast('error', 'Authentication Required', msg);
      throw new Error(msg);
    }

    const enforcedApproved: PropertyListing = {
      ...listing,
      status: 'approved',
      verifiedByAaditya: true,
    };

    try {
      await submitApprovedPropertyByAdminToSupabase(enforcedApproved, adminSession);
      setProperties((prev) => [enforcedApproved, ...prev]);
      showToast(
        'success',
        'Property Published',
        `"${enforcedApproved.title}" saved and published in Supabase.`
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to insert property into Supabase.';
      showToast('error', 'Supabase Insert Error', message);
      throw new Error(message);
    }
  };

  const handleAdminAuthenticated = async (session: AdminSession) => {
    setAdminSession(session);
    try {
      const [allRemoteProperties, remoteLeads] = await Promise.all([
        fetchAllPropertiesForAdminFromSupabase(session),
        fetchLeadsForAdminFromSupabase(session),
      ]);
      setProperties(allRemoteProperties);
      setSiteVisitLeads(remoteLeads);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to fetch admin data from Supabase.';
      showToast('error', 'Supabase Select Error', message);
    }
  };

  const handleAdminSignOut = async () => {
    try {
      await signOutAdmin();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-out failed.';
      showToast('error', 'Supabase Auth Error', message);
    } finally {
      setAdminSession(null);
      loadApprovedFromSupabase();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <IntroSplash onRevealStart={() => setHeroUnveiled(true)} />

      {/* Global Toast / Alert Banner for Supabase Operations */}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-5 right-5 z-[70] max-w-md w-[calc(100%-2.5rem)] rounded-xl border p-4 shadow-xl flex items-start justify-between gap-3 ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-300 text-red-900'
              : 'bg-emerald-50 border-emerald-300 text-emerald-900'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {toast.type === 'error' ? (
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <p className="font-display text-xs font-bold">{toast.title}</p>
              <p className="text-xs mt-0.5 break-words">{toast.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-500 hover:text-slate-900 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Navbar
        onNavigateBuy={handleNavigateBuy}
        onNavigateRent={handleNavigateRent}
        onOpenAdmin={() => setAdminOpen(true)}
        adminSession={adminSession}
        pendingCount={pendingCount}
      />

      <main className={`flex-1 ${heroUnveiled ? 'hero-unveil-enter' : ''}`}>
        <HeroSection
          filters={filters}
          onChangeFilters={setFilters}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          onScrollToListings={scrollToListings}
          matchCount={filteredProperties.length}
        />

        <PropertyGrid
          properties={filteredProperties}
          totalApprovedCount={approvedProperties.length}
          isLoading={isLoadingProperties}
          loadError={propertiesLoadError}
          onRetryFetch={loadApprovedFromSupabase}
          filters={filters}
          onChangeListingType={(type) =>
            setFilters((prev) => ({ ...prev, listingType: type, budget: 'any' }))
          }
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          onSelectProperty={setSelectedProperty}
        />

        <PostPropertySection onSubmitPendingProperty={handleSubmitPendingProperty} />

        <EmiCalculatorSection />
      </main>

      <Footer
        onNavigateBuy={handleNavigateBuy}
        onNavigateRent={handleNavigateRent}
        onSelectLocation={handleSelectFooterLocation}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <PropertyDetailModal
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
        onBookSiteVisit={handleBookSiteVisit}
      />

      <AdminPanelModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        session={adminSession}
        onAuthenticated={handleAdminAuthenticated}
        onSignOut={handleAdminSignOut}
        properties={properties}
        leads={siteVisitLeads}
        onApproveProperty={handleApproveProperty}
        onRejectProperty={handleRejectProperty}
        onDeleteProperty={handleDeleteProperty}
        onAddApprovedProperty={handleAdminAddApprovedProperty}
      />
    </div>
  );
}
