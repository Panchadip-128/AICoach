import { NextResponse } from "next/server";
import { getProviderStatus } from "@/lib/careerproof/providers";

export async function GET() {
  return NextResponse.json(getProviderStatus());
}
