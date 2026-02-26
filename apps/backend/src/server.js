import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { z } from 'zod';

const app = Fastify({ logger: true });

await app.register(cors, { origin: true });
await app.register(websocket);

const architectureSections = [
  {
    id: 'executive-summary',
    title: 'Executive architecture summary',
    content:
      'Centralized custodial Ethereum casino where ETH is payment rail only. All balances, betting, and controls live in off-chain services on Node.js + Fastify, PostgreSQL as financial source of truth, Redis for cache/pub-sub, and Next.js frontend over WebSockets. Hard rules are enforced in policy engine: minimum deposit 0.04 ETH, withdrawal unlock requires 10x wagering on cumulative deposits, and all withdrawals are manual admin-approved.',
  },
  {
    id: 'diagram',
    title: 'High-level system diagram (textual)',
    content:
      'Client (Next.js + WS) -> API Gateway/Nginx -> Fastify API cluster -> Postgres (ledger) + Redis (sessions/pub-sub) + Worker cluster (deposit indexer, wager progress, reconciliation, risk scoring). Blockchain adapter uses ethers.js against Infura/Alchemy for deposit detection and withdrawal broadcasting from controlled hot wallet.',
  },
  {
    id: 'services',
    title: 'Service breakdown and responsibilities',
    content:
      'API service: auth, wallet assignment, bets, withdrawals. Ledger service: immutable journal writes and balance derivations. Game engine service: deterministic RNG and module dispatch for dice/crash/plinko/roulette/blackjack. Payment rail service: Ethereum deposit monitor + confirmation indexer + treasury transfers. Risk service: anomaly rules + velocity checks + account graphing. Admin service: approvals and operator tooling. Realtime gateway: WS fanout for feeds and leaderboards.',
  },
  {
    id: 'database',
    title: 'Database schema and ledger model',
    content:
      'Core entities: users, accounts, journal_entries, journal_lines, deposits, bets, outcomes, wager_progress, withdrawals, admin_actions, risk_flags. Journal entries are immutable with idempotency_key UNIQUE, lines hold debit/credit with account_id FK and check(debit=0 OR credit=0). Indexed by created_at, user_id, status, tx_hash. Derived balances are SUM(debit-credit) per account; account snapshots cached in Redis.',
  },
  {
    id: 'workflows',
    title: 'Core workflows (deposit, bet, payout, withdrawal)',
    content:
      'Deposit: assign address, watch chain, wait N confirmations, idempotency lock(tx_hash+log_index), atomic DB transaction inserts deposit + journal_entry + balance update projection. Bet: reserve wager, resolve with deterministic RNG, insert bet/outcome + journal lines. Withdrawal: enforce cooldown + tier/velocity/risk + wager unlock (>=10x deposits), enqueue Pending then manual state transitions Pending->Reviewing->Approved->Paid (+Rejected/On Hold).',
  },
  {
    id: 'provably-fair',
    title: 'Provably fair implementation details',
    content:
      'Per user/game nonce monotonic. Result seed = SHA256(serverSeed + clientSeed + nonce). Server seed hash commitment published before session; rotate on schedule or manual control, reveal old seed on rotation. Verifier UI allows replay with historical bet payload and confirms deterministic outcome. House edge applied as deterministic transform layer, not RNG tampering.',
  },
  {
    id: 'realtime',
    title: 'Real-time design and scaling',
    content:
      'WebSocket channels: global_bets, wins, leaderboard, chat, admin_ops. Event bus via Redis pub/sub or Redis Streams for replayable sequence IDs. API nodes stateless; authenticate socket via signed token and fetch subscriptions from Redis. Reconnect uses last_event_id to resync missed range from stream then continue live.',
  },
  {
    id: 'frontend',
    title: 'Frontend design system + UX behaviors',
    content:
      'Next.js App Router + Tailwind + Framer Motion with cyber-lux dark palette, neon accents, matte/glass cards. Zustand handles wallet/balance/socket stores. React Three Fiber provides subtle background depth with graceful mobile fallback to static gradient. UI emphasizes calm compliance microcopy and transparent progress indicators for 10x wagering unlock.',
  },
  {
    id: 'trust-growth',
    title: 'Trust, retention, and growth systems',
    content:
      'Trust layer: live payouts feed, platform transparency dashboard, provably fair hub, weekly stats. Ethical retention: XP/levels cosmetic-only, streaks, milestones, seasonal resets, optional social spotlight. Growth loops: referrals with earnings dashboard, shareable win cards, streamer mode, optional public stats API with rate limits.',
  },
  {
    id: 'admin',
    title: 'Admin control center',
    content:
      'Finance ops panels for deposits, withdrawal queue, treasury balances, and multi-step manual adjustments. Risk console surfaces anomaly scores, device/payment fingerprint collisions, velocity alerts, and configurable rules. Game controls include per-game edge config, kill-switches, and seed lifecycle tools. Every override requires reason and immutable admin_actions log row.',
  },
  {
    id: 'security',
    title: 'Security hardening checklist',
    content:
      'Rate limiting, CSRF/session hardening, HMAC signing for internal calls, replay-proof idempotency keys, RBAC with admin 2FA/WebAuthn, signed audit logs, key rotation via KMS, hot/cold wallet segregation, withdrawal allowlists, and secure SDLC with dependency scanning and SAST/DAST.',
  },
  {
    id: 'observability',
    title: 'Observability and incident operations',
    content:
      'Structured logs with correlation IDs, metrics (p95 latency, bet settle time, credit lag, drift delta), tracing across API/workers, reconciliation jobs comparing ledger vs balance projections, alerting on withdrawal spikes/deposit lag/drift, and runbooks for chain congestion, reorg, or wallet compromise.',
  },
  {
    id: 'deployment',
    title: 'Deployment playbook',
    content:
      'Dockerized services behind Nginx/API gateway and Cloudflare. Environments isolated (dev/staging/prod) with separate chains, DBs, and secrets. Rolling deploys + blue/green for critical services, PITR backups, restore drills, IaC-based infra, and failure-domain aware placement for Postgres and Redis HA.',
  },
  {
    id: 'roadmap',
    title: 'Phased roadmap (MVP -> stabilization -> differentiation -> scale)',
    content:
      'MVP: wallet assignment, deposits, dice game, manual withdrawals, basic admin. Stabilization: full ledger reconciliation, risk rules, provably fair hub, SLOs. Differentiation: additional games, social systems, referrals, public stats. Scale: multi-region read replicas, stream processing, automated treasury routing, and formal compliance ops.',
  },
  {
    id: 'tradeoffs',
    title: 'Key trade-offs and alternatives considered',
    content:
      'Centralized custody improves UX speed and product flexibility but raises trust/compliance burden, mitigated by transparency + audits. Redis pub/sub is low-latency but ephemeral; Streams add replay durability. Single Postgres primary simplifies consistency; sharding deferred until volume justifies operational complexity.',
  },
];

