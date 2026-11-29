import { NextResponse } from "next/server";
import { resolveApiKey } from "@/lib/gemini";

export async function GET(request: Request) {
  const headerKey = request.headers.get("x-gemini-api-key");
  return NextResponse.json({
    serverConfigured: Boolean(resolveApiKey(null)),
    activeConfigured: Boolean(resolveApiKey(headerKey)),
    hfConfigured: Boolean((process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY || "").trim()),
    model: process.env.GEMINI_MODEL || "gemini-3.1-flash-lite",
  });
}
