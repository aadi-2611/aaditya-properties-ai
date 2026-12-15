import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AdminSession, PropertyListing, SiteVisitLead } from '../types/realEstate';
import { AUTHORIZED_ADMIN_EMAIL, isAuthorizedAdminEmail } from './security';

interface SupabaseConfig {
  url: string;
  anonKey: string;
  enabled: boolean;
}

let cachedClient: SupabaseClient | null = null;

/**
 * Reads Supabase configuration ONLY from public environment variables
 * (NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY).
 * Gracefully falls back to local state when unset.
 */
export function getSupabaseConfig(): SupabaseConfig {
  const env = import.meta.env as Record<string, string | undefined>;
  const rawUrl = (env.NEXT_PUBLIC_SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  const rawKey = (env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();

  const isPlaceholder =
    !rawUrl ||
    !rawKey ||
    rawUrl.includes('MY_SUPABASE') ||
    rawKey.includes('MY_SUPABASE') ||
    !rawUrl.startsWith('https://');

  return {
    url: rawUrl.replace(/\/+$/, ''),
    anonKey: rawKey,
    enabled: !isPlaceholder,
  };
}

/**
 * Returns a singleton Supabase browser client configured with in-memory sessions only
 * (persistSession: false prevents storing raw JWTs in localStorage).
 */
export function getSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config.enabled) return null;

  if (!cachedClient) {
    cachedClient = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}

/**
 * Auth: Sign in Principal Broker using Supabase Email & Password (`supabase.auth.signInWithPassword`).
 * Strictly restricted to `jhaa70250@gmail.com`. Never uses any hardcoded password.
 */
export async function signInAdminWithPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; session?: AdminSession; message: string }> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isAuthorizedAdminEmail(normalizedEmail)) {
    return {
      ok: false,
      message: 'Unauthorized Admin Email. Access is restricted strictly to the Principal Broker.',
    };
  }

  if (!password || password.length < 6) {
    return {
      ok: false,
      message: 'Please enter your admin password (at least 6 characters).',
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      message:
        'Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY) are not configured yet. Use Preview Mode below to test the Admin Panel locally.',
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.session || !data.user) {
      return {
        ok: false,
        message: error?.message || 'Invalid email or password.',
      };
    }

    // Double-check authenticated JWT email strictly matches authorized Principal Broker email
    if (!isAuthorizedAdminEmail(data.user.email || '')) {
      await supabase.auth.signOut();
      return {
        ok: false,
        message: 'Unauthorized Admin Email.',
      };
    }

    return {
      ok: true,
      session: {
        email: AUTHORIZED_ADMIN_EMAIL,
        accessToken: data.session.access_token,
        mode: 'supabase',
        authenticatedAt: new Date().toISOString(),
      },
      message: 'Signed in securely via Supabase Auth.',
    };
  } catch {
    return {
      ok: false,
      message: 'Network error contacting Supabase Auth. Please check your connection.',
    };
  }
}

/**
 * Preview-only local admin entry strictly available ONLY when Supabase env vars are unset.
 * Never active when a real Supabase backend is configured.
 */
export function signInAdminPreview(
  email: string
): { ok: boolean; session?: AdminSession; message: string } {
  if (getSupabaseConfig().enabled) {
    return {
      ok: false,
      message: 'Preview login is disabled when Supabase Auth is connected.',
    };
  }

  if (!isAuthorizedAdminEmail(email)) {
    return {
      ok: false,
      message: 'Unauthorized Admin Email. Access is restricted strictly to the Principal Broker.',
    };
  }

  return {
    ok: true,
    session: {
      email: AUTHORIZED_ADMIN_EMAIL,
      accessToken: null,
      mode: 'demo',
      authenticatedAt: new Date().toISOString(),
    },
    message: 'Signed in to local preview mode.',
  };
}

/**
 * Sign out from Supabase Auth and clear in-memory session.
 */
export async function signOutAdmin(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore sign-out network errors
  }
}

/**
 * RLS-Compatible Public Read: fetches ONLY `status = 'approved'` rows from Supabase.
 * Returns null if Supabase is not configured so the app seamlessly uses local state.
 */
export async function fetchApprovedPropertiesFromSupabase(): Promise<PropertyListing[] | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (error || !Array.isArray(data)) return null;
    return data.map((row) => mapRowToProperty(row as Record<string, unknown>));
  } catch {
    return null;
  }
}

/**
 * RLS-Compatible Admin Read: fetches all properties (including pending) for the authenticated admin.
 */
export async function fetchAllPropertiesForAdminFromSupabase(
  session: AdminSession
): Promise<PropertyListing[] | null> {
  const supabase = getSupabaseClient();
  if (!supabase || session.mode !== 'supabase' || !session.accessToken) return null;

  try {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !Array.isArray(data)) return null;
    return data.map((row) => mapRowToProperty(row as Record<string, unknown>));
  } catch {
    return null;
  }
}

/**
 * RLS-Compatible Admin Read: fetches site visit leads for the authenticated admin.
 */
