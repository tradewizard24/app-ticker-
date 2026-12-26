# Ticker-Bot 1

An experimental Next.js momentum screener for meme tokens. The baseline
includes a mock Server-Sent Events stream, expanded candidate fields, and an
optional Grok risk-review integration.

## Current scope

- Mock real-time candidate updates through `/api/mock-stream`
- Candidate cards for 1-hour and 24-hour gains, buy count, developer holdings,
  RSI, buy/sell volume share, 24-hour volume, Ichimoku cloud position, and
  Parabolic SAR position
- Grok API analysis that returns structured WATCH / BUY_PROPOSAL / NO_TRADE
  proposals for human review
- Human approval is recorded locally in the current browser session only
- No trading or order execution is implemented or enabled

The mock stream is not a live DEX Screener feed. Production screening needs
additional data integrations: DEX pricing/liquidity from DEX Screener or an
equivalent source, Solana holder/developer holdings, and reliable buy/sell
trade aggregation. DexScreener data alone may not provide every required field.

The repository will eventually need a server-side PumpPortal WebSocket ingestion
layer. PumpPortal real-time token trade subscriptions require an API key and
funded linked wallet, and metered trade streams can incur usage charges. Keep
credentials in server environment variables and never expose or commit them.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Optional Grok analysis

Create a local `.env.local` file from [.env.example](.env.example):

```bash
cp .env.example .env.local
```

Add a server-side xAI API key to `.env.local`:

```dotenv
XAI_API_KEY=your_key_here
XAI_MODEL=grok-4.7
```

Restart Next.js after changing environment variables. The key is read only in
the server route `/api/grok-analysis` and must not use a `NEXT_PUBLIC` prefix.
Create keys in the xAI console and keep them private.

## Trading safety

Grok analysis is not an execution authorization or investment advice. The
current human-approval control is a UI-only action: it does not sign, submit,
or execute transactions. Real Solana execution would require a separately
reviewed wallet-signing/trading integration, explicit spending limits, quote and
slippage checks, on-device secret handling, audit logs, and a kill switch.

## Validation

```bash
npm run lint
npm run build
```

## Data and indicator notes

Define the exact indicator parameters, candle lookbacks, intervals, and buy/sell
aggregation rules before connecting production data. A screening result is not
an investment recommendation or guaranteed "buy point."
