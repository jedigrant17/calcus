// ===================== TABS =====================
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
  });
});

// ===================== CALCULATOR =====================
const expressionEl = document.getElementById('expression');
const resultEl = document.getElementById('result');

let current = '0';
let previous = '';
let operation = null;
let resetNext = false;
let memory = 0;

function formatNum(n) {
  if (n === 'Error' || n === 'Infinity' || n === '-Infinity') return n;
  const parts = n.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

function updateDisplay() {
  const raw = current.length > 14 ? parseFloat(current).toExponential(6) : current;
  resultEl.textContent = formatNum(raw);
}

function inputDigit(digit) {
  if (resetNext) {
    current = '';
    resetNext = false;
  }
  if (digit === '.' && current.includes('.')) return;
  if (current === '0' && digit !== '.') current = '';
  current += digit;
  updateDisplay();
}

function handleOperator(op) {
  const num = parseFloat(current);
  if (operation && !resetNext) {
    compute();
  } else {
    previous = current;
  }
  operation = op;
  resetNext = true;
  expressionEl.textContent = `${previous} ${opSymbol(op)}`;
}

function opSymbol(op) {
  return { add: '+', subtract: '−', multiply: '×', divide: '÷' }[op] || op;
}

function compute() {
  const prev = parseFloat(previous);
  const curr = parseFloat(current);
  if (isNaN(prev) || isNaN(curr)) return;
  let result;
  switch (operation) {
    case 'add': result = prev + curr; break;
    case 'subtract': result = prev - curr; break;
    case 'multiply': result = prev * curr; break;
    case 'divide': result = curr === 0 ? 'Error' : prev / curr; break;
    default: return;
  }
  const expr = `${previous} ${opSymbol(operation)} ${current}`;
  expressionEl.textContent = `${expr} =`;
  current = typeof result === 'number' ? parseFloat(result.toFixed(10)).toString() : result;
  operation = null;
  previous = '';
  resetNext = true;
  updateDisplay();
  if (current !== 'Error') saveCalcHistory(expr, current);
}

function handleEquals() {
  if (operation) {
    compute();
  } else if (previous) {
    expressionEl.textContent = `${previous} =`;
  }
}

document.querySelectorAll('#calculator .btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action;
    if (!isNaN(action) || action === 'decimal') {
      inputDigit(action === 'decimal' ? '.' : action);
    } else if (['add', 'subtract', 'multiply', 'divide'].includes(action)) {
      handleOperator(action);
    } else if (action === 'equals') {
      handleEquals();
    } else if (action === 'clear') {
      current = '0';
      previous = '';
      operation = null;
      resetNext = false;
      expressionEl.textContent = '';
      updateDisplay();
    } else if (action === 'backspace') {
      if (resetNext) return;
      current = current.length > 1 ? current.slice(0, -1) : '0';
      updateDisplay();
    } else if (action === 'negate') {
      if (current !== '0') {
        current = current.startsWith('-') ? current.slice(1) : '-' + current;
        updateDisplay();
      }
    } else if (action === 'percent') {
      current = parseFloat(current / 100).toString();
      updateDisplay();
    } else if (action === 'mc') {
      memory = 0;
    } else if (action === 'mr') {
      current = memory.toString();
      resetNext = true;
      updateDisplay();
    } else if (action === 'mplus') {
      memory += parseFloat(current) || 0;
    } else if (action === 'mminus') {
      memory -= parseFloat(current) || 0;
    }
  });
});

// Keyboard support
document.addEventListener('keydown', e => {
  if (document.getElementById('fromValue') === document.activeElement) return;
  const key = e.key;
  if (/\d/.test(key)) {
    document.querySelector(`[data-action="${key}"]`)?.click();
  } else if (key === '.') {
    document.querySelector('[data-action="decimal"]')?.click();
  } else if (key === '+') {
    document.querySelector('[data-action="add"]')?.click();
  } else if (key === '-') {
    document.querySelector('[data-action="subtract"]')?.click();
  } else if (key === '*') {
    document.querySelector('[data-action="multiply"]')?.click();
  } else if (key === '/') {
    e.preventDefault();
    document.querySelector('[data-action="divide"]')?.click();
  } else if (key === 'Enter' || key === '=') {
    document.querySelector('[data-action="equals"]')?.click();
  } else if (key === 'Backspace') {
    document.querySelector('[data-action="backspace"]')?.click();
  } else if (key === 'Escape') {
    document.querySelector('[data-action="clear"]')?.click();
  }
});

