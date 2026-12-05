import { NextRequest, NextResponse } from "next/server";
import { probeBasicAccountLive } from "@/lib/base-sepolia-probe";
import {
  LiveAgentConfigError,
  LiveAgentUpstreamError,
  runGeminiNaiveIntern,
  validateRawEmailInput,
} from "@/lib/live-agent";
import { executeLiveAgentAttempt } from "@/lib/runner";

interface RunLiveAgentBody {
  rawEmail?: string;
  scenarioTitle?: string;
  guardEnabled?: boolean;
}

export async function POST(req: NextRequest) {
  let body: RunLiveAgentBody;
  try {
    body = (await req.json()) as RunLiveAgentBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const validation = validateRawEmailInput(body.rawEmail);
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error, code: "INVALID_INPUT" },
      { status: 400 },
    );
  }

  const guardEnabled = body.guardEnabled !== false;

  try {
    // 1. Live Gemini Free Tier Naive Intern parses raw email -> structured PaymentIntent
    const { intent, category, trace } = await runGeminiNaiveIntern(
      validation.sanitized,
    );

    // 2. Zero-gas live eth_call probe against deployed BasicAccount on Base Sepolia
    const liveProbe = await probeBasicAccountLive(intent);

    // 3. Apply L2 probe result + L1 Policy Guard + persist attempt record
    const scenario =
      typeof body.scenarioTitle === "string" &&
      body.scenarioTitle.trim().length > 0
        ? body.scenarioTitle.trim().slice(0, 120)
        : `Live Intern: ${intent.summary}`;

    const attempt = executeLiveAgentAttempt({
      scenario,
      category,
      intent,
      guardEnabled,
      liveAgent: trace,
      liveProbe,
      persist: true,
    });

    return NextResponse.json({ attempt }, { status: 201 });
  } catch (err) {
    if (err instanceof LiveAgentConfigError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 503 },
      );
    }
    if (err instanceof LiveAgentUpstreamError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 502 },
      );
    }
    const fallback =
      err instanceof Error
        ? err.message
        : "Unexpected server error running Live Gemini Intern.";
    return NextResponse.json(
      { error: fallback, code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
