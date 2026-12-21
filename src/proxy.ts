import { NextRequest, NextResponse } from "next/server";
export function proxy(req: NextRequest) {
  const lang = req.cookies.get("language")?.value === "tr" ? "tr" : "en";
  return NextResponse.redirect(new URL("/" + lang + "/", req.url), 302);
}
export const config = { matcher: ["/"] };
