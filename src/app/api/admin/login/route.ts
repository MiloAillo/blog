import { NextResponse } from "next/server";
import { COOKIE_NAME, checkPassword, createToken } from "@/lib/auth";

// In-memory brute-force guard. The site is behind a public tunnel, so the login
// route is the one endpoint an anonymous stranger can hit. Per-IP, sliding window.
const WINDOW = 10 * 60 * 1000;
const MAX_FAILS = 8;
const fails = new Map<string, { n: number; at: number }>();

// Second layer: a botnet rotating IPs never trips the per-IP counter. Count
// failures across ALL clients; past the threshold every attempt pays a delay,
// which caps any distributed guessing at a few tries per second worldwide.
const GLOBAL_WINDOW = 60 * 60 * 1000;
const GLOBAL_MAX = 50;
let globalFails = 0;
let globalWindowStart = Date.now();

function globalPenaltyMs() {
  if (Date.now() - globalWindowStart > GLOBAL_WINDOW) {
    globalFails = 0;
    globalWindowStart = Date.now();
  }
  if (globalFails < GLOBAL_MAX) return 0;
  // escalates with every extra failure, capped at 10s per attempt
  return Math.min(10000, 500 * (globalFails - GLOBAL_MAX + 1));
}

function clientIp(req: Request) {
  const h = req.headers;
  return (
    h.get("cf-connecting-ip") ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0].trim() ??
    "local"
  );
}

function blocked(ip: string) {
  const rec = fails.get(ip);
  if (!rec) return false;
  if (Date.now() - rec.at > WINDOW) {
    fails.delete(ip);
    return false;
  }
  return rec.n >= MAX_FAILS;
}

function recordFail(ip: string) {
  const rec = fails.get(ip);
  if (!rec || Date.now() - rec.at > WINDOW) fails.set(ip, { n: 1, at: Date.now() });
  else rec.n += 1;
  // keep the map from growing without bound
  if (fails.size > 500) {
    for (const [k, v] of fails) if (Date.now() - v.at > WINDOW) fails.delete(k);
  }
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (blocked(ip)) {
    return NextResponse.json(
      { error: "Too many attempts. Try again in 10 minutes." },
      { status: 429 },
    );
  }

  const penalty = globalPenaltyMs();
  if (penalty) await new Promise((r) => setTimeout(r, penalty));

  const { password } = await req.json().catch(() => ({ password: "" }));
  if (typeof password !== "string" || !checkPassword(password)) {
    recordFail(ip);
    globalFails += 1;
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  fails.delete(ip);
  globalFails = Math.max(0, globalFails - 1);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, await createToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 86400,
    // TLS terminates at the Cloudflare tunnel, so the app only ever sees http.
    secure: false,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
