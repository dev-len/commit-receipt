import { ITEM_NAMES, NO_COMMITS, type ItemId, type LineItem } from "@/lib/receipt";

export const LOCALES = ["en", "ko"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "lang";

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

export function pickLocale(cookie?: string | null, acceptLanguage?: string | null): Locale {
  if (isLocale(cookie)) return cookie;
  const preferred = (acceptLanguage || "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.slice(0, 2).toLowerCase(), q: q === undefined ? 1 : Number(q) || 0 };
    })
    .filter(({ q }) => q > 0)
    .sort((a, b) => b.q - a.q)
    .find(({ lang }) => isLocale(lang));
  return (preferred?.lang as Locale | undefined) ?? DEFAULT_LOCALE;
}

const en = {
  title: "CommitReceipt — your GitHub commits, printed",
  description: "Print your real GitHub commit history as a Korean convenience-store receipt.",
  languageLabel: "Language",
  liveRailBadge: "LIVE order rail",
  usernameLabel: "GitHub username",
  print: "PRINT 🧾",
  printing: "PRINTING…",
  tagline: "Your commits become a Korean convenience-store receipt in 5 seconds. No LLM, real GitHub data.",
  recentOrders: "Recent orders",
  waiting: "waiting for order",
  printingCommits: "PRINTING COMMITS…",
  warmingUp: "warming up printer",
  copyLink: "Copy link",
  copied: "Copied!",
  copyPrompt: "Copy this link",
  printAnother: "Print another",
  railTitle: "Order rail",
  railEmpty: "No orders on the rail yet. Print the first receipt and it shows up here in real time.",
  errors: {
    empty: "Enter a GitHub username",
    printer: "The printer jammed for a moment",
    invalid_user: "Invalid GitHub username",
    not_found: "No such GitHub user",
    github_busy: "GitHub is busy, try again",
  } as Record<string, string>,
  receipt: {
    store: "SEOUL BUILDER DAY STORE 편의점",
    branch: "Gangnam Finance Branch",
    cashier: "CASHIER",
    subtotal: "SUBTOTAL",
    vat: "VAT (Vibe Added Tax)",
    total: "TOTAL",
    commits: "COMMITS",
    topLanguage: "TOP LANGUAGE",
    worst: "WORST COMMIT MESSAGE",
    noCommits: NO_COMMITS,
    noRefunds: "NO REFUNDS FOR MERGE CONFLICTS",
    dateLocale: "en-US",
  },
  items: {
    fix: "Fix Fried Rice 볶음밥",
    wip: "WIP Gimbap 김밥",
    typo: "Typo Tteokbokki 떡볶이",
    revert: "Revert Ramyeon 라면",
    merge: "Merge Bibimbap 비빔밥",
    final: "Final_final Soju 소주",
    please: "Please-work Prayer 기도",
    asdf: "asdf Americano 아메리카노",
    ai: "AI Side Rice 공기밥",
    lateNight: "3AM Snack 새벽 야식 (00–05 KST)",
    weekend: "Weekend Shift Pay 주말 출근 수당",
    regular: "Regular Commit 기본 커밋",
    empty: "Empty Cart 빈 장바구니",
  } as Record<ItemId, string>,
};

export type Dictionary = typeof en;

const ko: Dictionary = {
  title: "CommitReceipt — 내 GitHub 커밋을 영수증으로",
  description: "진짜 GitHub 커밋 기록을 한국 편의점 영수증으로 출력해 보세요.",
  languageLabel: "언어",
  liveRailBadge: "LIVE 주문서 레일",
  usernameLabel: "GitHub 아이디",
  print: "출력 🧾",
  printing: "출력 중…",
  tagline: "5초면 당신의 커밋이 편의점 영수증이 됩니다. LLM 없음, 진짜 GitHub 데이터.",
  recentOrders: "최근 주문서",
  waiting: "주문 대기 중",
  printingCommits: "커밋 출력 중…",
  warmingUp: "프린터 예열 중",
  copyLink: "링크 복사",
  copied: "복사됨!",
  copyPrompt: "이 링크를 복사하세요",
  printAnother: "하나 더 출력",
  railTitle: "주문서 레일",
  railEmpty: "아직 걸린 주문서가 없습니다. 첫 영수증을 출력하면 여기에 실시간으로 걸립니다.",
  errors: {
    empty: "GitHub 아이디를 입력해 주세요",
    printer: "프린터가 잠시 멈췄습니다",
    invalid_user: "올바른 GitHub 아이디가 아닙니다",
    not_found: "존재하지 않는 GitHub 사용자입니다",
    github_busy: "GitHub 응답이 늦습니다. 잠시 후 다시 시도해 주세요",
  },
  receipt: {
    store: "SEOUL BUILDER DAY 편의점",
    branch: "강남파이낸스점",
    cashier: "계산원",
    subtotal: "소계",
    vat: "부가세 (바이브 부가세)",
    total: "합계",
    commits: "커밋 수",
    topLanguage: "주력 언어",
    worst: "최악의 커밋 메시지",
    noCommits: "(커밋 없음)",
    noRefunds: "머지 충돌은 환불되지 않습니다",
    dateLocale: "ko-KR",
  },
  items: ITEM_NAMES,
};

const DICTIONARIES: Record<Locale, Dictionary> = { en, ko };

export const getDictionary = (locale: Locale) => DICTIONARIES[locale];

const ID_BY_NAME = Object.fromEntries(Object.entries(ITEM_NAMES).map(([id, name]) => [name, id])) as Record<string, ItemId>;

export function itemLabel(item: LineItem, dict: Dictionary) {
  const id = item.id ?? ID_BY_NAME[item.name];
  return id ? dict.items[id] : item.name;
}
