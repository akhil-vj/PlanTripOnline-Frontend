import { createContext, useContext, useState, useEffect, useCallback } from 'react';

export const PRIORITY_CURRENCIES = ['USD', 'INR', 'MYR', 'THB'];
export const BASE_CURRENCIES = ['THB', 'MYR', 'INR', 'USD'];

export const CURRENCIES = [
  { code: 'USD', symbol: '$',   name: 'US Dollar',         priority: true },
  { code: 'INR', symbol: '₹',   name: 'Indian Rupee',      priority: true },
  { code: 'MYR', symbol: 'RM',  name: 'Malaysian Ringgit', priority: true },
  { code: 'THB', symbol: '฿',   name: 'Thai Baht',         priority: true },
  { code: 'EUR', symbol: '€',   name: 'Euro',              priority: false },
  { code: 'GBP', symbol: '£',   name: 'British Pound',     priority: false },
  { code: 'SGD', symbol: 'S$',  name: 'Singapore Dollar',  priority: false },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham',        priority: false },
  { code: 'AUD', symbol: 'A$',  name: 'Australian Dollar', priority: false },
];

export const CURRENCY_MAP = Object.fromEntries(CURRENCIES.map(c => [c.code, c]));

// Default USD reference rates used to seed initial matrix
export const DEFAULT_CURRENCY_RATES = {
  USD: 1,
  INR: 84,
  MYR: 4.45,
  THB: 34.5,
  EUR: 0.92,
  GBP: 0.79,
  SGD: 1.34,
  AED: 3.67,
  AUD: 1.53,
};

function roundRate(val) {
  if (!Number.isFinite(val) || val <= 0) return 1;
  return Number(val.toPrecision(6));
}

export function buildMatrixFromUsdRates(usdRates = DEFAULT_CURRENCY_RATES) {
  const matrix = {};
  BASE_CURRENCIES.forEach(base => {
    matrix[base] = {};
    const basePerUsd = usdRates[base] || DEFAULT_CURRENCY_RATES[base] || 1;
    CURRENCIES.forEach(target => {
      if (target.code === base) {
        matrix[base][target.code] = 1;
      } else {
        const targetPerUsd = usdRates[target.code] || DEFAULT_CURRENCY_RATES[target.code] || 1;
        matrix[base][target.code] = roundRate(targetPerUsd / basePerUsd);
      }
    });
  });
  return matrix;
}

export const DEFAULT_CURRENCY_MATRIX = buildMatrixFromUsdRates(DEFAULT_CURRENCY_RATES);

const MATRIX_STORAGE_KEY = 'plantrip_currency_matrix_v2';
const LEGACY_RATES_STORAGE_KEY = 'plantrip_currency_rates_v1';
const USER_CURRENCY_STORAGE_KEY = 'plantrip_user_currency_v1';
const RATES_EVENT = 'plantrip_currency_rates_changed';

export function normalizeMatrix(input = {}) {
  const normalized = {};
  BASE_CURRENCIES.forEach(base => {
    const defaultRow = DEFAULT_CURRENCY_MATRIX[base] || {};
    const srcRow = input[base] || {};
    normalized[base] = {};
    CURRENCIES.forEach(target => {
      if (target.code === base) {
        normalized[base][target.code] = 1;
      } else {
        const val = parseFloat(srcRow[target.code]);
        normalized[base][target.code] = Number.isFinite(val) && val > 0 ? val : (defaultRow[target.code] || 1);
      }
    });
  });
  return normalized;
}

export function loadStoredMatrix() {
  try {
    const rawMatrix = localStorage.getItem(MATRIX_STORAGE_KEY);
    if (rawMatrix) {
      return normalizeMatrix(JSON.parse(rawMatrix));
    }
    // Migrate legacy single-USD rates if present
    const rawLegacy = localStorage.getItem(LEGACY_RATES_STORAGE_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy);
      return buildMatrixFromUsdRates({ ...DEFAULT_CURRENCY_RATES, ...parsedLegacy, USD: 1 });
    }
    return normalizeMatrix(DEFAULT_CURRENCY_MATRIX);
  } catch {
    return normalizeMatrix(DEFAULT_CURRENCY_MATRIX);
  }
}

export function saveStoredMatrix(matrix) {
  const normalized = normalizeMatrix(matrix);
  localStorage.setItem(MATRIX_STORAGE_KEY, JSON.stringify(normalized));
  window.dispatchEvent(new CustomEvent(RATES_EVENT, { detail: normalized }));
  return normalized;
}

/**
 * Maps a country name/slug to its default base currency.
 */
export function getCountryDefaultCurrency(countryNameOrSlug = '') {
  const key = String(countryNameOrSlug).toLowerCase().trim();
  if (key.includes('thailand')) return 'THB';
  if (key.includes('malaysia')) return 'MYR';
  if (key.includes('india')) return 'INR';
  return 'USD';
}

/**
 * Parses numeric amount and optional currency code from a raw price value
 * (e.g. 120, "120", "USD 99", "RM 1,200", "₹4,500", "฿ 2,500", "$45").
 */
