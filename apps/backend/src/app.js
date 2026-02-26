import express from 'express';
import cors from 'cors';
import { z } from 'zod';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const architectureSections = [
    {
      id: 'executive-summary',
      title: 'Executive architecture summary',
      content:
        'Centralized custodial Ethereum casino with ETH used only as payment rail. All balances, accounting, game logic, controls, and operations are off-chain with financial-grade auditability.',
      implementation: [
        'Minimum deposit policy fixed at 0.04 ETH.',
        'Withdrawal unlock requires eligible wagering volume >= 10x cumulative deposits.',
        'All withdrawals are manual/admin-approved with full audit trail.',
      ],
    },
    {
      id: 'system-diagram',
      title: 'High-level system diagram (textual)',
      content:
        'Next.js UI -> Nginx/Gateway -> Express API + WebSocket gateway -> Postgres + Redis + background workers -> Ethereum RPC provider via ethers.js.',
      implementation: [
        'Cloudflare edge in front of gateway for WAF, rate limits, and DDoS protection.',
        'Workers handle deposit indexing, reconciliation, risk scoring, and withdrawal queueing.',
      ],
    },
    {
      id: 'service-breakdown',
      title: 'Service breakdown and responsibilities',
      content: 'Separation by domain and failure boundaries for safety and scale.',
      implementation: [
        'Auth/Profile: sessions, KYC tier, RBAC, admin 2FA.',
        'Ledger service: immutable journal writes + projected balances.',
        'Game engine: deterministic resolver modules (dice/crash/plinko/roulette/blackjack).',
        'Payment rail: deposit monitor + confirmation indexer + payout broadcaster.',
        'Risk/Ops: anomaly detection and manual withdrawal governance.',
      ],
    },
    {
      id: 'database-ledger',
      title: 'Database schema and ledger model',
      content: 'PostgreSQL is source of financial truth with immutable double-entry bookkeeping.',
      implementation: [
        'Tables: users, accounts, journal_entries, journal_lines, deposits, bets, outcomes, wager_progress, withdrawals, admin_actions, risk_flags.',
        'journal_entries.idempotency_key UNIQUE for replay protection.',
        'deposits(tx_hash, log_index) UNIQUE for deposit credit idempotency.',
      ],
    },
    {
      id: 'core-workflows',
      title: 'Core workflows (deposit, bet, payout, withdrawal)',
      content: 'All financial state transitions are atomic and auditable.',
      implementation: [
        'Deposit: detect -> wait confirmations -> idempotent credit via ledger transaction.',
        'Bet: reserve stake -> deterministic resolve -> settle ledger lines -> publish events.',
        'Withdrawal: policy checks -> queue Pending -> manual approval state machine to Paid.',
      ],
    },
    {
      id: 'provably-fair',
      title: 'Provably fair implementation details',
      content: 'Off-chain verifiable RNG with server-seed commitments and user client seeds.',
      implementation: [
        'Formula: SHA256(serverSeed + clientSeed + nonce).',
        'Seed lifecycle: commit hash publish -> rotate -> reveal previous seed.',
      ],
    },
    {
      id: 'realtime-scaling',
      title: 'Real-time design and scaling',
      content: 'WebSocket channels for global bets, win ticker, leaderboards, chat, and admin operations.',
      implementation: [
        'Redis Streams for ordered replay; pub/sub for low-latency fanout.',
        'Reconnect/resync by last_event_id with replay window.',
      ],
    },
    {
      id: 'frontend-design',
      title: 'Frontend design system + UX behaviors',
      content: 'Cyber-lux design with calm trust-first messaging and transparent status communication.',
      implementation: [
        'Next.js App Router + Tailwind + Framer Motion + Zustand + React Three Fiber.',
        'Mobile gracefully degrades from 3D effects to lightweight 2D gradients.',
      ],
    },
    {
      id: 'trust-retention-growth',
      title: 'Trust, retention, and growth systems',
      content: 'Ethical engagement systems focused on transparency over coercion.',
      implementation: [
        'Live payout feed, fairness hub, weekly stats dashboard.',
        'Cosmetic XP levels/VIP tiers, seasonal competitions, and referral earnings view.',
      ],
    },
    {
      id: 'admin-center',
      title: 'Admin control center',
      content: 'Finance/risk/game-control ops with immutable operator accountability.',
      implementation: [
        'Withdrawal queue with Pending -> Reviewing -> Approved -> Paid flow (+ Rejected/On Hold).',
        'Reason-required overrides with admin action logging and report export.',
      ],
    },
    {
      id: 'security-observability',
      title: 'Security hardening + observability + deployment strategy',
      content: 'Real-money posture using defense in depth and operational rigor.',
      implementation: [
        'Rate limits, CSRF/session hardening, HMAC internal signatures, key rotation.',
        'Structured logs + correlation IDs + reconciliation jobs + anomaly alerts.',
        'Dev/staging/prod isolation and rolling deployment strategy.',
      ],
    },
    {
      id: 'roadmap-tradeoffs',
      title: 'Phased roadmap and trade-offs',
      content: 'Incremental maturity path from MVP to scale with explicit trade-off tracking.',
      implementation: [
        'MVP -> stabilization -> differentiation -> scale phases.',
        'Trade-off: centralized custody improves UX but increases compliance/operational burden.',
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

  return app;
}
