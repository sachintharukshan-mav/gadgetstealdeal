export type CurrencyCode = "USD" | "EUR" | "GBP" | "CAD" | "AUD" | "INR" | "BRL" | "JPY";

export type Currency = {
  code: CurrencyCode;
  name: string;
  symbol: string;
  locale: string;
  decimals: number;
};

export const CURRENCIES: Currency[] = [
  { code: "USD", name: "US Dollar", symbol: "$", locale: "en-US", decimals: 2 },
  { code: "EUR", name: "Euro", symbol: "€", locale: "de-DE", decimals: 2 },
  { code: "GBP", name: "British Pound", symbol: "£", locale: "en-GB", decimals: 2 },
  { code: "CAD", name: "Canadian Dollar", symbol: "CA$", locale: "en-CA", decimals: 2 },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", locale: "en-AU", decimals: 2 },
  { code: "INR", name: "Indian Rupee", symbol: "₹", locale: "en-IN", decimals: 0 },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", locale: "pt-BR", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", locale: "ja-JP", decimals: 0 },
];

export const DEFAULT_CURRENCY: CurrencyCode = "USD";

export const FALLBACK_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.36,
  AUD: 1.52,
  INR: 84,
  BRL: 5.4,
  JPY: 150,
};

export const formatCurrency = (
  value: number | null,
  code: CurrencyCode,
  rates: Record<string, number>,
) => {
  if (value == null) return "Check price";
  const currency = CURRENCIES.find((item) => item.code === code) ?? CURRENCIES[0];
  const rate = Number(rates[code] ?? FALLBACK_RATES[code] ?? 1);
  return new Intl.NumberFormat(currency.locale, {
    style: "currency",
    currency: currency.code,
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  }).format(value * rate);
};
