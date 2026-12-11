-- History (owner, 11.12: «Удали»): one record «999999 USDT → ETH» of 3 Nov 2026 was added without
-- sign-in through the guest log, before guest records were checked on-chain (#212). Its hash is not
-- on Ethereum, on 20 other EVM chains, nor known to LI.FI («not found in any chain»), so the swap never
-- happened. Remove that one row only: exact hash and minute.
DELETE FROM user_activity
 WHERE tx_hash = '0xa40f4004ba48c3d55f2a5fda380467c56f14fd2eafaa116a301c67a16a0c777a'
   AND created_at >= '2026-11-03T14:16:00Z'
   AND created_at <  '2026-11-03T14:18:00Z';
