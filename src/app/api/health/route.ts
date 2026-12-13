import { NextResponse } from "next/server";

export async function GET() {
  const dataSource =
    process.env.NEXT_PUBLIC_DATA_SOURCE === "supabase" ? "supabase" : "mock";

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    app: "ColdFresh",
    version: "0.1.0",
    dataSource,
  });
}
