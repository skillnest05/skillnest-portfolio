import { NextResponse } from "next/server";
import { MEDIA_OPENAPI_SPEC } from "@/lib/media-openapi";

export async function GET() {
  return NextResponse.json(MEDIA_OPENAPI_SPEC, {
    headers: {
      "Cache-Control": "public, max-age=300",
    },
  });
}