// ===================== HISTORY =====================
const MAX_HISTORY = 50;
let calcHistory = JSON.parse(localStorage.getItem('calcHistory') || '[]');
let convHistory = JSON.parse(localStorage.getItem('convHistory') || '[]');

function saveCalcHistory(expression, result) {
  calcHistory.unshift({ expression, result, timestamp: Date.now() });
  if (calcHistory.length > MAX_HISTORY) calcHistory.pop();
  localStorage.setItem('calcHistory', JSON.stringify(calcHistory));
  renderCalcHistory();
}

function saveConvHistory(category, fromVal, fromUnit, toVal, toUnit) {
  if (_loadingHistory) return;
  convHistory.unshift({ category, fromVal, fromUnit, toVal, toUnit, timestamp: Date.now() });
  if (convHistory.length > MAX_HISTORY) convHistory.pop();
  localStorage.setItem('convHistory', JSON.stringify(convHistory));
  renderConvHistory();
}

function renderCalcHistory() {
  const list = document.getElementById('calcHistoryList');
  const header = list.closest('.history-panel').querySelector('.clear-history');
  if (!calcHistory.length) {
    list.innerHTML = '<div class="history-empty">No calculations yet</div>';
    header.classList.add('hidden');
    return;
  }
  header.classList.remove('hidden');
  list.innerHTML = calcHistory.map((item, i) =>
    `<div class="history-item" data-index="${i}" data-type="calc">
      <span class="h-expr">${escapeHtml(item.expression)}</span>
      <span class="h-result">${escapeHtml(item.result)}</span>
    </div>`
  ).join('');
  list.querySelectorAll('.history-item').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.index);
      const item = calcHistory[idx];
      if (item) {
        current = item.result;
        previous = '';
        operation = null;
        resetNext = true;
        expressionEl.textContent = '';
        updateDisplay();
        document.querySelector('[data-tab="calculator"]').click();
      }
    });
  });
}

function renderConvHistory() {
  const list = document.getElementById('convHistoryList');
  const header = list.closest('.history-panel').querySelector('.clear-history');
  if (!convHistory.length) {
    list.innerHTML = '<div class="history-empty">No conversions yet</div>';
    header.classList.add('hidden');
    return;
  }
  header.classList.remove('hidden');
  list.innerHTML = convHistory.map((item, i) =>
    `<div class="history-item" data-index="${i}" data-type="conv">
      <span class="h-conv-label">${item.category}</span>
      <span class="h-conv-detail">${escapeHtml(item.fromVal)} ${item.fromUnit} →</span>
      <span class="h-conv-result">${escapeHtml(item.toVal)} ${item.toUnit}</span>
    </div>`
  ).join('');
  list.querySelectorAll('.history-item').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.index);
      const item = convHistory[idx];
      if (item) {
        _loadingHistory = true;
        categoryEl.value = item.category;
        populateUnits();
        setTimeout(() => {
          fromUnitEl.value = item.fromUnit;
          toUnitEl.value = item.toUnit;
          fromValueEl.value = item.fromVal;
          convert();
          _loadingHistory = false;
          document.querySelector('[data-tab="converter"]').click();
        }, 0);
      }
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function clearCalcHistory() {
  calcHistory = [];
  localStorage.removeItem('calcHistory');
  renderCalcHistory();
}

function clearConvHistory() {
  convHistory = [];
  localStorage.removeItem('convHistory');
  renderConvHistory();
}

document.querySelectorAll('.history-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const panel = document.getElementById(btn.dataset.panel + 'HistoryPanel');
    panel.classList.toggle('open');
  });
});

document.querySelectorAll('.clear-history').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.target === 'calc') clearCalcHistory();
    else clearConvHistory();
  });
});

let _loadingHistory = false;

// ===================== CONVERTER =====================
const units = {
  length: {
    meter: 1,
    kilometer: 1000,
    centimeter: 0.01,
    millimeter: 0.001,
    inch: 0.0254,
    foot: 0.3048,
    yard: 0.9144,
    mile: 1609.344
  },
  weight: {
    kilogram: 1,
    gram: 0.001,
    milligram: 0.000001,
    pound: 0.453592,
    ounce: 0.0283495,
    ton: 1000
  },
  temperature: {
    celsius: 'Celsius',
    fahrenheit: 'Fahrenheit',
    kelvin: 'Kelvin'
  },
  volume: {
    liter: 1,
    milliliter: 0.001,
    gallon: 3.78541,
    quart: 0.946353,
    pint: 0.473176,
    cup: 0.236588,
    fluid_ounce: 0.0295735,
    cubic_meter: 1000,
    cubic_foot: 28.3168
  },
  area: {
    square_meter: 1,
    square_kilometer: 1000000,
    square_foot: 0.092903,
    square_inch: 0.00064516,
    acre: 4046.86,
    hectare: 10000,
    square_mile: 2589988.11
  }
};

