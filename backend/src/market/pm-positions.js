/**
 * Prediction positions (11.12): the venue retired Data API v1 (GET /positions answers
 * «Data API v1 has been retired»), so every positions request failed and the page showed an error.
 * v2 lives at /v2/positions and answers { data: [...], pagination } with snake_case fields.
 * normalizeV2Positions keeps the shape the page already reads (title, outcome, size, currentValue, …).
 */
export const PM_POSITIONS_URL = 'https://data-api.polymarket.com/v2/positions';

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const str = (v, max = 500) => (v == null ? '' : String(v).slice(0, max));

export function normalizeV2Positions(payload) {
  const rows = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : null);
  if (!rows) throw new Error('invalid_positions_payload');
  return rows.filter((p) => p && typeof p === 'object').map((p) => ({
    title: str(p.title),
    slug: str(p.slug, 200),
    eventSlug: str(p.event_slug, 200),
    icon: str(p.icon, 500),
    outcome: str(p.outcome, 100),
    outcomeIndex: num(p.outcome_index),
    oppositeOutcome: str(p.opposite_outcome, 100),
    asset: str(p.token_id, 100),
    conditionId: str(p.condition_id, 100),
    size: num(p.current_size) ?? 0,
    avgPrice: num(p.avg_price),
    curPrice: num(p.current_price),
    initialValue: num(p.total_cost_usdc),
    currentValue: num(p.current_value),
    cashPnl: num(p.total_pnl),
    percentPnl: num(p.percent_pnl),
    realizedPnl: num(p.realized_pnl),
    redeemable: !!p.redeemable,
    mergeable: !!p.mergeable,
    negativeRisk: !!p.negative_risk,
    status: str(p.status, 40),
    endDate: str(p.end_date, 40),
  }));
}