app.get('/health', async () => ({ status: 'ok' }));

app.get('/api/blueprint', async () => ({
  generatedAt: new Date().toISOString(),
  constraints: {
    minimumDepositEth: 0.04,
    withdrawalUnlockMultiple: 10,
    withdrawalsManualApproval: true,
    offChainAccountingOnly: true,
    onChainGameLogic: false,
  },
  sections: architectureSections,
}));

const withdrawalSchema = z.object({
  lifetimeDepositsEth: z.number().nonnegative(),
  eligibleWagerVolumeEth: z.number().nonnegative(),
});

app.post('/api/withdrawal/progress', async (request, reply) => {
  const parsed = withdrawalSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.code(400).send({ error: parsed.error.flatten() });
  }

  const { lifetimeDepositsEth, eligibleWagerVolumeEth } = parsed.data;
  const requirement = lifetimeDepositsEth * 10;
  const progress = requirement === 0 ? 100 : Math.min(100, (eligibleWagerVolumeEth / requirement) * 100);

  return {
    requirementEth: requirement,
    progressPercent: Number(progress.toFixed(2)),
    unlocked: eligibleWagerVolumeEth >= requirement,
  };
});

app.get('/ws/events', { websocket: true }, (connection) => {
  let nonce = 0;
  const interval = setInterval(() => {
    nonce += 1;
    connection.send(
      JSON.stringify({
        sequence: nonce,
        type: nonce % 2 === 0 ? 'global_bet' : 'win_ticker',
        payload: {
          user: `player_${(nonce % 9) + 1}`,
          game: ['dice', 'crash', 'plinko', 'roulette', 'blackjack'][nonce % 5],
          amountEth: Number((0.05 + (nonce % 4) * 0.03).toFixed(3)),
        },
        emittedAt: Date.now(),
      }),
    );
  }, 1500);

  connection.on('close', () => clearInterval(interval));
});

const port = Number(process.env.PORT || 4000);
app.listen({ port, host: '0.0.0.0' }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
