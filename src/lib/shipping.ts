import { getShipToCountries } from './countries';
import { SHIPPING_OPTIONS } from './constants';

const europe = new Set(getShipToCountries().map(c => c.code));
const NON_EUROPE_STANDARD_SHIPPING = 4.9;

/**
 * End-of-Year Campaign: Free Standard Shipping across ALL supported Europe & UK countries.
 */
export function freeShipping(country: string, subtotal: number): boolean {
  void subtotal;
  const code = country.toUpperCase();
  return europe.has(code);
}

export function shippingPrice(country: string, subtotal: number, method = 'standard'): number {
  const code = country.toUpperCase();
  if (method === 'standard') {
    return freeShipping(code, subtotal) ? 0 : NON_EUROPE_STANDARD_SHIPPING;
  }
  const option = SHIPPING_OPTIONS.find(o => o.id === method);
  if (option) return option.price;
  return freeShipping(code, subtotal) ? 0 : NON_EUROPE_STANDARD_SHIPPING;
}