export function parsePriceValue(rawPrice, fallbackCurrency = 'USD') {
  if (typeof rawPrice === 'number') {
    return { amount: Number.isFinite(rawPrice) ? rawPrice : 0, currency: fallbackCurrency || 'USD' };
  }
  const str = String(rawPrice ?? '').trim();
  if (!str) return { amount: 0, currency: fallbackCurrency || 'USD' };

  let detectedCurrency = fallbackCurrency || 'USD';
  if (/\bRM\b|\bMYR\b/i.test(str)) detectedCurrency = 'MYR';
  else if (/฿|\bTHB\b/i.test(str)) detectedCurrency = 'THB';
  else if (/₹|\bINR\b/i.test(str)) detectedCurrency = 'INR';
  else if (/€|\bEUR\b/i.test(str)) detectedCurrency = 'EUR';
  else if (/£|\bGBP\b/i.test(str)) detectedCurrency = 'GBP';
  else if (/S\$|\bSGD\b/i.test(str)) detectedCurrency = 'SGD';
  else if (/A\$|\bAUD\b/i.test(str)) detectedCurrency = 'AUD';
  else if (/\bAED\b/i.test(str)) detectedCurrency = 'AED';
  else if (/\$|\bUSD\b/i.test(str)) detectedCurrency = 'USD';

  const numeric = parseFloat(str.replace(/[^0-9.]/g, ''));
  return {
    amount: Number.isFinite(numeric) ? numeric : 0,
    currency: detectedCurrency,
  };
}

export function convertCurrencyAmount(
  amount,
  fromCurrency = 'USD',
  toCurrency = 'USD',
  matrix = DEFAULT_CURRENCY_MATRIX
) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  const from = (fromCurrency || 'USD').toUpperCase();
  const to = (toCurrency || 'USD').toUpperCase();
  if (from === to) return num;

  let converted;
  // Direct lookup if `from` is one of our configured base currencies (THB, MYR, INR, USD)
  if (matrix?.[from]?.[to]) {
    converted = num * matrix[from][to];
  } else if (matrix?.USD?.[from] && matrix?.USD?.[to]) {
    // Fallback cross-rate via USD if an uncommon source currency is used
    converted = (num / matrix.USD[from]) * matrix.USD[to];
  } else {
    const fromUsd = DEFAULT_CURRENCY_RATES[from] || 1;
    const toUsd = DEFAULT_CURRENCY_RATES[to] || 1;
    converted = (num / fromUsd) * toUsd;
  }

  if (to === 'INR' || to === 'THB') {
    return Math.round(converted);
  }
  return Math.round(converted * 100) / 100;
}

export function formatCurrencyAmount(amount, currency = 'USD') {
  const code = (currency || 'USD').toUpperCase();
  const info = CURRENCY_MAP[code];
  const symbol = info ? info.symbol : code;
  const num = Number(amount) || 0;
  const isWhole = Math.abs(num - Math.round(num)) < 0.005;
  const formatted = num.toLocaleString(undefined, {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  });
  return code === 'AED' ? `${formatted} AED` : `${symbol}${formatted}`;
}

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const [ratesMatrix, setRatesMatrix] = useState(loadStoredMatrix);
  const [currency, setCurrencyState] = useState(() => {
    const saved = localStorage.getItem(USER_CURRENCY_STORAGE_KEY);
    return saved && CURRENCY_MAP[saved] ? saved : 'USD';
  });

  const setCurrency = useCallback((nextCode) => {
    const code = (nextCode || 'USD').toUpperCase();
    if (!CURRENCY_MAP[code]) return;
    localStorage.setItem(USER_CURRENCY_STORAGE_KEY, code);
    setCurrencyState(code);
  }, []);

  const updateRatesMatrix = useCallback((nextMatrix) => {
    const saved = saveStoredMatrix(nextMatrix);
    setRatesMatrix(saved);
    return saved;
  }, []);

  useEffect(() => {
    const onRatesChanged = (e) => {
      if (e.detail) setRatesMatrix(e.detail);
      else setRatesMatrix(loadStoredMatrix());
    };
    const onStorage = (e) => {
      if (e.key === MATRIX_STORAGE_KEY) setRatesMatrix(loadStoredMatrix());
      if (e.key === USER_CURRENCY_STORAGE_KEY && e.newValue && CURRENCY_MAP[e.newValue]) {
        setCurrencyState(e.newValue);
      }
    };
    window.addEventListener(RATES_EVENT, onRatesChanged);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(RATES_EVENT, onRatesChanged);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const convert = useCallback(
    (rawPrice, fromCurrency = 'USD', toCurrency = currency) => {
      const parsed = parsePriceValue(rawPrice, fromCurrency);
      return convertCurrencyAmount(parsed.amount, parsed.currency, toCurrency, ratesMatrix);
    },
    [currency, ratesMatrix]
  );

  const formatPrice = useCallback(
    (rawPrice, fromCurrency = 'USD', toCurrency = currency) => {
      const converted = convert(rawPrice, fromCurrency, toCurrency);
      return formatCurrencyAmount(converted, toCurrency);
    },
    [convert, currency]
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        ratesMatrix,
        updateRatesMatrix,
        convert,
        formatPrice,
        formatAmount: (amt, code = currency) => formatCurrencyAmount(amt, code),
        currencies: CURRENCIES,
        baseCurrencies: BASE_CURRENCIES,
        priorityCurrencies: PRIORITY_CURRENCIES,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return ctx;
}