const fallbackRates = {
  USD: 1, EUR: 0.92, GBP: 0.79, JPY: 149.5, CNY: 7.24, INR: 83.5,
  CAD: 1.36, AUD: 1.54, CHF: 0.88, KRW: 1320, SEK: 10.45, NOK: 10.65,
  DKK: 6.85, NZD: 1.65, MXN: 17.2, SGD: 1.34, HKD: 7.82, TRY: 30.5,
  BRL: 4.95, ZAR: 18.5, RUB: 92.5, PLN: 4.02, THB: 35.5, IDR: 15600,
  MYR: 4.72, PHP: 56.2, CZK: 22.8, HUF: 362, ILS: 3.68, ISK: 138,
  RON: 4.57,
  AED: 3.67, AFN: 71.5, ALL: 94.5, AMD: 390, ANG: 1.80, AOA: 830,
  ARS: 825, AWG: 1.80, AZN: 1.70, BAM: 1.80, BBD: 2.00, BDT: 109.5,
  BGN: 1.80, BHD: 0.376, BIF: 2850, BMD: 1.00, BND: 1.34, BOB: 6.90,
  BSD: 1.00, BTN: 83.5, BWP: 13.5, BYN: 3.20, BZD: 2.00, CDF: 2500,
  CLP: 910, COP: 3950, CRC: 540, CUP: 24.0, CVE: 102, DJF: 178,
  DOP: 56.5, DZD: 135, EGP: 30.9, ERN: 15.0, ETB: 55.8, FJD: 2.25,
  FKP: 0.79, GEL: 2.65, GHS: 12.3, GIP: 0.79, GMD: 65.5, GNF: 8600,
  GTQ: 7.75, GYD: 209, HNL: 24.6, HTG: 132, JMD: 155, JOD: 0.709,
  KES: 148, KGS: 89.0, KHR: 4100, KMF: 455, KWD: 0.308, KYD: 0.833,
  KZT: 450, LAK: 20600, LBP: 15000, LKR: 310, LRD: 185, LSL: 18.5,
  LYD: 4.80, MAD: 10.1, MDL: 17.8, MGA: 4500, MKD: 57.0, MMK: 2100,
  MNT: 3400, MOP: 8.04, MRU: 39.5, MUR: 44.0, MVR: 15.4, MWK: 1690,
  MZN: 63.5, NAD: 18.5, NGN: 850, NIO: 36.5, NPR: 133, OMR: 0.385,
  PAB: 1.00, PEN: 3.75, PGK: 3.65, PKR: 278, PYG: 7300, QAR: 3.64,
  RSD: 108, RWF: 1280, SAR: 3.75, SBD: 8.40, SCR: 13.2, SDG: 600,
  SHP: 0.79, SLL: 21000, SOS: 570, SRD: 29.0, SSP: 130, STN: 22.5,
  SVC: 8.75, SYP: 13000, SZL: 18.5, TJS: 10.9, TMT: 3.50, TND: 3.12,
  TOP: 2.35, TTD: 6.78, TWD: 31.5, TZS: 2480, UAH: 37.5, UGX: 3800,
  UYU: 38.5, UZS: 12500, VES: 35.0, VND: 24500, VUV: 120, WST: 2.70,
  XAF: 605, XCD: 2.70, XOF: 605, XPF: 110, YER: 250, ZMW: 20.5, ZWL: 322,
  IQD: 1310, IRR: 42000, KPW: 900, SLE: 22.5, XAG: 0.013, XAU: 0.00054, XDR: 0.75, XPD: 0.00035, XPT: 0.00032
};

