import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { z } from 'zod';

const app = express();
app.use(cors());
app.use(express.json());

const architectureSections = [
  {
    id: 'executive-summary',
    title: 'Executive architecture summary',
    content:
      'A centralized custodial Ethereum casino platform where ETH is only a payment rail and every gaming, accounting, and control path is off-chain. Core runtime is Next.js frontend + Express API + workers, PostgreSQL as financial source of truth, Redis for session/cache/event fanout, and manual withdrawal operations for custody assurance.',
    implementation: [
      'Hard rules enforced by policy service: minimum deposit 0.04 ETH, withdrawal unlock at 10x lifetime deposits, manual withdrawal approvals only.',
      'All money movement represented by immutable double-entry ledger entries before balance projections update.',
      'No smart contracts/solidity game logic; blockchain adapter only handles deposits and payout broadcast.',
    ],
  },
  {
    id: 'diagram',
    title: 'High-level system diagram (textual)',
    content:
      'Client (Next.js App Router) <-> API Gateway/Nginx <-> Express API pods. API interacts with Postgres (ledger + operations), Redis (session/cache/pub-sub/streams), and workers (deposit indexer, game settlement, reconciliation, risk scoring). Ethereum adapter (ethers.js + Infura/Alchemy) monitors inbound deposits and emits confirmations to ledger worker.',
    implementation: [
      'Ingress: Cloudflare WAF -> Nginx -> API services.',
      'Data plane: PostgreSQL primary + replicas; Redis cluster for low latency fanout.',
      'Control plane: admin center for withdrawal approvals, risk overrides, and seed operations.',
    ],
  },
  {
    id: 'services',
    title: 'Service breakdown and responsibilities',
    content:
      'Services are split by financial criticality and horizontal scale patterns.',
    implementation: [
      'Auth/Profile service: KYC state, session, device fingerprints, 2FA state.',
      'Wallet rail service: deposit address assignment, chain monitoring, confirmation indexing, treasury sweeps.',
      'Ledger service: journal entries/lines writes, idempotency guardrails, balance derivation APIs.',
      'Game engine service: deterministic resolution contracts, shared RNG, configurable house edge.',
      'Withdrawal operations service: state machine transitions, cooldown + tier limits + risk policy checks.',
      'Risk service: velocity anomalies, graph heuristics, bonus abuse loops, alert scoring.',
      'Realtime gateway: global feed/leaderboard/chat/admin operational event fanout.',
    ],
  },
  {
    id: 'database-ledger',
    title: 'Database schema and ledger model',
    content:
      'PostgreSQL is the source of financial truth. Mutable balance tables are projections only; ledger is immutable.',
    implementation: [
      'users(id, email, status, kyc_tier, created_at); unique(email), index(status, created_at).',
      'accounts(id, user_id, currency, type, status); unique(user_id,currency,type).',
      'journal_entries(id, entry_type, reference_type, reference_id, idempotency_key, created_at); unique(idempotency_key).',
      'journal_lines(id, entry_id, account_id, debit, credit, metadata_jsonb); check(debit=0 OR credit=0), index(account_id, entry_id).',
      'deposits(id, user_id, address, tx_hash, log_index, amount_wei, confirmations, status, observed_block); unique(tx_hash, log_index).',
      'bets(id, user_id, game, wager_wei, nonce, client_seed, server_seed_hash, status, placed_at).',
      'outcomes(id, bet_id, rng_hash, result_jsonb, payout_wei, house_edge_bps, settled_at).',
      'wager_progress(user_id pk, total_deposits_wei, eligible_wager_wei, requirement_wei, unlocked, updated_at).',
      'withdrawals(id, user_id, amount_wei, destination, state, risk_score, tx_hash, requested_at, reviewed_at, paid_at).',
      'admin_actions(id, admin_id, action, target_type, target_id, reason, diff_jsonb, created_at) immutable.',
      'risk_flags(id, user_id, flag_type, severity, score, evidence_jsonb, status, created_at).',
    ],
  },
  {
    id: 'workflows',
    title: 'Core workflows (deposit, bet, payout, withdrawal)',
    content:
      'Financial operations are wrapped in strict transaction boundaries and replay-safe idempotency keys.',
    implementation: [
      'Deposit detection: watch addresses -> pending receipt -> wait confirmations threshold -> lock idempotency(txHash:logIndex) -> insert deposit + journal entry(lines treasury clearing/deposit liability) atomically.',
      'Bet placement: validate limits/risk/session -> reserve stake via ledger entry -> dispatch deterministic resolver -> write outcome ledger lines -> emit WS events.',
      'Payout: credit user cash account and debit house account with exact payout formula using precommitted fairness inputs.',
      'Withdrawal: enforce 10x wagering unlock + cooldown + tier/velocity checks + risk score -> create Pending request -> manual review workflow.',
    ],
  },
  {
    id: 'deposit-engine',
    title: 'Deposit detection and crediting workflow',
    content:
      'Reliability-first chain ingestion with reorg safety and replay-safe ledger crediting.',
    implementation: [
      'Address mapping strategies: per-user HD derived addresses (preferred), optional unique amount fallback.',
      'Indexer checkpointing: persist last processed block + tx/log cursor in Postgres.',
      'Confirmation policy: configurable min confirmations by network health; credits after threshold only.',
      'Reorg handling: keep reversible pending records until finalized depth, rollback and replay if canonical hash mismatch.',
      'Idempotency: unique(tx_hash, log_index) and unique idempotency key on journal entry.',
    ],
  },
  {
    id: 'wager-unlock',
    title: 'Wager-progress/withdrawal-unlock engine',
    content:
      'Unlock condition is strictly eligible_wager_volume >= lifetime_deposits * 10, tracked in real time.',
    implementation: [
      'eligible_wager excludes canceled/voided bets and anti-wash loops.',
      'Progress service updates percentage after each bet settlement and broadcasts to user channel.',
      'Supports configurable partial withdrawal policy and admin override with mandatory reason log.',
      'Anti-abuse rules detect self-cancel loops, collusive low-risk patterns, and bonus abuse signatures.',
    ],
  },
  {
    id: 'withdrawal-ops',
    title: 'Manual withdrawal ops flow',
    content:
      'Withdrawal state machine: Pending -> Reviewing -> Approved -> Paid, with Rejected/On Hold branches.',
    implementation: [
      'Queue prioritization by risk score, request age, VIP tier SLA windows.',
      'Controls: cooldown windows, daily/weekly velocity caps, destination risk checks, tier limits.',
      'Dual-control approval for high-value payouts, mandatory tx hash recording on Paid.',
      'Every mutation produces admin_actions audit entries and correlation IDs.',
    ],
  },
  {
    id: 'provably-fair',
    title: 'Provably fair implementation details',
    content:
      'Off-chain verifiable RNG uses server seed commitments and user client seeds with monotonic nonces.',
    implementation: [
      'Commitment: publish SHA256(serverSeed) before bets; store hash and activation window.',
      'Result formula: SHA256(serverSeed + clientSeed + nonce) -> game-specific deterministic mapping.',
      'Seed rotation: scheduled epoch rotation + manual emergency rotate; reveal previous seed post-rotation.',
      'Verifier UX: enter server seed/client seed/nonce to replay historic bets and compare payout output.',
      'Plain-language fairness explainer embedded in UI trust hub.',
    ],
  },
  {
    id: 'game-engine',
    title: 'Modular game engine architecture',
    content:
      'Shared core engine with plug-in modules for Dice, Crash, Plinko, Roulette, Blackjack.',
    implementation: [
      'IGameModule contract: validateBet(), resolve(), payout(), emitHooks().',
      'Shared RNG + house-edge policy layer + max exposure checks per game.',
      'Deterministic contracts ensure replayable outcomes for audits and dispute resolution.',
      'Real-time hooks drive animations, sounds, leaderboard updates, and social feed cards.',
    ],
  },
  {
    id: 'realtime',
    title: 'Real-time event model + scaling strategy',
    content:
      'WebSocket channels include global bet feed, win ticker, leaderboard, optional chat, and admin operations.',
    implementation: [
      'Redis Streams for ordered/replayable events with sequence IDs; pub/sub for best-effort ephemeral fanout.',
      'Stateless socket gateway using token auth and subscription claims from Redis.',
      'Reconnect flow sends last_event_id; server replays missed events then resumes live stream.',
      'Horizontal scale with sharded channels and backpressure controls.',
    ],
  },
  {
    id: 'frontend',
    title: 'Frontend design system + UX behaviors',
    content:
      'Premium futuristic design: dark cyber-lux palette, neon glows, matte + glassmorphism cards, and high-FPS micro-interactions.',
    implementation: [
      'Next.js App Router composition with feature slices per domain (wallet, games, withdrawal, admin).',
      'Tailwind design tokens + motion primitives via Framer Motion.',
      'React Three Fiber subtle depth for desktop, graceful mobile fallback to 2D gradients.',
      'Calm anti-scam microcopy with explicit status/ETA and no fake urgency.',
    ],
  },
  {
    id: 'trust-retention-growth',
    title: 'Trust, retention, and growth systems',
    content:
      'Trust and growth layers are transparent and ethical rather than coercive.',
    implementation: [
      'Trust layer: live payouts feed, transparency dashboard, weekly platform stats, provably fair hub.',
      'Retention: wager progress milestones, cosmetic XP/levels, VIP status perks, streaks, seasonal resets.',
      'Growth: referral links + earnings dashboard, shareable win cards/GIFs, streamer mode, public stats API.',
      'Social: spotlight feed, leaderboards, optional chat moderation and abuse controls.',
    ],
  },
  {
    id: 'admin-center',
    title: 'Admin control center specification',
    content:
      'Internal operations suite for finance, risk, game controls, and immutable auditing.',
    implementation: [
      'Finance Ops: deposit monitor, withdrawal queue, treasury balances, manual adjustments with dual approvals.',
      'Risk Ops: velocity alerts, multi-account heuristics, configurable rule thresholds, case management.',
      'Game Ops: edge tuning, game toggles, kill switch, seed lifecycle controls.',
      'Auditability: immutable admin actions, reason-required overrides, exportable reports.',
    ],
  },
  {
    id: 'security-observability-deploy',
    title: 'Security, observability, deployment, roadmap, and trade-offs',
    content:
      'Security-first controls plus phased scalability roadmap for real-money reliability.',
    implementation: [
      'Security: rate limiting, CSRF/session hardening, HMAC internal signing, replay protection, admin 2FA, key rotation, hot/cold wallet split.',
      'Observability: structured logs with correlation IDs, metrics + alerts, reconciliation jobs, anomaly detection and runbooks.',
      'Deployment: dev/staging/prod isolation, secrets manager, rolling deploys, backup/restore drills, failure-domain awareness.',
      'Roadmap: MVP -> stabilization -> differentiation -> scale, with explicit trade-off logs for custody, consistency, and latency.',
    ],
  },
];

