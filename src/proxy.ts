import { codes, languageIndex } from "./languages";
import { NextRequest, NextResponse } from "next/server";
export function proxy(req: NextRequest) {
  const lang =
    codes[languageIndex(req.cookies.get("language")?.value ?? "") ?? 1];
  const dest = req.nextUrl.clone();
  dest.pathname = "/" + lang + "/";
  const response = NextResponse.redirect(dest, 302);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/"] };
