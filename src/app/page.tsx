"use client";

import { useEffect, useState } from "react";

type Signal = {
  symbol: string;
  price: number;
  change1h: number;
  change24h: number;
  buys: number;
  devHolding: number;
  rsi: number;
  buyVolume: number;
  sellVolume: number;
  volume24h: number;
  aboveCloud: boolean;
  sarBelowPrice: boolean;
  interval: string;
  updatedAt: string;
};

type Proposal = {
  symbol: string;
  action: "WATCH" | "BUY_PROPOSAL" | "NO_TRADE";
  confidence: "LOW" | "MEDIUM" | "HIGH";
  rationale: string;
  risks: string[];
  invalidations: string[];
};

export default function Home() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [connected, setConnected] = useState(false);
  const [analysis, setAnalysis] = useState<{
    summary?: string;
    proposals?: Proposal[];
    error?: string;
  } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [approved, setApproved] = useState<string[]>([]);

  useEffect(() => {
    const events = new EventSource("/api/mock-stream");

    events.onopen = () => setConnected(true);
    events.onerror = () => setConnected(false);
    events.onmessage = (event) => {
      const signal = JSON.parse(event.data) as Signal;
      setSignals((current) => [
        signal,
        ...current.filter((item) => item.symbol !== signal.symbol),
      ].slice(0, 12));
    };

    return () => events.close();
  }, []);

  async function analyzeWithGrok() {
    setAnalyzing(true);
    setAnalysis(null);
    try {
      const response = await fetch("/api/grok-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidates: signals }),
      });
      setAnalysis(await response.json());
    } catch {
      setAnalysis({ summary: "Could not reach the Grok analysis endpoint." });
    } finally {
      setAnalyzing(false);
    }
  }

  function approve(symbol: string) {
    setApproved((current) =>
      current.includes(symbol) ? current : [...current, symbol],
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-6 py-10 text-zinc-100">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-cyan-400">
              Ticker-Bot 1
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Pump.fun momentum screener</h1>
          </div>
          <span className={`text-sm ${connected ? "text-emerald-400" : "text-amber-400"}`}>
            {connected ? "Mock stream connected" : "Mock stream disconnected"}
          </span>
        </header>

        <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          Screening and Grok analysis are informational only. No trade execution is
          connected. Human approval does not execute an order.
        </div>

        <section className="mb-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={analyzeWithGrok}
            disabled={analyzing || signals.length === 0}
            className="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-zinc-950 disabled:opacity-50"
          >
            {analyzing ? "Grok analyzing…" : "Analyze candidates with Grok"}
          </button>
          <p className="text-sm text-zinc-400">
            Mock candidates: {signals.length}; targets over 100 buys and 1–3% dev holdings.
          </p>
        </section>

        {analysis && (
          <section className="mb-8 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-5">
            <h2 className="text-xl font-semibold">Grok risk review</h2>
            <p className="mt-2 text-sm text-zinc-300">{analysis.summary}</p>
            {analysis.error && (
              <p className="mt-3 text-sm text-red-300">{analysis.error}</p>
            )}
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {analysis.proposals?.map((proposal) => (
                <article key={proposal.symbol} className="rounded-lg border border-zinc-700 p-4">
                  <div className="flex justify-between gap-3">
                    <h3 className="font-semibold">{proposal.symbol}</h3>
                    <span className="text-xs text-zinc-400">
                      {proposal.action} · {proposal.confidence}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-zinc-300">{proposal.rationale}</p>
                  {proposal.action === "BUY_PROPOSAL" && (
                    <button
                      type="button"
                      onClick={() => approve(proposal.symbol)}
                      className="mt-3 rounded border border-amber-400 px-3 py-1 text-sm text-amber-300"
                    >
                      {approved.includes(proposal.symbol)
                        ? "Locally approved; execution disabled"
                        : "Record human approval"}
                    </button>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="grid gap-4 md:grid-cols-2">
          {signals.map((signal) => {
            const buyShare = signal.buyVolume / (signal.buyVolume + signal.sellVolume);
            return (
              <article key={signal.symbol} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-semibold">{signal.symbol}</h2>
                    <p className="text-sm text-zinc-400">{signal.interval} · {signal.updatedAt}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono">${signal.price.toFixed(8)}</p>
                    <p className="text-emerald-400">1h +{signal.change1h.toFixed(0)}%</p>
                    <p className="text-emerald-300">24h +{signal.change24h.toFixed(0)}%</p>
                  </div>
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-zinc-500">Buys</dt><dd>{signal.buys}</dd></div>
                  <div><dt className="text-zinc-500">Dev holdings</dt><dd>{signal.devHolding.toFixed(2)}%</dd></div>
                  <div><dt className="text-zinc-500">RSI</dt><dd>{signal.rsi.toFixed(1)}</dd></div>
                  <div><dt className="text-zinc-500">Buy share</dt><dd>{(buyShare * 100).toFixed(1)}%</dd></div>
                  <div><dt className="text-zinc-500">24h volume</dt><dd>${signal.volume24h.toLocaleString()}</dd></div>
                  <div><dt className="text-zinc-500">Above cloud / SAR</dt><dd>{signal.aboveCloud ? "Yes" : "No"} / {signal.sarBelowPrice ? "Yes" : "No"}</dd></div>
                </dl>
              </article>
            );
          })}
        </section>

        {signals.length === 0 && (
          <p className="rounded-xl border border-zinc-800 p-8 text-center text-zinc-500">
            Waiting for mock market events…
          </p>
        )}
      </div>
    </main>
  );
}
