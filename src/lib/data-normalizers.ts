/**
 * Data normalization utilities for Deeda-Mart
 * Handles nullable, malformed, or unexpected database/API payloads safely.
 */

export type UserRole = 'admin' | 'shopkeeper' | 'wholesaler' | 'user';

/**
 * Safely normalizes any role string, null, or undefined to a standard UserRole.
 */
export function normalizeUserRole(role: unknown): UserRole {
  if (typeof role !== 'string' || !role.trim()) {
    return 'user';
  }

  const clean = role.trim().toLowerCase();
  if (clean === 'admin') return 'admin';
  if (clean === 'shopkeeper') return 'shopkeeper';
  if (clean === 'wholesaler') return 'wholesaler';
  return 'user';
}

/**
 * Returns a clean, human-readable display label for a user role.
 */
export function formatRoleLabel(role: unknown): string {
  const normalized = normalizeUserRole(role);
  switch (normalized) {
    case 'admin':
      return 'Administrator';
    case 'shopkeeper':
      return 'Shopkeeper';
    case 'wholesaler':
      return 'Wholesaler';
    default:
      return 'Customer';
  }
}

/**
 * Returns a badge color variant based on user role.
 */
export function getRoleBadgeVariant(role: unknown): 'danger' | 'primary' | 'warning' | 'neutral' {
  const normalized = normalizeUserRole(role);
  switch (normalized) {
    case 'admin':
      return 'danger';
    case 'shopkeeper':
      return 'primary';
    case 'wholesaler':
      return 'warning';
    default:
      return 'neutral';
  }
}

/**
 * Safely extracts the exact image_url stored in the database products table.
 * Returns null if no image is stored.
 */
export function getProductImageUrl(product: { image_url?: string | null; image?: string | null; images?: unknown; [key: string]: unknown } | object | null | undefined): string | null {
  if (!product || typeof product !== 'object') {
    return null;
  }

  const p = product as Record<string, unknown>;

  // 1. Direct image_url column from products table
  if (
    typeof p.image_url === 'string' &&
    p.image_url.trim() &&
    p.image_url !== 'null' &&
    p.image_url !== 'undefined'
  ) {
    return p.image_url.trim();
  }

  // 2. Alternative image field if present
  if (
    typeof p.image === 'string' &&
    p.image.trim() &&
    p.image !== 'null' &&
    p.image !== 'undefined'
  ) {
    return p.image.trim();
  }

  // 3. Array of images if stored as array of strings or objects
  if (Array.isArray(p.images) && p.images.length > 0) {
    const objs = p.images.filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object' && typeof (item as Record<string, unknown>).image_url === 'string',
    );
    if (objs.length > 0) {
      const primary = objs.find((o) => Boolean(o.is_primary)) || objs[0];
      const u = String(primary.image_url || '').trim();
      if (u && u !== 'null' && u !== 'undefined') return u;
    }
    const first = p.images[0];
    if (typeof first === 'string' && first.trim() && first !== 'null' && first !== 'undefined') {
      return first.trim();
    }
  }

  // 4. Stringified JSON array if stored as JSON string
  if (typeof p.images === 'string') {
    try {
      const parsed = JSON.parse(p.images);
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'string' && parsed[0].trim()) {
        return parsed[0].trim();
      }
    } catch {
      // Not JSON, ignore
    }
  }

  return null;
}

/**
 * Formats a number/string into standard Indian Rupee or currency format.
 */
export function formatPrice(price: unknown): string {
  if (price === null || price === undefined || price === '') return '0';
  const num = typeof price === 'number' ? price : parseFloat(String(price));
  if (isNaN(num)) return '0';
  return num.toLocaleString('en-IN');
}

/**
 * Safely formats dates to readable strings (e.g., "12 Oct 2026").
 */