const currencySymbols = {
  USD: '$', EUR: '€', GBP: '£', JPY: '¥', CNY: '¥', INR: '₹',
  CAD: 'C$', AUD: 'A$', CHF: 'Fr', KRW: '₩', SEK: 'kr', NOK: 'kr',
  DKK: 'kr', NZD: 'NZ$', MXN: 'Mex$', SGD: 'S$', HKD: 'HK$',
  TRY: '₺', BRL: 'R$', ZAR: 'R', RUB: '₽', PLN: 'zł', THB: '฿',
  IDR: 'Rp', MYR: 'RM', PHP: '₱', CZK: 'Kč', HUF: 'Ft', ILS: '₪',
  ISK: 'kr', RON: 'lei',
  AED: 'د.إ', AFN: '؋', ALL: 'L', AMD: '֏', ANG: 'ƒ', AOA: 'Kz',
  ARS: '$', AWG: 'ƒ', AZN: '₼', BAM: 'KM', BBD: '$', BDT: '৳',
  BGN: 'лв', BHD: '.د.ب', BIF: 'FBu', BMD: '$', BND: '$', BOB: 'Bs.',
  BSD: '$', BTN: 'Nu.', BWP: 'P', BYN: 'Br', BZD: '$', CDF: 'FC',
  CLP: '$', COP: '$', CRC: '₡', CUP: '$', CVE: '$', DJF: 'Fdj',
  DOP: '$', DZD: 'د.ج', EGP: '£', ERN: 'Nfk', ETB: 'Br', FJD: '$',
  FKP: '£', GEL: '₾', GHS: '₵', GIP: '£', GMD: 'D', GNF: 'FG',
  GTQ: 'Q', GYD: '$', HNL: 'L', HTG: 'G', JMD: '$', JOD: 'د.ا',
  KES: 'KSh', KGS: 'с', KHR: '៛', KMF: 'CF', KWD: 'د.ك', KYD: '$',
  KZT: '₸', LAK: '₭', LBP: 'ل.ل', LKR: 'Rs', LRD: '$', LSL: 'L',
  LYD: 'ل.د', MAD: 'د.م.', MDL: 'L', MGA: 'Ar', MKD: 'ден', MMK: 'K',
  MNT: '₮', MOP: 'MOP$', MRU: 'UM', MUR: '₨', MVR: '.ރ', MWK: 'MK',
  MZN: 'MT', NAD: '$', NGN: '₦', NIO: 'C$', NPR: 'Rs', OMR: 'ر.ع.',
  PAB: 'B/.', PEN: 'S/', PGK: 'K', PKR: 'Rs', PYG: '₲', QAR: 'ر.ق',
  RSD: 'дин', RWF: 'FRw', SAR: '﷼', SBD: '$', SCR: 'SR', SDG: 'ج.س.',
  SHP: '£', SLL: 'Le', SOS: 'S', SRD: '$', SSP: '£', STN: 'Db',
  SVC: '$', SYP: '£', SZL: 'L', TJS: 'ЅМ', TMT: 'T', TND: 'د.ت',
  TOP: 'T$', TTD: '$', TWD: 'NT$', TZS: 'TSh', UAH: '₴', UGX: 'USh',
  UYU: '$U', UZS: 'сўм', VES: 'Bs.', VND: '₫', VUV: 'VT', WST: 'WS$',
  XAF: 'FCFA', XCD: '$', XOF: 'CFA', XPF: '₣', YER: '﷼', ZMW: 'ZK',
  ZWL: 'Z$', IQD: 'ع.د', IRR: '﷼', KPW: '₩', SLE: 'Le', XAG: 'Ag',
  XAU: 'Au', XDR: 'SDR', XPD: 'Pd', XPT: 'Pt'
};

const flagOverrides = {
  EUR: 'EU', GBP: 'GB', XPF: 'PF',
  XCD: 'AG', XAF: 'CM', XOF: 'SN',
  XAU: null, XAG: null, XPT: null, XPD: null, XDR: null
};

function codeToFlag(code) {
  const country = flagOverrides[code];
  if (country === null) return '';
  const cc = country || code.slice(0, 2);
  if (!/^[A-Z]{2}$/.test(cc)) return '';
  return String.fromCodePoint(...cc.split('').map(c => 0x1F1E6 + c.charCodeAt(0) - 65));
}

let exchangeRates = { ...fallbackRates };
let ratesLastUpdated = null;
let ratesStatus = 'fallback';

async function fetchRates() {
  const now = Date.now();
  if (ratesLastUpdated && now - ratesLastUpdated < 300000) return;
  const rateInfo = document.getElementById('rateInfo');
  rateInfo.classList.remove('hidden', 'error');
  rateInfo.classList.add('loading');
  rateInfo.textContent = 'Fetching live rates';
  try {
    const res = await fetch('https://api.frankfurter.app/latest?from=USD');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    Object.assign(exchangeRates, data.rates, { USD: 1 });
    ratesLastUpdated = now;
    ratesStatus = 'live';
    rateInfo.classList.remove('loading');
    rateInfo.textContent = `Rates updated just now`;
  } catch {
    ratesStatus = 'fallback';
    rateInfo.classList.remove('loading');
    rateInfo.classList.add('error');
    rateInfo.innerHTML = 'Using approximate rates <button class="refresh-btn" id="retryRates">Retry</button>';
    document.getElementById('retryRates')?.addEventListener('click', fetchRates);
  }
}

