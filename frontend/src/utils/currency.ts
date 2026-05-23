export const SUPPORTED_CURRENCIES = ['USD', 'VND', 'EUR'] as const;

export type SupportedCurrency = typeof SUPPORTED_CURRENCIES[number];

const EXCHANGE_RATES: Record<SupportedCurrency, number> = {
  USD: 1,
  VND: 25000,
  EUR: 0.92,
};

const CURRENCY_SYMBOLS: Record<SupportedCurrency, string> = {
  USD: '$',
  VND: '₫',
  EUR: '€',
};

export const normalizeCurrency = (value: unknown): SupportedCurrency => {
  const currency = String(value || '').trim().toUpperCase();
  return SUPPORTED_CURRENCIES.includes(currency as SupportedCurrency)
    ? currency as SupportedCurrency
    : 'USD';
};

export function formatCurrency(amountInUsd: number, currency: SupportedCurrency) {
  const normalizedCurrency = normalizeCurrency(currency);
  const amount = Number(amountInUsd || 0);
  const converted = amount * EXCHANGE_RATES[normalizedCurrency];

  if (normalizedCurrency === 'VND') {
    return `${Math.round(converted).toLocaleString()} ${CURRENCY_SYMBOLS.VND}`;
  }

  const fractionDigits = normalizedCurrency === 'EUR' || !Number.isInteger(converted) ? 2 : 0;

  return `${CURRENCY_SYMBOLS[normalizedCurrency]}${converted.toLocaleString(undefined, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}`;
}
