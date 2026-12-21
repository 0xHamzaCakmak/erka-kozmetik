import type { NextRequest } from "next/server";
import { handle } from "../../../server/http";
import { download } from "../../../server/admin";
export function GET(r: NextRequest) {
  return handle(() => download(r));
}