export async function fetchLeadsForAdminFromSupabase(
  session: AdminSession
): Promise<SiteVisitLead[] | null> {
  const supabase = getSupabaseClient();
  if (!supabase || session.mode !== 'supabase' || !session.accessToken) return null;

  try {
    const { data, error } = await supabase
      .from('site_visit_leads')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !Array.isArray(data)) return null;
    return data.map((row) => mapRowToLead(row as Record<string, unknown>));
  } catch {
    return null;
  }
}

/**
 * RLS-Compatible Public Insert: strictly forces `status: 'pending'` and `verified_by_aaditya: false`.
 */
export async function submitPendingPropertyToSupabase(
  listing: PropertyListing
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  try {
    const { error } = await supabase.from('properties').insert({
      id: listing.id,
      listing_type: listing.listingType,
      title: listing.title,
      category: listing.category,
      locality: listing.locality,
      sub_locality: listing.subLocality || '',
      price_inr: listing.priceInr,
      area: listing.area,
      area_unit: listing.areaUnit,
      bhk: listing.bhk || '',
      description: listing.description,
      amenities: listing.amenities,
      image_url: listing.imageUrl,
      fallback_image_url: listing.fallbackImageUrl,
      verified_by_aaditya: false,
      status: 'pending', // RLS strictly enforces public inserts must be pending
      owner_name: listing.ownerName || '',
      owner_phone: listing.ownerPhone || '',
      created_at: listing.createdAt,
    });
    return !error;
  } catch {
    return false;
  }
}

/**
 * RLS-Compatible Public Insert for Site Visit Leads.
 */
export async function submitSiteVisitLeadToSupabase(lead: SiteVisitLead): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  try {
    const { error } = await supabase.from('site_visit_leads').insert({
      id: lead.id,
      property_id: lead.propertyId,
      property_title: lead.propertyTitle,
      property_locality: lead.propertyLocality,
      listing_type: lead.listingType,
      buyer_name: lead.buyerName,
      buyer_phone: lead.buyerPhone,
      preferred_date: lead.preferredDate,
      time_slot: lead.timeSlot,
      created_at: lead.createdAt,
    });
    return !error;
  } catch {
    return false;
  }
}

/**
 * RLS-Compatible Admin Mutation: Update property status (approve/reject) using authenticated Supabase session.
 */
export async function updatePropertyStatusInSupabase(
  propertyId: string,
  status: 'approved' | 'rejected',
  session: AdminSession
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase || session.mode !== 'supabase' || !session.accessToken) return false;

  try {
    const { error } = await supabase
      .from('properties')
      .update({
        status,
        verified_by_aaditya: status === 'approved',
      })
      .eq('id', propertyId);
    return !error;
  } catch {
    return false;
  }
}

/**
 * RLS-Compatible Admin Mutation: Delete a live property listing using authenticated Supabase session.
 */
export async function deletePropertyInSupabase(
  propertyId: string,
  session: AdminSession
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase || session.mode !== 'supabase' || !session.accessToken) return false;

  try {
    const { error } = await supabase.from('properties').delete().eq('id', propertyId);
    return !error;
  } catch {
    return false;
  }
}

function mapRowToProperty(row: Record<string, unknown>): PropertyListing {
  return {
    id: String(row.id ?? ''),
    listingType: row.listing_type === 'rent' ? 'rent' : 'sale',
    title: String(row.title ?? ''),
    category: (row.category as PropertyListing['category']) || 'Flat/Apartment',
    locality: String(row.locality ?? ''),
    subLocality: row.sub_locality ? String(row.sub_locality) : undefined,
    priceInr: Number(row.price_inr ?? 0),
    area: Number(row.area ?? 0),
    areaUnit: row.area_unit === 'sq. yds.' ? 'sq. yds.' : 'sq. ft.',
    bhk: row.bhk ? String(row.bhk) : undefined,
    description: String(row.description ?? ''),
    amenities: Array.isArray(row.amenities) ? row.amenities.map(String) : [],
    imageUrl: String(row.image_url ?? ''),
    fallbackImageUrl: String(row.fallback_image_url ?? ''),
    verifiedByAaditya: Boolean(row.verified_by_aaditya),
    status: (row.status as PropertyListing['status']) || 'approved',
    ownerName: row.owner_name ? String(row.owner_name) : undefined,
    ownerPhone: row.owner_phone ? String(row.owner_phone) : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapRowToLead(row: Record<string, unknown>): SiteVisitLead {
  return {
    id: String(row.id ?? ''),
    propertyId: String(row.property_id ?? ''),
    propertyTitle: String(row.property_title ?? ''),
    propertyLocality: String(row.property_locality ?? ''),
    listingType: row.listing_type === 'rent' ? 'rent' : 'sale',
    buyerName: String(row.buyer_name ?? ''),
    buyerPhone: String(row.buyer_phone ?? ''),
    preferredDate: String(row.preferred_date ?? ''),
    timeSlot: String(row.time_slot ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}
