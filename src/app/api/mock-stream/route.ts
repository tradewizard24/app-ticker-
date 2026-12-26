const symbols = [
  "PUMP",
  "MOON",
  "WAVE",
  "SOLCAT",
  "MEME",
  "BONK2",
  "ROCKET",
  "TURBO",
  "DEGEN",
  "PEPE2",
  "CATG",
  "DOGE2",
];

function mockSignal(index: number) {
  const symbol = symbols[index % symbols.length];
  const tick = Date.now() / 1000;

  return {
    symbol,
    price: 0.000001 + ((Math.sin(tick + index) + 1) * 0.000002),
    change1h: 120 + ((index * 217 + Math.floor(tick)) % 2900),
    change24h: 180 + ((index * 419 + Math.floor(tick)) % 7600),
    buys: 105 + ((index * 173 + Math.floor(tick)) % 1200),
    devHolding: 1 + ((index * 0.17 + (tick % 1)) % 2),
    rsi: 31 + ((tick + index * 7) % 55),
    buyVolume: 600 + ((index * 137 + Math.floor(tick)) % 900),
    sellVolume: 300 + ((index * 53 + Math.floor(tick)) % 500),
    volume24h: 250000 + ((index * 8311 + Math.floor(tick * 10)) % 900000),
    aboveCloud: index % 3 !== 1,
    sarBelowPrice: index % 4 !== 2,
    interval: "1m",
    updatedAt: new Date().toISOString().slice(11, 19),
  };
}

export async function GET(request: Request) {
  let index = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      const send = () => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(mockSignal(index))}\n\n`),
        );
        index += 1;
      };

      send();
      timer = setInterval(send, 1200);
    },
    cancel() {
      if (timer) clearInterval(timer);
    },
  });

  request.signal.addEventListener("abort", () => {
    if (timer) clearInterval(timer);
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