const withdrawalSchema = z.object({
  lifetimeDepositsEth: z.number().nonnegative(),
  eligibleWagerVolumeEth: z.number().nonnegative(),
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/blueprint', (_req, res) => {
  res.json({
    generatedAt: new Date().toISOString(),
    constraints: {
      minimumDepositEth: 0.04,
      withdrawalUnlockMultiple: 10,
      withdrawalsManualApproval: true,
      offChainAccountingOnly: true,
      onChainGameLogic: false,
    },
    sections: architectureSections,
  });
});

app.post('/api/withdrawal/progress', (req, res) => {
  const parsed = withdrawalSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const { lifetimeDepositsEth, eligibleWagerVolumeEth } = parsed.data;
  const requirement = lifetimeDepositsEth * 10;
  const progress = requirement === 0 ? 100 : Math.min(100, (eligibleWagerVolumeEth / requirement) * 100);

  return res.json({
    requirementEth: requirement,
    progressPercent: Number(progress.toFixed(2)),
    unlocked: eligibleWagerVolumeEth >= requirement,
  });
});

const port = Number(process.env.PORT || 4000);
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/events' });

wss.on('connection', (socket) => {
  let sequence = 0;

  const timer = setInterval(() => {
    sequence += 1;
    socket.send(
      JSON.stringify({
        sequence,
        type: sequence % 2 === 0 ? 'global_bet' : 'win_ticker',
        payload: {
          user: `player_${(sequence % 9) + 1}`,
          game: ['dice', 'crash', 'plinko', 'roulette', 'blackjack'][sequence % 5],
          amountEth: Number((0.05 + (sequence % 4) * 0.03).toFixed(3)),
        },
        emittedAt: Date.now(),
      }),
    );
  }, 1500);

  socket.on('close', () => clearInterval(timer));
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Backend listening on http://0.0.0.0:${port}`);
});