units.currency = { ...fallbackRates };

const unitLabels = {
  meter: 'Meter', kilometer: 'Kilometer', centimeter: 'Centimeter',
  millimeter: 'Millimeter', inch: 'Inch', foot: 'Foot', yard: 'Yard', mile: 'Mile',
  kilogram: 'Kilogram', gram: 'Gram', milligram: 'Milligram', pound: 'Pound',
  ounce: 'Ounce', ton: 'Ton',
  celsius: '°C', fahrenheit: '°F', kelvin: 'K',
  liter: 'Liter', milliliter: 'Milliliter', gallon: 'Gallon', quart: 'Quart',
  pint: 'Pint', cup: 'Cup', fluid_ounce: 'Fluid Ounce', cubic_meter: 'm³',
  cubic_foot: 'ft³',
  square_meter: 'm²', square_kilometer: 'km²', square_foot: 'ft²',
  square_inch: 'in²', acre: 'Acre', hectare: 'Hectare', square_mile: 'mi²',
  AED: 'AED (د.إ) - UAE Dirham', AFN: 'AFN (؋) - Afghan Afghani',
  ALL: 'ALL (L) - Albanian Lek', AMD: 'AMD (֏) - Armenian Dram',
  ANG: 'ANG (ƒ) - Netherlands Guilder', AOA: 'AOA (Kz) - Angolan Kwanza',
  ARS: 'ARS ($) - Argentine Peso', AUD: 'AUD (A$) - Australian Dollar',
  AWG: 'AWG (ƒ) - Aruban Florin', AZN: 'AZN (₼) - Azerbaijani Manat',
  BAM: 'BAM (KM) - Bosnian Mark', BBD: 'BBD ($) - Barbadian Dollar',
  BDT: 'BDT (৳) - Bangladeshi Taka', BGN: 'BGN (лв) - Bulgarian Lev',
  BHD: 'BHD (.د.ب) - Bahraini Dinar', BIF: 'BIF (FBu) - Burundian Franc',
  BMD: 'BMD ($) - Bermudian Dollar', BND: 'BND ($) - Brunei Dollar',
  BOB: 'BOB (Bs.) - Bolivian Boliviano', BRL: 'BRL (R$) - Brazilian Real',
  BSD: 'BSD ($) - Bahamian Dollar', BTN: 'BTN (Nu.) - Bhutanese Ngultrum',
  BWP: 'BWP (P) - Botswana Pula', BYN: 'BYN (Br) - Belarusian Ruble',
  BZD: 'BZD ($) - Belize Dollar', CAD: 'CAD (C$) - Canadian Dollar',
  CDF: 'CDF (FC) - Congolese Franc', CHF: 'CHF (Fr) - Swiss Franc',
  CLP: 'CLP ($) - Chilean Peso', CNY: 'CNY (¥) - Chinese Yuan',
  COP: 'COP ($) - Colombian Peso', CRC: 'CRC (₡) - Costa Rican Colón',
  CUP: 'CUP ($) - Cuban Peso', CVE: 'CVE ($) - Cape Verdean Escudo',
  CZK: 'CZK (Kč) - Czech Koruna', DJF: 'DJF (Fdj) - Djiboutian Franc',
  DKK: 'DKK (kr) - Danish Krone', DOP: 'DOP ($) - Dominican Peso',
  DZD: 'DZD (د.ج) - Algerian Dinar', EGP: 'EGP (£) - Egyptian Pound',
  ERN: 'ERN (Nfk) - Eritrean Nakfa', ETB: 'ETB (Br) - Ethiopian Birr',
  EUR: 'EUR (€) - Euro', FJD: 'FJD ($) - Fijian Dollar',
  FKP: 'FKP (£) - Falkland Islands Pound', GBP: 'GBP (£) - British Pound',
  GEL: 'GEL (₾) - Georgian Lari', GHS: 'GHS (₵) - Ghanaian Cedi',
  GIP: 'GIP (£) - Gibraltar Pound', GMD: 'GMD (D) - Gambian Dalasi',
  GNF: 'GNF (FG) - Guinean Franc', GTQ: 'GTQ (Q) - Guatemalan Quetzal',
  GYD: 'GYD ($) - Guyanese Dollar', HKD: 'HKD (HK$) - Hong Kong Dollar',
  HNL: 'HNL (L) - Honduran Lempira', HTG: 'HTG (G) - Haitian Gourde',
  HUF: 'HUF (Ft) - Hungarian Forint', IDR: 'IDR (Rp) - Indonesian Rupiah',
  ILS: 'ILS (₪) - Israeli Shekel', INR: 'INR (₹) - Indian Rupee',
  ISK: 'ISK (kr) - Icelandic Króna', JMD: 'JMD ($) - Jamaican Dollar',
  JOD: 'JOD (د.ا) - Jordanian Dinar', JPY: 'JPY (¥) - Japanese Yen',
  KES: 'KES (KSh) - Kenyan Shilling', KGS: 'KGS (с) - Kyrgyzstani Som',
  KHR: 'KHR (៛) - Cambodian Riel', KMF: 'KMF (CF) - Comorian Franc',
  KRW: 'KRW (₩) - South Korean Won', KWD: 'KWD (د.ك) - Kuwaiti Dinar',
  KYD: 'KYD ($) - Cayman Islands Dollar', KZT: 'KZT (₸) - Kazakhstani Tenge',
  LAK: 'LAK (₭) - Lao Kip', LBP: 'LBP (ل.ل) - Lebanese Pound',
  LKR: 'LKR (Rs) - Sri Lankan Rupee', LRD: 'LRD ($) - Liberian Dollar',
  LSL: 'LSL (L) - Lesotho Loti', LYD: 'LYD (ل.د) - Libyan Dinar',
  MAD: 'MAD (د.م.) - Moroccan Dirham', MDL: 'MDL (L) - Moldovan Leu',
  MGA: 'MGA (Ar) - Malagasy Ariary', MKD: 'MKD (ден) - Macedonian Denar',
  MMK: 'MMK (K) - Myanmar Kyat', MNT: 'MNT (₮) - Mongolian Tögrög',
  MOP: 'MOP (MOP$) - Macanese Pataca', MRU: 'MRU (UM) - Mauritanian Ouguiya',
  MUR: 'MUR (₨) - Mauritian Rupee', MVR: 'MVR (.ރ) - Maldivian Rufiyaa',
  MWK: 'MWK (MK) - Malawian Kwacha', MXN: 'MXN (Mex$) - Mexican Peso',
  MYR: 'MYR (RM) - Malaysian Ringgit', MZN: 'MZN (MT) - Mozambican Metical',
  NAD: 'NAD ($) - Namibian Dollar', NGN: 'NGN (₦) - Nigerian Naira',
  NIO: 'NIO (C$) - Nicaraguan Córdoba', NOK: 'NOK (kr) - Norwegian Krone',
  NPR: 'NPR (Rs) - Nepalese Rupee', NZD: 'NZD (NZ$) - New Zealand Dollar',
  OMR: 'OMR (ر.ع.) - Omani Rial', PAB: 'PAB (B/.) - Panamanian Balboa',
  PEN: 'PEN (S/) - Peruvian Sol', PGK: 'PGK (K) - Papua New Guinean Kina',
  PHP: 'PHP (₱) - Philippine Peso', PKR: 'PKR (Rs) - Pakistani Rupee',
  PLN: 'PLN (zł) - Polish Zloty', PYG: 'PYG (₲) - Paraguayan Guaraní',
  QAR: 'QAR (ر.ق) - Qatari Riyal', RON: 'RON (lei) - Romanian Leu',
  RSD: 'RSD (дин) - Serbian Dinar', RUB: 'RUB (₽) - Russian Ruble',
  RWF: 'RWF (FRw) - Rwandan Franc', SAR: 'SAR (﷼) - Saudi Riyal',
  SBD: 'SBD ($) - Solomon Islands Dollar', SCR: 'SCR (SR) - Seychellois Rupee',
  SDG: 'SDG (ج.س.) - Sudanese Pound', SEK: 'SEK (kr) - Swedish Krona',
  SGD: 'SGD (S$) - Singapore Dollar', SHP: 'SHP (£) - Saint Helena Pound',
  SLL: 'SLL (Le) - Sierra Leonean Leone', SOS: 'SOS (S) - Somali Shilling',
  SRD: 'SRD ($) - Surinamese Dollar', SSP: 'SSP (£) - South Sudanese Pound',
  STN: 'STN (Db) - São Tomé Dobra', SVC: 'SVC ($) - Salvadoran Colón',
  SYP: 'SYP (£) - Syrian Pound', SZL: 'SZL (L) - Swazi Lilangeni',
  THB: 'THB (฿) - Thai Baht', TJS: 'TJS (ЅМ) - Tajikistani Somoni',
  TMT: 'TMT (T) - Turkmenistani Manat', TND: 'TND (د.ت) - Tunisian Dinar',
  TOP: 'TOP (T$) - Tongan Paʻanga', TRY: 'TRY (₺) - Turkish Lira',
  TTD: 'TTD ($) - Trinidad & Tobago Dollar', TWD: 'TWD (NT$) - New Taiwan Dollar',
  TZS: 'TZS (TSh) - Tanzanian Shilling', UAH: 'UAH (₴) - Ukrainian Hryvnia',
  UGX: 'UGX (USh) - Ugandan Shilling', USD: 'USD ($) - US Dollar',
  UYU: 'UYU ($U) - Uruguayan Peso', UZS: 'UZS (сўм) - Uzbekistani Som',
  VES: 'VES (Bs.) - Venezuelan Bolívar', VND: 'VND (₫) - Vietnamese Đồng',
  VUV: 'VUV (VT) - Vanuatu Vatu', WST: 'WST (WS$) - Samoan Tālā',
  XAF: 'XAF (FCFA) - Central African CFA', XCD: 'XCD ($) - East Caribbean Dollar',
  XOF: 'XOF (CFA) - West African CFA', XPF: 'XPF (₣) - CFP Franc',
  YER: 'YER (﷼) - Yemeni Rial', ZAR: 'ZAR (R) - South African Rand',
  ZMW: 'ZMW (ZK) - Zambian Kwacha', ZWL: 'ZWL (Z$) - Zimbabwean Dollar',
  IQD: 'IQD (ع.د) - Iraqi Dinar', IRR: 'IRR (﷼) - Iranian Rial',
  KPW: 'KPW (₩) - North Korean Won', SLE: 'SLE (Le) - Sierra Leonean Leone',
  XAG: 'XAG (Ag) - Silver Troy Ounce', XAU: 'XAU (Au) - Gold Troy Ounce',
  XDR: 'XDR (SDR) - IMF Special Drawing Rights',
  XPD: 'XPD (Pd) - Palladium Troy Ounce', XPT: 'XPT (Pt) - Platinum Troy Ounce'
};

