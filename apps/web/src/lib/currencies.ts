/**
 * Display metadata for the currencies published by the Bank of Algeria.
 * Source: README → "Currencies published".
 */
export type CurrencyInfo = {
  code: string;
  name: string;
  /** Units of the currency the published rate applies to. */
  units: number;
};

const CURRENCIES: Omit<CurrencyInfo, "code">[] = [
  { name: "US Dollar", units: 1 },
  { name: "Euro", units: 1 },
  { name: "Pound Sterling", units: 1 },
  { name: "Japanese Yen", units: 100 },
  { name: "Chinese Yuan", units: 1 },
  { name: "Swiss Franc", units: 1 },
  { name: "Canadian Dollar", units: 1 },
  { name: "Danish Krone", units: 1 },
  { name: "Swedish Krona", units: 1 },
  { name: "Norwegian Krone", units: 1 },
  { name: "UAE Dirham", units: 1 },
  { name: "Saudi Riyal", units: 1 },
  { name: "Kuwaiti Dinar", units: 1 },
  { name: "Tunisian Dinar", units: 1 },
  { name: "Moroccan Dirham", units: 1 },
  { name: "Libyan Dinar", units: 1 },
  { name: "Mauritanian Ouguiya", units: 1 },
  { name: "IMF Special Drawing Rights", units: 1 },
  { name: "Mauritanian Ouguiya (pre-2018)", units: 1 },
];

const CODES = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "CNY",
  "CHF",
  "CAD",
  "DKK",
  "SEK",
  "NOK",
  "AED",
  "SAR",
  "KWD",
  "TND",
  "MAD",
  "LYD",
  "MRU",
  "SDR",
  "MRO",
];

export const CURRENCY_INFO: Record<string, CurrencyInfo> = Object.fromEntries(
  CODES.map((code, index) => [code, { code, ...CURRENCIES[index] }]),
);

export function getCurrencyInfo(code: string): CurrencyInfo {
  return CURRENCY_INFO[code.toUpperCase()] ?? { code, name: code, units: 1 };
}

/** "DZD per 1 USD" / "DZD per 100 JPY". */
export function rateUnitLabel(code: string): string {
  const { units } = getCurrencyInfo(code);

  return `DZD per ${units} ${code.toUpperCase()}`;
}
