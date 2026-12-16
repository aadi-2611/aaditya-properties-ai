import { useEffect, useMemo, useState } from 'react';
import { AdminSession, FilterState, PropertyListing, SiteVisitLead } from './types/realEstate';
import { INITIAL_PROPERTIES, INITIAL_SITE_VISIT_LEADS } from './data/properties';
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

const STORAGE_KEYS = {
  properties: 'aaditya_properties_v1_listings',
  leads: 'aaditya_properties_v1_leads',
};

const DEFAULT_FILTERS: FilterState = {
  listingType: 'all',
  location: '',
  category: 'all',
  budget: 'any',
};

function loadInitialProperties(): PropertyListing[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.properties);
    if (!raw) return INITIAL_PROPERTIES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as PropertyListing[];
    }
  } catch {
    // Ignore corrupted storage
  }
  return INITIAL_PROPERTIES;
}

function loadInitialLeads(): SiteVisitLead[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.leads);
    if (!raw) return INITIAL_SITE_VISIT_LEADS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as SiteVisitLead[];
    }
  } catch {
    // Ignore corrupted storage
  }
  return INITIAL_SITE_VISIT_LEADS;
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
  const [properties, setProperties] = useState<PropertyListing[]>(loadInitialProperties);
  const [siteVisitLeads, setSiteVisitLeads] = useState<SiteVisitLead[]>(loadInitialLeads);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [selectedProperty, setSelectedProperty] = useState<PropertyListing | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [heroUnveiled, setHeroUnveiled] = useState(false);

  // Admin session held strictly in React memory (never persisted in localStorage)
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);

  // Optional Supabase sync on mount when NEXT_PUBLIC_SUPABASE_* env vars are configured
  useEffect(() => {
    let active = true;
    fetchApprovedPropertiesFromSupabase().then((remoteApproved) => {
      if (!active || !remoteApproved || remoteApproved.length === 0) return;
      setProperties((prev) => {
        const pendingLocal = prev.filter((item) => item.status === 'pending');
        return [...remoteApproved, ...pendingLocal];
      });
    });
    return () => {
      active = false;
    };
  }, []);

  // Local-state persistence fallback
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.properties, JSON.stringify(properties));
    } catch {
      // Ignore storage quota errors
    }
  }, [properties]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.leads, JSON.stringify(siteVisitLeads));
    } catch {
      // Ignore storage quota errors
    }
  }, [siteVisitLeads]);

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
    setSiteVisitLeads((prev) => [lead, ...prev]);
    await submitSiteVisitLeadToSupabase(lead);
  };

  const handleSubmitPendingProperty = async (listing: PropertyListing) => {
    // Enforce status: 'pending' and verifiedByAaditya: false at state boundary
    const enforcedPending: PropertyListing = {
      ...listing,
      status: 'pending',
      verifiedByAaditya: false,
    };
    setProperties((prev) => [enforcedPending, ...prev]);
    await submitPendingPropertyToSupabase(enforcedPending);
  };

  const handleApproveProperty = async (id: string) => {
    if (!adminSession) return;
    setProperties((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: 'approved', verifiedByAaditya: true } : item
      )
    );
    await updatePropertyStatusInSupabase(id, 'approved', adminSession);
  };

  const handleRejectProperty = async (id: string) => {
    if (!adminSession) return;
    setProperties((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'rejected' } : item))
    );
    await updatePropertyStatusInSupabase(id, 'rejected', adminSession);
  };

  const handleDeleteProperty = async (id: string) => {
    if (!adminSession) return;
    setProperties((prev) => prev.filter((item) => item.id !== id));
    await deletePropertyInSupabase(id, adminSession);
  };

  const handleAdminAddApprovedProperty = async (listing: PropertyListing) => {
    if (!adminSession) return;
    const enforcedApproved: PropertyListing = {
      ...listing,
      status: 'approved',
      verifiedByAaditya: true,
    };
    setProperties((prev) => [enforcedApproved, ...prev]);
    await submitApprovedPropertyByAdminToSupabase(enforcedApproved, adminSession);
  };

  const handleAdminAuthenticated = async (session: AdminSession) => {
    setAdminSession(session);
    if (session.mode === 'supabase') {
      const [allRemoteProperties, remoteLeads] = await Promise.all([
        fetchAllPropertiesForAdminFromSupabase(session),
        fetchLeadsForAdminFromSupabase(session),
      ]);
      if (allRemoteProperties && allRemoteProperties.length > 0) {
        setProperties(allRemoteProperties);
      }
      if (remoteLeads) {
        setSiteVisitLeads(remoteLeads);
      }
    }
  };

  const handleAdminSignOut = async () => {
    await signOutAdmin();
    setAdminSession(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <IntroSplash onRevealStart={() => setHeroUnveiled(true)} />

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
