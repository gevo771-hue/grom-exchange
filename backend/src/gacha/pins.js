/**
 * Packs (Collector Crypt gacha) — pinned addresses.
 *
 * Every payment a user signs is checked against these values before the
 * wallet prompt opens. If the partner rotates a vault or wallet, the API
 * answers with an address we don't know and GROM refuses the purchase until
 * the pin is updated here (fail closed — never "trust what the API says").
 */

export const SOL = {
  COMPUTE_BUDGET: 'ComputeBudget111111111111111111111111111111',
  MEMO_V1: 'Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo',
  MEMO_V2: 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',
  TOKEN: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  TOKEN_2022: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
  ATA: 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
  SYSTEM: '11111111111111111111111111111111',
  ED25519: 'Ed25519SigVerify111111111111111111111111111',
  CC_BUYBACK: 'CcBuyM7sDhedBGLZxivBvgZVdqzrQAG66KYHgnTTEpLF',
  MPL_CORE: 'CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d',
  MPL_TOKEN_METADATA: 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s',
  BUBBLEGUM: 'BGUMAp9Gq7iTEuizy4pqaxsTyUCBK68MDfK752saRPUY',
};

/** Anchor discriminator of cc_buyback::authorize_and_pay. */
export const CC_BUYBACK_PAY_DISC = Buffer.from([196, 1, 233, 204, 98, 232, 22, 54]);

const MAINNET = {
  network: 'mainnet',
  solana: {
    gachaWallet: 'GachaNgyXTU3zFogQ8Z5jR2BLXs8215X2AtEH18VxJq3',
    usdcMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    usdcDecimals: 6,
  },
  /* Same payment vault on every chain today (read from GET /api/evm/chains, 29.11.2026). */
  evm: {
    8453: {
      key: 'base', name: 'Base', symbol: 'USDC', domainVersion: '2',
      token: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
      vault: '0xcAf560ff1Df73ab51FdB5eEDB834581cbc82611f',
      card: '0x1FFd5353aE2F29758B811fa9F9146c1F59E6e9e7',
      explorer: 'https://basescan.org',
    },
    42161: {
      key: 'arbitrum', name: 'Arbitrum', symbol: 'USDC', domainVersion: '2',
      token: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
      vault: '0xcAf560ff1Df73ab51FdB5eEDB834581cbc82611f',
      card: '0x455f3238Af0A4eC866Af8A93a16f923d8DcCB4d2',
      explorer: 'https://arbiscan.io',
    },
    /* Paid in USDG (Global Dollar, EIP-712 version "1"); checked live 29.11.2026. */
    4663: {
      key: 'robinhood', name: 'Robinhood Chain', symbol: 'USDG', domainVersion: '1',
      token: '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168',
      vault: '0xcAf560ff1Df73ab51FdB5eEDB834581cbc82611f',
      card: '0xb47a306bD89E8b6fA2b14f553E534AdcD7Cc337F',
      explorer: 'https://robin.etherscan.io',
    },
  },
};

/* Test network used for local checks only (no real money). */
const DEVNET = {
  network: 'devnet',
  solana: {
    gachaWallet: 'A4ahkivAG4NoZAE8Sy4qv8nn2DU9yoXRQcttuCeGtTJv',
    usdcMint: 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr',
    usdcDecimals: 6,
  },
  evm: {
    84532: {
      key: 'base-sepolia', name: 'Base Sepolia', symbol: 'USDC', domainVersion: '2',
      token: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      vault: '0x157f7610Fa96d3b6B8D3e70538132e35b8E34FcB',
      card: '0x34684f2392259D87339f0F7c1601D46A4d47B142',
      explorer: 'https://sepolia.basescan.org',
    },
  },
};

export function pinsFor(baseUrl) {
  return /\/\/dev-/i.test(String(baseUrl || '')) ? DEVNET : MAINNET;
}

export const PINS = { MAINNET, DEVNET };