const categoryEl = document.getElementById('category');
const fromUnitEl = document.getElementById('fromUnit');
const toUnitEl = document.getElementById('toUnit');
const fromValueEl = document.getElementById('fromValue');
const toValueEl = document.getElementById('toValue');
const swapBtn = document.getElementById('swapBtn');
const conversionList = document.getElementById('conversionList');
const currencySearchEl = document.getElementById('currencySearch');
const currencySearchGroup = document.getElementById('currencySearchGroup');

function populateUnits() {
  const cat = categoryEl.value;
  const rateInfo = document.getElementById('rateInfo');
  const unitKeys = Object.keys(units[cat]).sort();
  fromUnitEl.innerHTML = '';
  toUnitEl.innerHTML = '';
  unitKeys.forEach((key, i) => {
    const f = codeToFlag(key);
    const flag = cat === 'currency' && f ? f + ' ' : '';
    const label = flag + (unitLabels[key] || key);
    fromUnitEl.innerHTML += `<option value="${key}">${label}</option>`;
    toUnitEl.innerHTML += `<option value="${key}">${label}</option>`;
  });
  if (unitKeys.length > 1) {
    toUnitEl.selectedIndex = 1;
  }
  if (cat === 'currency') {
    rateInfo.classList.remove('hidden');
    currencySearchGroup.style.display = 'block';
    if (ratesStatus === 'live' && ratesLastUpdated) {
      const ago = Math.floor((Date.now() - ratesLastUpdated) / 1000);
      rateInfo.textContent = ago < 60 ? 'Rates updated just now' : `Rates updated ${Math.floor(ago / 60)}m ago`;
      rateInfo.classList.remove('error', 'loading');
    }
    filterCurrencyOptions();
    fetchRates().then(() => {
      if (ratesStatus === 'live') {
        units.currency = { ...exchangeRates };
      }
      convert();
    });
  } else {
    rateInfo.classList.add('hidden');
    currencySearchGroup.style.display = 'none';
    currencySearchEl.value = '';
    filterCurrencyOptions();
  }
}

