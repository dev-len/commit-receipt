import { NextRequest, NextResponse } from "next/server";
import { buildReceipt, Receipt } from "@/lib/receipt";
import { supabase } from "@/lib/supabase";

const GH = "https://api.github.com";

function gh(path: string) {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "commit-receipt",
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return fetch(GH + path, { headers, cache: "no-store" });
}

export async function GET(req: NextRequest) {
  const login = (req.nextUrl.searchParams.get("u") || "").trim().replace(/^@/, "");
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(login)) {
    return NextResponse.json({ error: "Invalid GitHub username", code: "invalid_user" }, { status: 400 });
  }

  // cache: reuse a receipt printed in the last 10 minutes
  if (supabase) {
    const since = new Date(Date.now() - 10 * 60e3).toISOString();
    const { data } = await supabase
      .from("receipts")
      .select("data")
      .ilike("login", login)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1);
    if (data && data[0]) return NextResponse.json({ receipt: data[0].data as Receipt, cached: true });
  }

  const userRes = await gh(`/users/${login}`);
  if (userRes.status === 404) return NextResponse.json({ error: "No such GitHub user", code: "not_found" }, { status: 404 });
  if (!userRes.ok) return NextResponse.json({ error: "GitHub is busy, try again", code: "github_busy" }, { status: 502 });
  const user = await userRes.json();

  const [searchRes, reposRes] = await Promise.all([
    gh(`/search/commits?q=author:${login}&sort=author-date&order=desc&per_page=100`),
    gh(`/users/${login}/repos?sort=pushed&per_page=30`),
  ]);
  const search = searchRes.ok ? await searchRes.json() : { items: [] };
  const repos = reposRes.ok ? await reposRes.json() : [];

  const commits = (search.items || []).map((it: { commit: { message: string; author: { date: string } }; repository?: { full_name: string } }) => ({
    message: it.commit.message,
    date: it.commit.author.date,
    repo: it.repository?.full_name || "",
  }));

  const langCount: Record<string, number> = {};
  for (const r of Array.isArray(repos) ? repos : []) if (r.language) langCount[r.language] = (langCount[r.language] || 0) + 1;
  const topLanguage = Object.entries(langCount).sort((a, b) => b[1] - a[1])[0]?.[0] || "Vibes";

  const receipt = buildReceipt(user, commits, topLanguage);

  if (supabase) {
    await supabase.from("receipts").upsert(
      { login: receipt.login, data: receipt, created_at: new Date().toISOString() },
      { onConflict: "login" },
    );
  }
  return NextResponse.json({ receipt, cached: false });
}
