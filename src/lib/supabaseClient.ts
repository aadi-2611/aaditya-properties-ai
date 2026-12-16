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

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Converts a local image file to a compressed JPEG data URL for offline/preview fallback
 * when Supabase Storage env vars are not configured.
 */
function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error(`Invalid image file: ${file.name}`));
        }
      };
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(typeof reader.result === 'string' ? reader.result : '');
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads selected property image files directly to the Supabase Storage bucket `property-images`
 * using `Date.now() + '-' + sanitizedFileName`, and returns their public URLs via `getPublicUrl`.
 * Falls back cleanly to compressed local image data URLs only when Supabase is not configured.
 */
export async function uploadPropertyImagesToSupabase(
  files: File[]
): Promise<{ ok: boolean; urls: string[]; error?: string }> {
  if (!files || files.length === 0) {
    return { ok: true, urls: [] };
  }

  for (const file of files) {
    if (!file.type.startsWith('image/')) {
      return { ok: false, urls: [], error: `"${file.name}" is not a supported image file.` };
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return {
        ok: false,
        urls: [],
        error: `"${file.name}" exceeds the 10 MB photo size limit.`,
      };
    }
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    try {
      const previewUrls = await Promise.all(files.map(fileToCompressedDataUrl));
      return { ok: true, urls: previewUrls.filter(Boolean) };
    } catch {
      return { ok: false, urls: [], error: 'Unable to process selected photo(s).' };
    }
  }

  const uploadedUrls: string[] = [];

  for (const file of files) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from('property-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      return {
        ok: false,
        urls: uploadedUrls,
        error: `Photo upload failed (${file.name}): ${uploadError.message}`,
      };
    }

    const { data: publicUrlData } = supabase.storage
      .from('property-images')
      .getPublicUrl(filePath);

    if (!publicUrlData?.publicUrl) {
      return {
        ok: false,
        urls: uploadedUrls,
        error: `Uploaded "${file.name}", but could not retrieve its public URL.`,
      };
    }

    uploadedUrls.push(publicUrlData.publicUrl);
  }

  return { ok: true, urls: uploadedUrls };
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
 * RLS-Compatible Admin Insert: allows authenticated Principal Broker (jhaa70250@gmail.com)
 * to publish a verified property directly.
 */
export async function submitApprovedPropertyByAdminToSupabase(
  listing: PropertyListing,
  session: AdminSession
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase || session.mode !== 'supabase' || !session.accessToken) return false;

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
      verified_by_aaditya: true,
      status: 'approved',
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
