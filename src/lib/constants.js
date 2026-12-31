export const CLOUD_DB_URL = (process.env.NEXT_PUBLIC_FIREBASE_DB_URL || '').replace(/\/+$/, '');

export const emailKey = (email) =>
  String(email || '').trim().toLowerCase().replace(/[^a-zA-Z0-9]/g, '_');

export const fmtPrice = (v) => {
  const n = Number(v) || 0;
  if (n < 0.001) return n.toFixed(6);
  if (n < 2) return n.toFixed(4);
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const fmtDate = (ts) => {
  const d = new Date(Number(ts) || Date.now());
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

export const PAIRS = [
  { sym: 'BTCUSDT', name: 'Bitcoin', label: 'BTC/USD', price: 88500, chg: 1.4 },
  { sym: 'ETHUSDT', name: 'Ethereum', label: 'ETH/USD', price: 3250, chg: 0.9 },
  { sym: 'BNBUSDT', name: 'BNB', label: 'BNB/USD', price: 690, chg: 0.5 },
  { sym: 'SOLUSDT', name: 'Solana', label: 'SOL/USD', price: 210, chg: 2.3 },
  { sym: 'XRPUSDT', name: 'Ripple', label: 'XRP/USD', price: 2.15, chg: -1.1 },
  { sym: 'DOGEUSDT', name: 'Dogecoin', label: 'DOGE/USD', price: 0.34, chg: 1.8 },
  { sym: 'ADAUSDT', name: 'Cardano', label: 'ADA/USD', price: 0.92, chg: 0.4 },
  { sym: 'AVAXUSDT', name: 'Avalanche', label: 'AVAX/USD', price: 38.5, chg: -0.7 },
  { sym: 'LINKUSDT', name: 'Chainlink', label: 'LINK/USD', price: 21.4, chg: 1.2 },
  { sym: 'DOTUSDT', name: 'Polkadot', label: 'DOT/USD', price: 7.2, chg: -0.3 },
  { sym: 'TRXUSDT', name: 'TRON', label: 'TRX/USD', price: 0.25, chg: 0.6 },
  { sym: 'TONUSDT', name: 'Toncoin', label: 'TON/USD', price: 5.6, chg: 0.2 },
  { sym: 'LTCUSDT', name: 'Litecoin', label: 'LTC/USD', price: 106, chg: 1.1 },
  { sym: 'BCHUSDT', name: 'Bitcoin Cash', label: 'BCH/USD', price: 440, chg: -0.4 },
  { sym: 'NEARUSDT', name: 'NEAR Protocol', label: 'NEAR/USD', price: 5.4, chg: 1.9 },
  { sym: 'UNIUSDT', name: 'Uniswap', label: 'UNI/USD', price: 13.8, chg: 0.7 },
  { sym: 'APTUSDT', name: 'Aptos', label: 'APT/USD', price: 9.6, chg: -1.5 },
  { sym: 'ARBUSDT', name: 'Arbitrum', label: 'ARB/USD', price: 0.84, chg: 0.3 },
  { sym: 'OPUSDT', name: 'Optimism', label: 'OP/USD', price: 1.92, chg: -0.9 },
  { sym: 'SUIUSDT', name: 'Sui', label: 'SUI/USD', price: 4.18, chg: 3.1 },
  { sym: 'FILUSDT', name: 'Filecoin', label: 'FIL/USD', price: 5.25, chg: -0.2 },
  { sym: 'ATOMUSDT', name: 'Cosmos', label: 'ATOM/USD', price: 6.45, chg: 0.1 },
  { sym: 'ETCUSDT', name: 'Ethereum Classic', label: 'ETC/USD', price: 28.4, chg: 0.8 },
  { sym: 'ICPUSDT', name: 'Internet Computer', label: 'ICP/USD', price: 10.8, chg: -0.6 },
  { sym: 'INJUSDT', name: 'Injective', label: 'INJ/USD', price: 24.6, chg: 2.0 },
  { sym: 'SEIUSDT', name: 'Sei', label: 'SEI/USD', price: 0.44, chg: 1.5 },
  { sym: 'RENDERUSDT', name: 'Render', label: 'RENDER/USD', price: 7.4, chg: 1.6 },
  { sym: 'AAVEUSDT', name: 'Aave', label: 'AAVE/USD', price: 315, chg: 2.4 },
  { sym: 'SHIBUSDT', name: 'Shiba Inu', label: 'SHIB/USD', price: 0.000023, chg: -1.2 },
  { sym: 'PEPEUSDT', name: 'Pepe', label: 'PEPE/USD', price: 0.000018, chg: 4.2 },
  { sym: 'FETUSDT', name: 'ASI', label: 'FET/USD', price: 1.38, chg: 0.9 },
  { sym: 'ALGOUSDT', name: 'Algorand', label: 'ALGO/USD', price: 0.36, chg: -0.5 },
];

export const PAYMENT_COUNTRIES = {
  GLOBAL: { name: 'Global / Crypto', methods: ['USDT (TRC20)', 'USDT (BEP20)', 'USDT (ERC20)', 'Bitcoin (BTC)', 'Ethereum (ETH)'] },
  US: { name: 'United States', methods: ['ACH Bank Transfer', 'Wire Transfer', 'Zelle', 'USDT (TRC20)'] },
  GB: { name: 'United Kingdom', methods: ['Faster Payments (UK Bank)', 'Revolut', 'USDT (TRC20)'] },
  CA: { name: 'Canada', methods: ['Interac e-Transfer', 'Bank Transfer (CA)', 'USDT (TRC20)'] },
  AU: { name: 'Australia', methods: ['PayID / Osko', 'Bank Transfer (AU)', 'USDT (TRC20)'] },
  AE: { name: 'UAE', methods: ['UAE Bank Transfer', 'USDT (TRC20)'] },
  SA: { name: 'Saudi Arabia', methods: ['Saudi Bank Transfer', 'STC Pay', 'USDT (TRC20)'] },
  PK: { name: 'Pakistan', methods: ['EasyPaisa', 'JazzCash', 'Bank Transfer (PK)', 'USDT (TRC20)'] },
  IN: { name: 'India', methods: ['UPI', 'IMPS / Bank Transfer', 'USDT (TRC20)'] },
  BD: { name: 'Bangladesh', methods: ['bKash', 'Nagad', 'Bank Transfer (BD)', 'USDT (TRC20)'] },
  MY: { name: 'Malaysia', methods: ['DuitNow', 'Bank Transfer (MY)', 'USDT (TRC20)'] },
  ID: { name: 'Indonesia', methods: ['Bank Transfer (ID)', 'DANA / OVO', 'USDT (TRC20)'] },
  PH: { name: 'Philippines', methods: ['GCash', 'Maya', 'Bank Transfer (PH)', 'USDT (TRC20)'] },
  NG: { name: 'Nigeria', methods: ['Bank Transfer (NG)', 'USDT (TRC20)'] },
  ZA: { name: 'South Africa', methods: ['EFT Bank Transfer', 'USDT (TRC20)'] },
  TR: { name: 'Turkey', methods: ['Papara', 'FAST / Bank Transfer (TR)', 'USDT (TRC20)'] },
  EU: { name: 'Europe (SEPA)', methods: ['SEPA Bank Transfer', 'Revolut', 'USDT (TRC20)'] },
};
