'use client';

import { useEffect, useMemo, useState } from 'react';
import { BlueprintSectionCard } from '@/components/BlueprintSectionCard';
import { DepthBackdrop } from '@/components/DepthBackdrop';
import { useAppStore } from '@/lib/store';

type BlueprintResponse = {
  generatedAt: string;
  constraints: {
    minimumDepositEth: number;
    withdrawalUnlockMultiple: number;
    withdrawalsManualApproval: boolean;
    offChainAccountingOnly: boolean;
    onChainGameLogic: boolean;
  };
  sections: Array<{ id: string; title: string; content: string; implementation?: string[] }>;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';

export default function HomePage() {
  const { sections, setSections, events, pushEvent } = useAppStore();
  const [generatedAt, setGeneratedAt] = useState<string>('');

  useEffect(() => {
    fetch(`${API_BASE}/api/blueprint`)
      .then((res) => res.json())
      .then((data: BlueprintResponse) => {
        setSections(data.sections);
        setGeneratedAt(new Date(data.generatedAt).toLocaleString());
      })
      .catch(() => {
        setSections([]);
      });
  }, [setSections]);

  useEffect(() => {
    const socket = new WebSocket(`${API_BASE.replace('http', 'ws')}/ws/events`);
    socket.onmessage = (message) => {
      try {
        const event = JSON.parse(message.data);
        pushEvent(event);
      } catch {
        // no-op
      }
    };

    return () => socket.close();
  }, [pushEvent]);

  const stats = useMemo(
    () => [
      { label: 'Minimum Deposit', value: '0.04 ETH' },
      { label: 'Withdrawal Unlock', value: '10x Wager' },
      { label: 'Custody Model', value: 'Manual Approval' },
      { label: 'Accounting', value: 'Off-chain Ledger' },
    ],
    [],
  );

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-10 md:px-10">
      <DepthBackdrop />
      <section className="relative z-10 mx-auto max-w-6xl space-y-8">
        <header className="glass rounded-3xl p-6 md:p-8">
          <p className="text-xs uppercase tracking-[0.3em] text-neon">Production-Ready Blueprint</p>
          <h1 className="mt-3 text-3xl font-bold md:text-5xl">Centralized Ethereum Casino Platform</h1>
          <p className="mt-4 max-w-3xl text-slate-300">
            Node.js implementation scaffold with Express backend, Next.js premium UI shell, and real-time event surface.
            Ethereum is treated strictly as a payment rail while all game logic and accounting remain off-chain.
          </p>
          <p className="mt-3 text-xs text-slate-400">Blueprint generated: {generatedAt || 'loading...'}</p>
        </header>

        <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {stats.map((item) => (
            <div key={item.label} className="glass rounded-2xl p-4">
              <p className="text-xs uppercase text-slate-400">{item.label}</p>
              <p className="mt-1 text-lg font-semibold">{item.value}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-4">
            {sections.map((section, index) => (
              <BlueprintSectionCard
                key={section.id}
                index={index}
                title={section.title}
                content={section.content}
                implementation={section.implementation || []}
              />
            ))}
          </div>

          <aside className="glass sticky top-4 h-fit rounded-2xl p-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neon">Live Event Feed</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {events.length === 0 && <li className="text-slate-400">Waiting for websocket events...</li>}
              {events.map((event) => (
                <li key={event.sequence} className="rounded-xl border border-white/10 p-3">
                  <p className="font-medium">{event.type}</p>
                  <p className="text-slate-300">{event.payload.user} • {event.payload.game}</p>
                  <p className="text-neon">{event.payload.amountEth} ETH</p>
                </li>
              ))}
            </ul>
          </aside>
        </section>
      </section>
    </main>
  );
}
