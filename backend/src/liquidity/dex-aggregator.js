/**
 * DEX aggregator — returns best-quote swap for non-custodial Instant Swap.
 * Queries 1inch and returns the best quote.
 *
 * NOTE: For production, also consider `Jupiter` for Solana and `LI.FI` for cross-chain.
 */
import axios from 'axios';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { cachedQuote, quoteCacheKey } from '../utils/quoteCache.js';

const ONEINCH_V6 = (chainId) => `https://api.1inch.dev/swap/v6.0/${chainId}/quote`;

export class DexAggregator {
  constructor() {
    this.oneinchHeaders = config.liquidity.oneinchKey
      ? { Authorization: `Bearer ${config.liquidity.oneinchKey}` }
      : {};
  }

  /** @param params {chainId, src, dst, amount, userAddress?} */
  async quote(params) {
    const key = quoteCacheKey(params);
    return cachedQuote(key, () => this._fetchQuote(params));
  }

  async _fetchQuote(params) {
    const [oneinch] = await Promise.allSettled([
      this._oneinch(params),
    ]);
    const candidates = [];
    if (oneinch.status === 'fulfilled' && oneinch.value) candidates.push(oneinch.value);
    if (candidates.length === 0) throw new Error('No DEX quotes');
    candidates.sort((a, b) => Number(b.toAmount) - Number(a.toAmount));
    return { best: candidates[0], all: candidates };
  }

  async _oneinch({ chainId, src, dst, amount }) {
    try {
      const { data } = await axios.get(ONEINCH_V6(chainId), {
        params: { src, dst, amount },
        headers: this.oneinchHeaders,
        timeout: 5000,
      });
      return {
        source: '1inch',
        toAmount: data.toAmount,
        estimatedGas: data.estimatedGas,
        protocols: data.protocols,
      };
    } catch (err) {
      logger.warn({ err: err.message }, '1inch quote failed');
      return null;
    }
  }

}

export default DexAggregator;
