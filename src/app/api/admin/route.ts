import type { NextRequest } from "next/server";
import { handle } from "../../../server/http";
import { dashboard, mutate } from "../../../server/admin";
export function GET(r: NextRequest) {
  return handle(() => dashboard(r));
}
export function POST(r: NextRequest) {
  return handle(() => mutate(r));
}
