import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "XAI_API_KEY is not configured." },
      { status: 503 },
    );
  }

  let candidates: unknown;
  try {
    ({ candidates } = await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!Array.isArray(candidates) || candidates.length === 0) {
    return NextResponse.json(
      { error: "candidates must be a non-empty array." },
      { status: 400 },
    );
  }

  const prompt =
    "Analyze the supplied meme-token screening candidates. " +
    "Do not claim certainty or guarantee returns. Treat this as risk analysis, not financial advice. " +
    "Return JSON only using this shape: " +
    '{"summary":"...","proposals":[{"symbol":"...","action":"WATCH|BUY_PROPOSAL|NO_TRADE","confidence":"LOW|MEDIUM|HIGH","rationale":"...","risks":["..."],"invalidations":["..."]}]}. ' +
    "For BUY_PROPOSAL, only suggest a human review and never claim execution. " +
    `Candidates: ${JSON.stringify(candidates.slice(0, 30))}`;

  const response = await fetch("https://api.grok.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.XAI_MODEL ?? "grok-4.7",
      input: prompt,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    return NextResponse.json(
      { error: "Grok request failed.", detail: detail.slice(0, 1000) },
      { status: 502 },
    );
  }

  const payload = await response.json();
  const output =
    typeof payload.output_text === "string"
      ? payload.output_text
      : JSON.stringify(payload.output ?? payload);

  try {
    const start = output.indexOf("{");
    const end = output.lastIndexOf("}");
    return NextResponse.json(
      start >= 0 && end > start
        ? JSON.parse(output.slice(start, end + 1))
        : { summary: output, proposals: [] },
    );
  } catch {
    return NextResponse.json({ summary: output, proposals: [] });
  }
}