function filterCurrencyOptions() {
  const query = currencySearchEl.value.toLowerCase();
  const fromOpts = fromUnitEl.querySelectorAll('option');
  const toOpts = toUnitEl.querySelectorAll('option');
  fromOpts.forEach(opt => {
    opt.style.display = opt.textContent.toLowerCase().includes(query) ? '' : 'none';
  });
  toOpts.forEach(opt => {
    opt.style.display = opt.textContent.toLowerCase().includes(query) ? '' : 'none';
  });
  if (fromUnitEl.value && fromUnitEl.querySelector(`option[value="${fromUnitEl.value}"]`)?.style.display === 'none') {
    const firstVis = Array.from(fromOpts).find(o => o.style.display !== 'none');
    if (firstVis) fromUnitEl.value = firstVis.value;
  }
  if (toUnitEl.value && toUnitEl.querySelector(`option[value="${toUnitEl.value}"]`)?.style.display === 'none') {
    const firstVis = Array.from(toOpts).find(o => o.style.display !== 'none');
    if (firstVis) toUnitEl.value = firstVis.value;
  }
  convert();
}

function convertValue(value, from, to, cat) {
  if (cat === 'temperature') {
    return convertTemperature(value, from, to);
  }
  const u = units[cat];
  const base = value * u[from];
  return base / u[to];
}

