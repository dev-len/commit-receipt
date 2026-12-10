"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Receipt } from "@/lib/receipt";
import { NO_COMMITS, won } from "@/lib/receipt";
import { type Dictionary, getDictionary, itemLabel, type Locale, LOCALE_COOKIE, LOCALES } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";

type RailEntry = {
  key: string;
  login: string;
  total: number;
  avatar: string;
  receipt: Receipt;
  createdAt?: string;
};

type ReceiptRow = {
  id: number;
  login: string;
  data: Receipt;
  created_at: string;
};

function rowToEntry(row: ReceiptRow): RailEntry {
  return {
    key: String(row.id),
    login: row.login,
    total: row.data.total,
    avatar: row.data.avatar,
    receipt: row.data,
    createdAt: row.created_at,
  };
}

function localEntry(receipt: Receipt): RailEntry {
  return {
    key: `local-${receipt.receiptNo}-${receipt.printedAt}`,
    login: receipt.login,
    total: receipt.total,
    avatar: receipt.avatar,
    receipt,
    createdAt: receipt.printedAt,
  };
}

function mergeEntries(entries: RailEntry[]) {
  const seen = new Set<string>();
  return entries
    .filter((entry) => {
      const id = entry.login.toLowerCase();
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .slice(0, 20);
}

export default function ReceiptApp({ initialLocale }: { initialLocale: Locale }) {
  const searchParams = useSearchParams();
  const initialUser = searchParams.get("u") || "";
  const [locale, setLocale] = useState(initialLocale);
  const t = getDictionary(locale);
  const [input, setInput] = useState(initialUser);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [rail, setRail] = useState<RailEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const autoStarted = useRef(false);

  const printReceipt = useCallback(async (loginRaw: string) => {
    const login = loginRaw.trim().replace(/^@/, "");
    if (!login) {
      setError(t.errors.empty);
      inputRef.current?.focus();
      return;
    }
    setLoading(true);
    setError("");
    setCopied(false);
    try {
      const res = await fetch(`/api/receipt?u=${encodeURIComponent(login)}`, { cache: "no-store" });
      const body = (await res.json()) as { receipt?: Receipt; error?: string; code?: string };
      if (!res.ok || !body.receipt) throw new Error((body.code && t.errors[body.code]) || body.error || t.errors.printer);
      const nextReceipt = body.receipt;
      setReceipt(nextReceipt);
      setRail((current) => mergeEntries([localEntry(nextReceipt), ...current]));
      window.history.replaceState(null, "", `/?u=${encodeURIComponent(nextReceipt.login)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errors.printer);
    } finally {
      setLoading(false);
    }
  }, [t]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void printReceipt(input);
  }

  async function copyLink() {
    if (!receipt) return;
    const url = `${window.location.origin}/?u=${encodeURIComponent(receipt.login)}&lang=${locale}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt(t.copyPrompt, url);
    }
  }

  function changeLocale(next: Locale) {
    setLocale(next);
    const url = new URL(window.location.href);
    url.searchParams.delete("lang");
    window.history.replaceState(null, "", url.pathname + url.search);
  }

  function printAnother() {
    setReceipt(null);
    setInput("");
    setError("");
    window.history.replaceState(null, "", "/");
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  useEffect(() => {
    const root = document.documentElement;
    if (root.lang === locale) return;
    root.lang = locale;
    document.title = getDictionary(locale).title;
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  }, [locale]);

  useEffect(() => {
    if (!initialUser || autoStarted.current) return;
    autoStarted.current = true;
    void printReceipt(initialUser);
  }, [initialUser, printReceipt]);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;

    client
      .from("receipts")
      .select("id,login,data,created_at")
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (!active || !data) return;
        setRail((current) => mergeEntries([...(data as ReceiptRow[]).map(rowToEntry), ...current]));
      });

    const moveToFront = (payload: { new: unknown }) => {
      const entry = rowToEntry(payload.new as ReceiptRow);
      setRail((current) => mergeEntries([entry, ...current]));
    };

    const channel = client
      .channel("receipts-rail")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "receipts" }, moveToFront)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "receipts" }, moveToFront)
      .subscribe();

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, []);

  return (
    <main className="min-h-screen overflow-hidden bg-[#111112] text-zinc-100">
      <div className="pointer-events-none fixed inset-0 opacity-40 [background:radial-gradient(circle_at_20%_0%,#ef444422,transparent_28%),radial-gradient(circle_at_80%_20%,#facc1518,transparent_26%),linear-gradient(#ffffff08_1px,transparent_1px),linear-gradient(90deg,#ffffff08_1px,transparent_1px)] [background-size:auto,auto,44px_44px,44px_44px]" />

      <section className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.32em] text-red-400">Seoul Builder Day</p>
            <h1 className="mt-1 whitespace-nowrap text-2xl font-black tracking-tight sm:text-4xl">CommitReceipt 🧾</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden rounded-full border border-yellow-300/30 bg-yellow-300/10 px-4 py-2 text-sm font-bold text-yellow-200 sm:block">
              {t.liveRailBadge}
            </div>
            <div role="group" aria-label={t.languageLabel} className="flex shrink-0 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.06] p-1 text-xs font-black">
              {LOCALES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => changeLocale(option)}
                  aria-pressed={locale === option}
                  aria-label={option === "en" ? "English" : "한국어"}
                  className={`rounded-full px-2.5 py-1.5 sm:px-3 transition ${locale === option ? "bg-zinc-100 text-zinc-950" : "text-zinc-400 hover:text-zinc-100"}`}
                >
                  {option === "en" ? "EN" : <><span className="sm:hidden">KO</span><span className="hidden sm:inline">한국어</span></>}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="grid flex-1 gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_330px]">
          <section className="flex flex-col items-center">
            <form onSubmit={onSubmit} className="w-full max-w-2xl rounded-3xl border border-white/10 bg-white/[0.06] p-3 shadow-2xl shadow-black/30 backdrop-blur">
              <label htmlFor="github-user" className="sr-only">{t.usernameLabel}</label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="github-user"
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={t.usernameLabel}
                  autoFocus
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className="min-h-14 flex-1 rounded-2xl border border-white/10 bg-black/40 px-5 font-mono text-xl text-white outline-none transition placeholder:text-zinc-600 focus:border-red-400 focus:ring-4 focus:ring-red-500/20"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-14 rounded-2xl bg-red-500 px-7 text-lg font-black tracking-tight text-white shadow-lg shadow-red-950/40 transition hover:bg-red-400 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                >
                  {loading ? t.printing : t.print}
                </button>
              </div>
              <p className="mt-2 px-2 text-xs text-zinc-500">{t.tagline}</p>
            </form>

            {rail.length > 0 && (
              <div className="mt-4 flex w-full max-w-2xl gap-2 overflow-x-auto pb-1 lg:hidden" aria-label={t.recentOrders}>
                {rail.slice(0, 5).map((entry) => (
                  <button
                    key={`strip-${entry.key}`}
                    onClick={() => {
                      setReceipt(entry.receipt);
                      setInput(entry.login);
                      window.history.replaceState(null, "", `/?u=${encodeURIComponent(entry.login)}`);
                    }}
                    className="rail-card flex min-w-36 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.07] p-2 text-left"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={entry.avatar} alt="" className="h-8 w-8 rounded-full bg-zinc-800" />
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-xs font-bold">@{entry.login}</span>
                      <span className="block text-[10px] text-yellow-200">{won(entry.total)}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {error && <div className="mt-4 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200">{error}</div>}

            <div className="relative mt-5 flex min-h-[520px] w-full max-w-2xl flex-1 items-start justify-center">
              {!receipt && !loading && (
                <div className="mt-16 text-center text-zinc-500">
                  <div className="text-7xl">🧾</div>
                  <p className="mt-4 font-mono text-sm uppercase tracking-[0.3em]">{t.waiting}</p>
                </div>
              )}

              {loading && (
                <div className="mt-20 flex flex-col items-center gap-4 text-zinc-300">
                  <div className="h-4 w-72 rounded-b-xl bg-zinc-800 shadow-inner shadow-black" />
                  <div className="paper-feed h-28 w-72 bg-zinc-100" />
                  <p className="animate-pulse font-mono text-sm tracking-[0.28em] text-red-300">{t.printingCommits}</p>
                </div>
              )}

              {receipt && !loading && <ReceiptPaper key={`${receipt.receiptNo}-${receipt.printedAt}`} receipt={receipt} t={t} />}
            </div>

            {receipt && !loading && (
              <div className="mb-3 flex flex-wrap items-center justify-center gap-3">
                <button onClick={copyLink} className="rounded-full bg-zinc-100 px-5 py-3 text-sm font-black text-zinc-950 transition hover:bg-white active:scale-95">
                  {copied ? t.copied : t.copyLink}
                </button>
                <button onClick={printAnother} className="rounded-full border border-white/15 px-5 py-3 text-sm font-black text-zinc-200 transition hover:bg-white/10 active:scale-95">
                  {t.printAnother}
                </button>
              </div>
            )}
          </section>

          <aside className="min-h-72 rounded-3xl border border-white/10 bg-black/30 p-4 shadow-2xl shadow-black/30 backdrop-blur lg:max-h-[calc(100vh-130px)]">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.28em] text-red-300">live rail</p>
                <h2 className="text-xl font-black">{t.railTitle}</h2>
              </div>
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
              </span>
            </div>

            <div className="rail-scroll grid max-h-80 gap-3 overflow-y-auto pr-1 lg:max-h-[calc(100vh-230px)]">
              {rail.length === 0 && (
                <div className="rounded-2xl border border-dashed border-white/15 p-5 text-sm leading-6 text-zinc-500">
                  {t.railEmpty}
                </div>
              )}
              {rail.map((entry) => (
                <button
                  key={entry.key}
                  onClick={() => {
                    setReceipt(entry.receipt);
                    setInput(entry.login);
                    window.history.replaceState(null, "", `/?u=${encodeURIComponent(entry.login)}`);
                  }}
                  className="rail-card flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 text-left transition hover:border-red-300/50 hover:bg-white/[0.1]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={entry.avatar} alt="" className="h-11 w-11 rounded-full border border-white/15 bg-zinc-800" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-sm font-bold text-zinc-100">@{entry.login}</span>
                    <span className="mt-1 block text-xs text-zinc-500">{t.receipt.total} <b className="text-yellow-200">{won(entry.total)}</b></span>
                  </span>
                  <span className="text-xl">🧾</span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}

function ReceiptPaper({ receipt, t }: { receipt: Receipt; t: Dictionary }) {
  const printedAt = new Intl.DateTimeFormat(t.receipt.dateLocale, {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(receipt.printedAt));
  const barcodeSeed = `${receipt.receiptNo}${receipt.login}`.repeat(3).slice(0, 36);

  return (
    <article className="receipt-print relative w-[min(88vw,350px)] font-mono text-zinc-900 drop-shadow-2xl">
      <div className="mx-auto h-4 w-72 rounded-b-xl bg-zinc-800 shadow-inner shadow-black" />
      <div className="receipt-paper bg-[#fbfaf4] px-5 py-6">
        <div className="text-center">
          <p className="text-lg font-black tracking-tight">{t.receipt.store}</p>
          <p className="mt-1 text-xs font-bold">{t.receipt.branch}</p>
          <div className="my-3 border-t border-dashed border-zinc-500" />
          <div className="flex justify-between text-[11px]"><span>NO. {receipt.receiptNo}</span><span>{printedAt} KST</span></div>
          <div className="mt-1 flex justify-between text-[11px]"><span>{t.receipt.cashier}</span><span>@{receipt.login}</span></div>
        </div>

        <div className="my-4 border-t border-dashed border-zinc-500" />
        <div className="space-y-2 text-xs">
          {receipt.items.map((item) => (
            <div key={item.name} className="grid grid-cols-[1fr_auto_auto] gap-2">
              <span className="break-words">{itemLabel(item, t)}</span>
              <span className="text-right">x{item.qty}</span>
              <span className="w-16 text-right">{won(item.qty * item.price)}</span>
            </div>
          ))}
        </div>
        <div className="my-4 border-t border-dashed border-zinc-500" />

        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span>{t.receipt.subtotal}</span><span>{won(receipt.subtotal)}</span></div>
          <div className="flex justify-between"><span>{t.receipt.vat}</span><span>{won(receipt.tax)}</span></div>
          <div className="mt-2 flex justify-between border-y-2 border-zinc-900 py-2 text-xl font-black"><span>{t.receipt.total}</span><span>{won(receipt.total)}</span></div>
        </div>

        <div className="mt-4 space-y-2 text-[11px] leading-5">
          <div className="flex justify-between gap-3"><span>{t.receipt.commits}</span><b>{receipt.commits === 100 ? "100+" : receipt.commits}</b></div>
          <div className="flex justify-between gap-3"><span>{t.receipt.topLanguage}</span><b>{receipt.topLanguage}</b></div>
          <div>
            <p className="font-bold">{t.receipt.worst}</p>
            <p className="mt-1 break-words rounded bg-zinc-900/5 p-2">“{receipt.worstMessage === NO_COMMITS ? t.receipt.noCommits : receipt.worstMessage}”</p>
          </div>
        </div>

        <div className="mt-5 flex h-12 items-end justify-center gap-[2px] overflow-hidden" aria-hidden>
          {Array.from(barcodeSeed).map((char, index) => (
            <span key={`${char}-${index}`} className="bg-zinc-950" style={{ width: `${(char.charCodeAt(0) % 4) + 1}px`, height: `${72 + (char.charCodeAt(0) % 24)}%` }} />
          ))}
        </div>
        <p className="mt-2 text-center text-[10px] tracking-[0.35em]">{receipt.receiptNo}</p>
        <div className="my-4 border-t border-dashed border-zinc-500" />
        <p className="text-center text-[9px] text-zinc-600">{t.receipt.noRefunds}</p>
        <p className="mt-2 text-center text-sm font-black">감사합니다</p>
        <p className="mt-1 text-center text-[10px]">Thank you for shipping</p>
      </div>
      <div className="zigzag h-4 w-full bg-[#fbfaf4]" />
    </article>
  );
}
