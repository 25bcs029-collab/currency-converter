// currencies.js  –  the list of currencies the app knows about
// All the JS files are normal scripts loaded with <script> tags, so they
// share one global space: anything defined here can be used in the files
// that are loaded AFTER this one.
//
// Each currency has:
//   code     – the 3-letter ISO code (USD, INR ...)
//   name     – the full name shown in the dropdown
//   country  – the country (so you can also search for "India" or "Japan")
//   symbol   – short symbol shown in the round badge
//   locale   – tells Intl.NumberFormat how to write numbers
//              (for example "en-IN" groups like 1,23,456.78)
//   decimals – digits after the point (Japanese Yen 0, Kuwaiti Dinar 3)

const CURRENCIES = [
  { code: "USD", name: "US Dollar", country: "United States", symbol: "$", locale: "en-US", decimals: 2 },
  { code: "EUR", name: "Euro", country: "Eurozone", symbol: "€", locale: "en-IE", decimals: 2 },
  { code: "GBP", name: "British Pound", country: "United Kingdom", symbol: "£", locale: "en-GB", decimals: 2 },
  { code: "INR", name: "Indian Rupee", country: "India", symbol: "₹", locale: "en-IN", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", country: "Japan", symbol: "¥", locale: "en-US", decimals: 0 },
  { code: "CNY", name: "Chinese Yuan", country: "China", symbol: "CN¥", locale: "zh-CN", decimals: 2 },
  { code: "AUD", name: "Australian Dollar", country: "Australia", symbol: "A$", locale: "en-AU", decimals: 2 },
  { code: "CAD", name: "Canadian Dollar", country: "Canada", symbol: "C$", locale: "en-CA", decimals: 2 },
  { code: "CHF", name: "Swiss Franc", country: "Switzerland", symbol: "CHF", locale: "de-CH", decimals: 2 },
  { code: "SGD", name: "Singapore Dollar", country: "Singapore", symbol: "S$", locale: "en-SG", decimals: 2 },
  { code: "HKD", name: "Hong Kong Dollar", country: "Hong Kong", symbol: "HK$", locale: "en-HK", decimals: 2 },
  { code: "NZD", name: "New Zealand Dollar", country: "New Zealand", symbol: "NZ$", locale: "en-NZ", decimals: 2 },
  { code: "KRW", name: "South Korean Won", country: "South Korea", symbol: "₩", locale: "ko-KR", decimals: 0 },
  { code: "SEK", name: "Swedish Krona", country: "Sweden", symbol: "kr", locale: "sv-SE", decimals: 2 },
  { code: "NOK", name: "Norwegian Krone", country: "Norway", symbol: "kr", locale: "nb-NO", decimals: 2 },
  { code: "DKK", name: "Danish Krone", country: "Denmark", symbol: "kr", locale: "da-DK", decimals: 2 },
  { code: "PLN", name: "Polish Zloty", country: "Poland", symbol: "zł", locale: "pl-PL", decimals: 2 },
  { code: "CZK", name: "Czech Koruna", country: "Czech Republic", symbol: "Kč", locale: "cs-CZ", decimals: 2 },
  { code: "HUF", name: "Hungarian Forint", country: "Hungary", symbol: "Ft", locale: "hu-HU", decimals: 2 },
  { code: "TRY", name: "Turkish Lira", country: "Turkey", symbol: "₺", locale: "tr-TR", decimals: 2 },
  { code: "RUB", name: "Russian Ruble", country: "Russia", symbol: "₽", locale: "ru-RU", decimals: 2 },
  { code: "BRL", name: "Brazilian Real", country: "Brazil", symbol: "R$", locale: "pt-BR", decimals: 2 },
  { code: "MXN", name: "Mexican Peso", country: "Mexico", symbol: "MX$", locale: "es-MX", decimals: 2 },
  { code: "ZAR", name: "South African Rand", country: "South Africa", symbol: "R", locale: "en-ZA", decimals: 2 },
  { code: "AED", name: "UAE Dirham", country: "United Arab Emirates", symbol: "AED", locale: "en-AE", decimals: 2 },
  { code: "SAR", name: "Saudi Riyal", country: "Saudi Arabia", symbol: "SAR", locale: "en-US", decimals: 2 },
  { code: "QAR", name: "Qatari Riyal", country: "Qatar", symbol: "QAR", locale: "en-US", decimals: 2 },
  { code: "KWD", name: "Kuwaiti Dinar", country: "Kuwait", symbol: "KWD", locale: "en-US", decimals: 3 },
  { code: "BHD", name: "Bahraini Dinar", country: "Bahrain", symbol: "BHD", locale: "en-US", decimals: 3 },
  { code: "OMR", name: "Omani Rial", country: "Oman", symbol: "OMR", locale: "en-US", decimals: 3 },
  { code: "ILS", name: "Israeli Shekel", country: "Israel", symbol: "₪", locale: "en-IL", decimals: 2 },
  { code: "THB", name: "Thai Baht", country: "Thailand", symbol: "฿", locale: "th-TH", decimals: 2 },
  { code: "MYR", name: "Malaysian Ringgit", country: "Malaysia", symbol: "RM", locale: "ms-MY", decimals: 2 },
  { code: "IDR", name: "Indonesian Rupiah", country: "Indonesia", symbol: "Rp", locale: "id-ID", decimals: 0 },
  { code: "PHP", name: "Philippine Peso", country: "Philippines", symbol: "₱", locale: "en-PH", decimals: 2 },
  { code: "VND", name: "Vietnamese Dong", country: "Vietnam", symbol: "₫", locale: "vi-VN", decimals: 0 },
  { code: "PKR", name: "Pakistani Rupee", country: "Pakistan", symbol: "Rs", locale: "en-IN", decimals: 2 },
  { code: "BDT", name: "Bangladeshi Taka", country: "Bangladesh", symbol: "৳", locale: "en-IN", decimals: 2 },
  { code: "LKR", name: "Sri Lankan Rupee", country: "Sri Lanka", symbol: "Rs", locale: "en-IN", decimals: 2 },
  { code: "NPR", name: "Nepalese Rupee", country: "Nepal", symbol: "Rs", locale: "en-IN", decimals: 2 },
  { code: "EGP", name: "Egyptian Pound", country: "Egypt", symbol: "E£", locale: "en-EG", decimals: 2 },
  { code: "NGN", name: "Nigerian Naira", country: "Nigeria", symbol: "₦", locale: "en-NG", decimals: 2 },
  { code: "KES", name: "Kenyan Shilling", country: "Kenya", symbol: "KSh", locale: "en-KE", decimals: 2 },
];

// Look up one currency object by its code, e.g. byCode("INR")
function byCode(code) {
  return CURRENCIES.find((currency) => currency.code === code);
}

// MANUAL_RATES – a built-in backup table.
// Only used when the internet is off AND nothing has ever been saved.
// Each number means "how many units you get for 1 US Dollar".
// They are APPROXIMATE sample values.
const MANUAL_RATES = {
  USD: 1,     EUR: 0.86,  GBP: 0.75,  INR: 90,    JPY: 155,   CNY: 7.1,
  AUD: 1.52,  CAD: 1.39,  CHF: 0.80,  SGD: 1.30,  HKD: 7.8,   NZD: 1.75,
  KRW: 1450,  SEK: 9.4,   NOK: 10.1,  DKK: 6.4,   PLN: 3.65,  CZK: 21,
  HUF: 335,   TRY: 42,    RUB: 80,    BRL: 5.4,   MXN: 18.3,  ZAR: 17.2,
  AED: 3.6725, SAR: 3.75, QAR: 3.64,  KWD: 0.307, BHD: 0.376, OMR: 0.385,
  ILS: 3.2,   THB: 32,    MYR: 4.1,   IDR: 16600, PHP: 58.5,  VND: 26000,
  PKR: 280,   BDT: 122,   LKR: 305,   NPR: 144,   EGP: 47.5,  NGN: 1450,
  KES: 129,
};