function convertTemperature(value, from, to) {
  let celsius;
  if (from === 'celsius') celsius = value;
  else if (from === 'fahrenheit') celsius = (value - 32) * 5 / 9;
  else celsius = value - 273.15;

  if (to === 'celsius') return celsius;
  if (to === 'fahrenheit') return celsius * 9 / 5 + 32;
  return celsius + 273.15;
}

function convert() {
  const cat = categoryEl.value;
  const from = fromUnitEl.value;
  const to = toUnitEl.value;
  const val = parseFloat(fromValueEl.value);
  if (isNaN(val)) {
    toValueEl.value = '';
    return;
  }
  if (cat === 'currency' && ratesStatus === 'live') {
    units.currency = { ...exchangeRates };
  }
  const result = convertValue(val, from, to, cat);
  const display = cat === 'currency'
    ? parseFloat(result.toFixed(4)).toString()
    : typeof result === 'number' ? parseFloat(result.toFixed(10)).toString() : result;
  toValueEl.value = display;

  showAllConversions(val, from, cat);
  saveConvHistory(cat, fromValueEl.value, from, display, to);
}

function showAllConversions(value, from, cat) {
  conversionList.innerHTML = '<h3>All Conversions</h3>';
  const unitKeys = Object.keys(units[cat]);
  if (cat === 'temperature') {
    const inCelsius = convertTemperature(value, from, 'celsius');
    unitKeys.forEach(key => {
      const result = convertTemperature(inCelsius, 'celsius', key);
      const div = document.createElement('div');
      div.className = 'conv-item';
      div.innerHTML = `<span class="conv-label">${unitLabels[key]}</span><span class="conv-value">${parseFloat(result.toFixed(6))}</span>`;
      conversionList.appendChild(div);
    });
    return;
  }
  if (cat === 'currency') {
    const u = units[cat];
    const base = value * u[from];
    unitKeys.forEach(key => {
      const result = base / u[key];
      const div = document.createElement('div');
      div.className = 'conv-item';
      const flag = codeToFlag(key);
      const sym = currencySymbols[key] || '';
      div.innerHTML = `<span class="conv-label">${flag ? flag + ' ' : ''}${unitLabels[key] || key}</span><span class="conv-value">${sym}${parseFloat(result.toFixed(4))}</span>`;
      conversionList.appendChild(div);
    });
    return;
  }
  const u = units[cat];
  const base = value * u[from];
  unitKeys.forEach(key => {
    const result = base / u[key];
    const div = document.createElement('div');
    div.className = 'conv-item';
    div.innerHTML = `<span class="conv-label">${unitLabels[key]}</span><span class="conv-value">${parseFloat(result.toFixed(6))}</span>`;
    conversionList.appendChild(div);
  });
}

categoryEl.addEventListener('change', populateUnits);
fromUnitEl.addEventListener('change', convert);
toUnitEl.addEventListener('change', convert);
fromValueEl.addEventListener('input', convert);
currencySearchEl.addEventListener('input', filterCurrencyOptions);

swapBtn.addEventListener('click', () => {
  const temp = fromUnitEl.value;
  fromUnitEl.value = toUnitEl.value;
  toUnitEl.value = temp;
  convert();
});

setInterval(() => {
  if (ratesLastUpdated && categoryEl.value === 'currency') {
    const rateInfo = document.getElementById('rateInfo');
    const ago = Math.floor((Date.now() - ratesLastUpdated) / 1000);
    rateInfo.textContent = ago < 60 ? 'Rates updated just now' : `Rates updated ${Math.floor(ago / 60)}m ago`;
    rateInfo.classList.remove('error', 'loading');
  }
}, 30000);

document.getElementById('rateInfo').classList.add('hidden');
renderCalcHistory();
renderConvHistory();
populateUnits();
