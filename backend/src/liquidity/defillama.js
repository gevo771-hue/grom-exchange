/**
 * DefiLlama reference prices — secondary neutral feed (not for settlement).
 */
import { EventEmitter } from 'node:events';
import axios from 'axios';
import logger from '../utils/logger.js';
import { bgJob } from '../utils/loop-watch.js';

const COIN_MAP = {
  'BTC/USDT': 'coingecko:bitcoin',
  'ETH/USDT': 'coingecko:ethereum',
  'SOL/USDT': 'coingecko:solana',
  'XRP/USDT': 'coingecko:ripple',
  'BNB/USDT': 'coingecko:binancecoin',
};

const STALE_MS = 90_000;
const POLL_MS = 30_000;

export class DefiLlamaSource extends EventEmitter {
  constructor({ assets }) {
    super();
    this.name = 'defillama';
    this.assets = assets || Object.keys(COIN_MAP);
    this.prices = new Map();
    this.candles = new Map();
    this.healthy = false;
    this._timer = null;
  }

  async start() {
    /* The timer first: a failed first request used to leave the source off until the next restart (25.12). */
    this._timer = setInterval(() => {
      bgJob('цены DefiLlama', () => this._poll()).catch((err) => logger.warn({ err: err.message }, 'defillama poll'));
    }, POLL_MS);
    if (this._timer.unref) this._timer.unref();
    await this._poll();
  }

  async stop() {
    if (this._timer) clearInterval(this._timer);
    this._timer = null;
  }

  async _poll() {
    const coins = [...new Set(this.assets.map((a) => COIN_MAP[a]).filter(Boolean))];
    if (!coins.length) return;
    const { data } = await axios.get(`https://coins.llama.fi/prices/current/${coins.join(',')}`, {
      timeout: 12_000,
      headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' },
    });
    const ts = Date.now();
    for (const asset of this.assets) {
      const key = COIN_MAP[asset];
      const price = Number(data?.coins?.[key]?.price);
      if (!Number.isFinite(price) || price <= 0) continue;
      this.prices.set(asset, { price, ts });
      const arr = this.candles.get(asset) || [];
      arr.push(price);
      while (arr.length > 500) arr.shift();
      this.candles.set(asset, arr);
      this.emit('tick', { source: 'defillama', asset, price, ts });
    }
    this.healthy = this.prices.size > 0;
  }

  getPrice(asset) {
    const entry = this.prices.get(asset);
    if (!entry) return null;
    if (Date.now() - entry.ts > STALE_MS) return null;
    return entry.price;
  }

  getRecentCloses(asset, n) {
    return (this.candles.get(asset) || []).slice(-n);
  }

  isHealthy() {
    return this.healthy && this.prices.size > 0;
  }
}

export default DefiLlamaSource;
