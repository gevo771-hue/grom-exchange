/* Owner 11.12: the «Кошельки» tab shows which wallet app connected (Trust Wallet, Phantom, MetaMask…).
 * The app name is display text the browser reports — never an identity or proof. */
const GENERIC_WALLET_APP = /^(wallet|unknown|injected|evm|ethereum|browser wallet)$/i;

/** Short, display-safe wallet app name from a client report, or null. */
export function cleanWalletApp(raw) {
  const s = String(raw ?? '')
    .replace(/[\p{Cc}<>"'`&\\]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
    .trim();
  if (!s || GENERIC_WALLET_APP.test(s)) return null;
  return s;
}

/* In-app wallet browsers name themselves in the user agent — stronger than the remembered label. */
const UA_WALLET_APPS = [
  [/TrustWallet/i, 'Trust Wallet'],
  [/MetaMaskMobile/i, 'MetaMask'],
  [/Phantom/i, 'Phantom'],
  [/OKApp/i, 'OKX Wallet'],
  [/CoinbaseWallet/i, 'Coinbase Wallet'],
  [/BitKeep|Bitget/i, 'Bitget Wallet'],
  [/TokenPocket/i, 'TokenPocket'],
  [/SafePal/i, 'SafePal'],
  [/imToken/i, 'imToken'],
  [/Binance|BNC\//i, 'Binance Wallet'],
];
export const UA_WALLET_APP_SQL_RE = 'TrustWallet|MetaMaskMobile|Phantom|OKApp|CoinbaseWallet|BitKeep|Bitget|TokenPocket|SafePal|imToken|Binance|BNC/';

/** Wallet app guessed from an AI-monitor report ({ label, ua }) written before connects recorded it. */
export function walletAppFromMonitor(report) {
  if (!report || typeof report !== 'object') return null;
  const ua = String(report.ua || '');
  for (const [re, name] of UA_WALLET_APPS) if (re.test(ua)) return name;
  return cleanWalletApp(report.label);
}
