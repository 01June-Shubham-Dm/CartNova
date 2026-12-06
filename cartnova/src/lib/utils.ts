import { type ClassValue, clsx } from 'clsx';
import type { CartItem, Product } from './types';

export const SITE_NAME = 'CartNova';
export const SITE_TAGLINE = 'Your Style. Your Choice. Your Store.';
export const SITE_TITLE = 'CartNova Store — Shop Fashion, Electronics, Home Living';
export const SITE_DESCRIPTION =
  'Shop CartNova Store for curated fashion, footwear, electronics, beauty, and home living essentials with special offers and fast express delivery.';

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://cartnova-g9ky.onrender.com';

export const BUSINESS_INFO = {
  email: 'shubhammarketing20@gmail.com',
  phone: '+91 9512309677',
  address: 'Ajmera Shastri Nagar, Nana Mava Main Road, Rajkot, Gujarat',
  hours: 'Mon – Sat, 9:00 AM – 8:00 PM IST',
  facebook: 'https://www.facebook.com/profile.php?id=61596858727622',
  instagram: 'https://www.instagram.com/cartnova_20',
  whatsapp: 'https://wa.me/919512309677',
  googleBusiness: 'https://business.google.com/n/3344759356347450019/searchprofile?hl=en-GB',
};

export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_FEE = 99;

export const PLACEHOLDER_IMAGE = 'https://placehold.co/600x600/f3f4f6/374151?text=CartNova';
export const PLACEHOLDER_BLOG = 'https://placehold.co/800x450/f3f4f6/374151?text=CartNova+Journal';
export const PLACEHOLDER_CATEGORY = 'https://placehold.co/400x400/f3f4f6/374151?text=Category';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

export function getEffectivePrice(product: Pick<Product, 'price' | 'discount_price'>): number {
  if (
    product.discount_price !== null &&
    product.discount_price !== undefined &&
    product.discount_price > 0 &&
    product.discount_price < product.price
  ) {
    return Number(product.discount_price);
  }
  return Number(product.price);
}

export function calculateDiscount(price: number, discountPrice: number | null): number {
  if (!discountPrice || discountPrice <= 0 || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

export function calculateCartSummary(items: CartItem[]) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const originalSubtotal = items.reduce(
    (sum, item) => sum + Number(item.product.price) * item.quantity,
    0
  );
  const subtotal = items.reduce(
    (sum, item) => sum + getEffectivePrice(item.product) * item.quantity,
    0
  );
  const discount = Math.max(0, originalSubtotal - subtotal);
  const shipping =
    subtotal === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = subtotal + shipping;

  return {
    itemCount,
    originalSubtotal,
    subtotal,
    discount,
    shipping,
    total,
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length).trimEnd() + '...';
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function generateOrderNumber(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'CN-';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function getPrimaryImage(product: Product): string {
  if (!product.images || product.images.length === 0) return PLACEHOLDER_IMAGE;
  const primary = product.images.find((img) => img.is_primary);
  return primary?.url || product.images[0]?.url || PLACEHOLDER_IMAGE;
}

/**
 * Build consistent Facebook Open Graph metadata for public CartNova routes.
 */
export function buildOpenGraph(title: string, description: string, path = '/') {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return {
    type: 'website' as const,
    locale: 'en_IN',
    url: cleanPath === '/' ? SITE_URL : `${SITE_URL}${cleanPath}`,
    siteName: SITE_NAME,
    title,
    description,
    images: [
      {
        url: `${SITE_URL}/logo.png`,
        alt: `${SITE_NAME} Store Logo`,
      },
    ],
  };
}

export function buildTwitterCard(
  title: string,
  description: string,
  image = `${SITE_URL}/logo.png`
) {
  return {
    card: 'summary_large_image' as const,
    title,
    description,
    images: [image],
  };
}