export function formatDate(dateVal: unknown, fallback: string = '—'): string {
  if (!dateVal) return fallback;
  try {
    const d = typeof dateVal === 'string' || typeof dateVal === 'number' || dateVal instanceof Date ? new Date(dateVal) : new Date(String(dateVal));
    if (isNaN(d.getTime())) return fallback;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return fallback;
  }
}

/**
 * Safe string extractor with fallback.
 */
export function safeString(val: unknown, fallback: string = ''): string {
  if (typeof val === 'string') return val.trim();
  if (val === null || val === undefined) return fallback;
  return String(val).trim();
}

/**
 * Safe number extractor with fallback.
 */
export function safeNumber(val: unknown, fallback: number = 0): number {
  if (typeof val === 'number' && !isNaN(val)) return val;
  if (typeof val === 'string') {
    const parsed = parseFloat(val);
    if (!isNaN(parsed)) return parsed;
  }
  return fallback;
}

export interface NormalizedProductImage {
  id?: string;
  imageUrl: string;
  altText: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export function getProductImageRecords(
  product: {
    name?: string;
    image_url?: string | null;
    image?: string | null;
    images?: unknown;
    imageUrl?: string | null;
    primary_image_alt_text?: string | null;
    [key: string]: unknown;
  } | object | null | undefined,
): NormalizedProductImage[] {
  if (!product || typeof product !== 'object') return [];
  const p = product as Record<string, unknown>;
  const records: NormalizedProductImage[] = [];
  const seenUrls = new Set<string>();

  const pushRecord = (url: unknown, meta?: { id?: string; altText?: string | null; isPrimary?: boolean; sortOrder?: number }) => {
    if (typeof url !== 'string') return;
    const clean = url.trim();
    if (!clean || clean === 'null' || clean === 'undefined' || seenUrls.has(clean)) return;
    seenUrls.add(clean);
    records.push({
      id: meta?.id,
      imageUrl: clean,
      altText: meta?.altText ?? null,
      isPrimary: Boolean(meta?.isPrimary),
      sortOrder: meta?.sortOrder ?? records.length,
    });
  };

  if (Array.isArray(p.images)) {
    p.images.forEach((item, idx) => {
      if (typeof item === 'string') {
        pushRecord(item, { isPrimary: idx === 0, sortOrder: idx });
      } else if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        pushRecord(obj.image_url ?? obj.imageUrl, {
          id: typeof obj.id === 'string' ? obj.id : undefined,
          altText: typeof obj.alt_text === 'string' ? obj.alt_text : typeof obj.altText === 'string' ? obj.altText : null,
          isPrimary: Boolean(obj.is_primary ?? obj.isPrimary),
          sortOrder: typeof obj.sort_order === 'number' ? obj.sort_order : idx,
        });
      }
    });
  } else if (typeof p.images === 'string') {
    try {
      const parsed = JSON.parse(p.images);
      if (Array.isArray(parsed)) {
        parsed.forEach((item, idx) => {
          if (typeof item === 'string') pushRecord(item, { isPrimary: idx === 0, sortOrder: idx });
        });
      } else {
        pushRecord(p.images, { isPrimary: true, sortOrder: 0 });
      }
    } catch {
      pushRecord(p.images, { isPrimary: true, sortOrder: 0 });
    }
  }

  pushRecord(p.image_url, {
    altText: typeof p.primary_image_alt_text === 'string' ? p.primary_image_alt_text : null,
    isPrimary: records.length === 0,
    sortOrder: 0,
  });
  pushRecord(p.imageUrl, { isPrimary: records.length === 0 });
  pushRecord(p.image, { isPrimary: records.length === 0 });

  return records.sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });
}

/**
 * Safely extracts all image URLs available for a product.
 * Returns an array of valid image URL strings.
 * Falls back to single image fields or empty array if none exist.
 */
export function getProductImages(product: {
  image_url?: string | null;
  image?: string | null;
  images?: unknown;
  imageUrl?: string | null;
  [key: string]: unknown;
} | object | null | undefined): string[] {
  return getProductImageRecords(product).map((r) => r.imageUrl);
}
