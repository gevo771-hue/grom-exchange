# GROM AI Assistant v2 — runbook

## What improved (not model weight training)
- Versioned capability manifest + strict system prompt (`src/ai/capabilities.js`, `prompt.js`)
- Strict action sanitize — no silent ETH / $50 / lev 5 defaults (`sanitize.js`)
- Fee snapshot with predict **0.30%** (`tools.js`)
- Portfolio redaction: demo/internal ≠ on-chain; unknown ≠ 0
- Guest coach rate limit; JWT required for portfolio/memory/feedback
- Frontend: safe Markdown, no local trade invent on `action:null` / API error
- Memory scoped per wallet/user; forget clears local + server
- Thumbs feedback + versioned eval fixtures

## Local checks
```bash
cd backend
node --test test/ai-assistant-v2.test.js
node --test test/*.js   # full suite
node --check src/ai/*.js
```

```bash
cd ..
node --check frontend/public/grom-wallet.js
node scripts/build-frontend.mjs
```

## Limits
- Guest: 6 coach req/min/IP; authenticated: 12/min (shared limiter)
- Max message 4000 chars; history last 8 turns
- No shell / arbitrary URL fetch / secrets for the model
- Feedback requires JWT + owned `responseId` (`userId:uuid`)

## Staging / release
1. Apply migration `026_ai_feedback_prefs.sql`
2. Deploy **only** AI-related backend + frontend dist (do not ship unrelated dirty-tree changes)
3. Rollback: revert AI files + migration down (drop `ai_response_feedback` / preference columns if needed)

## Not verified in this pass
- Live Anthropic calls / paid evals
- Real signed on-chain trades
- Full desktop/mobile browser QA screenshots (run after build on staging)

## Journal and knowledge base (2026-12-11)

The assistant learns only through answers the admin approves. It never edits its own code or prompt.

- **Journal** (`ai_chat_log`, migration 041, `chat-log.js`): every `/api/ai/coach` turn is saved with the question, answer, outcome (`answered` / `no_info` / `error`), the topic the model could not answer (`gap`), tokens and latency. Wallet addresses, hashes, e-mails, long numbers and seed-like phrases are masked before saving; no user id is stored; rows older than 90 days are purged. 👍/👎 from guests and signed-in users lands on the same row.
- **Knowledge base** (`ai_knowledge`, `knowledge.js`): question/answer pairs written in the admin. Only `live` entries reach the prompt, picked by word overlap with the question, at most 12 entries / 9000 chars, cached for 60 s.
- **Admin** (`admin-routes.js`, tab «Ассистент»): summary, frequent questions, gaps, journal with filters, and knowledge base editing. Every change is written to the admin audit log.
- **Weekly drafts** (`drafts.js`, migration 042 `ai_draft_runs`): once a week (leader node, `GROM_AI_DRAFTS=0` turns it off) Claude reads the last 7 days of questions the assistant could not answer or that got 👎, and writes answer drafts into the knowledge base as `draft` with a «Проверить» note. Drafts never reach users until the admin edits and switches them to `live`. The admin can also run it from the «Ассистент» tab (button «Подготовить черновики сейчас», one run at a time, not more often than every 10 minutes). Model: `GROM_AI_DRAFT_MODEL`, else `GROM_AI_MODEL`.
- **Site sections** (`capabilities.js` → `sections`): every page of the site (Gacha, Earn, Referrals, History, Portfolio, Markets, Trade, Settings, Help…) with facts checked against the code. The prompt forbids saying GROM lacks a feature unless it is listed in `unavailable`; when unsure the assistant says so and records a `gap`. When a page changes, update its entry; `test/ai-site-sections.test.js` fails if a `#page-*` section has no entry.
- **Model** (`model.js`): Claude Haiku 5.5 (`claude-haiku-5-5`) by default for chat and weekly drafts — about ten times cheaper than Haiku 4.5 for prompts up to 100K tokens. `GROM_AI_MODEL` / `GROM_AI_DRAFT_MODEL` still override it. Chat runs at effort `low` (`GROM_AI_EFFORT`), drafts at `medium` (`GROM_AI_DRAFT_EFFORT`); effort is sent only to models that take it. No prefill and no temperature/top_p/top_k are ever sent (Haiku 5.5 rejects them). Replies are read by block type (Haiku 5.5 may start with a thinking block); a refusal gets a short fixed reply and is logged as an error. `GET /api/ai/capabilities` shows the model in use.
- **Live market data** (`live-data.js`): when a question is about prices, stocks or prediction odds, the coach route reads GROM's own API at question time (Hyperliquid perps through `/api/futures/hl/info`, `/api/market/stocks`, `/api/market/predict`) and adds a «Live market data» block with the time it was read. Read-only, short caches, hard time limits; a feed that fails is listed as unavailable and the model must say it can't see the price rather than quote one from memory.
