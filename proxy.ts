import { NextRequest, NextResponse } from "next/server";
import { isLocale, LOCALE_COOKIE, LOCALES, pickLocale } from "@/lib/i18n";

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (LOCALES.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))) return;

  const param = searchParams.get("lang");
  const locale = isLocale(param)
    ? param
    : pickLocale(request.cookies.get(LOCALE_COOKIE)?.value, request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.rewrite(url);
  if (isLocale(param)) response.cookies.set(LOCALE_COOKIE, param, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
