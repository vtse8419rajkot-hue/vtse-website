import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAITraining, saveAITraining, DEFAULT_TRAINING, type AITraining } from "@/lib/ai-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET: return current training settings + defaults
export async function GET() {
  try {
    const admin = await getSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const training = await getAITraining();
    return NextResponse.json({ training, defaults: DEFAULT_TRAINING });
  } catch (e: any) {
    console.error("[ai-training GET]", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT: save training settings (receives partial updates)
export async function PUT(req: NextRequest) {
  try {
    const admin = await getSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    // Validate and sanitize input
    const updates: Record<string, any> = {};
    const allowedKeys: (keyof AITraining)[] = [
      "customInstructions", "language", "tone", "responseLength", "greeting",
      "customGreeting", "autoInclude", "forbiddenTopics", "recommendationStrategy",
      "quickReplies", "rules",
    ];

    for (const key of allowedKeys) {
      if (key in body) {
        updates[key] = body[key];
      }
    }

    await saveAITraining(updates);
    return NextResponse.json({ ok: true, updated: Object.keys(updates) });
  } catch (e: any) {
    console.error("[ai-training PUT]", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
