export type ItemId =
  | "fix"
  | "wip"
  | "typo"
  | "revert"
  | "merge"
  | "final"
  | "please"
  | "asdf"
  | "ai"
  | "lateNight"
  | "weekend"
  | "regular"
  | "empty";

export type LineItem = { id?: ItemId; name: string; qty: number; price: number };

export const NO_COMMITS = "(no commits found)";

export const ITEM_NAMES: Record<ItemId, string> = {
  fix: "Fix 볶음밥 (fix)",
  wip: "WIP 김밥 (wip)",
  typo: "Typo 떡볶이 (typo)",
  revert: "Revert 라면 (revert)",
  merge: "Merge 비빔밥 (merge)",
  final: "Final_final 소주 (final)",
  please: "Please work 기도 (please)",
  asdf: "asdf 아메리카노 (no idea)",
  ai: "AI 공기밥 (claude/gpt/ai)",
  lateNight: "새벽 야식 (00–05 KST commits)",
  weekend: "주말 출근 수당 (weekend)",
  regular: "기본 커밋 (regular)",
  empty: "빈 장바구니 (no public commits)",
};

const item = (id: ItemId, qty: number, price: number): LineItem => ({ id, name: ITEM_NAMES[id], qty, price });

export type Receipt = {
  login: string;
  name: string;
  avatar: string;
  items: LineItem[];
  subtotal: number;
  tax: number;
  total: number;
  commits: number;
  topLanguage: string;
  worstMessage: string;
  lateNight: number;
  receiptNo: string;
  printedAt: string;
};

type Commit = { message: string; date: string; repo: string };

const RULES: { id: ItemId; test: RegExp; price: number }[] = [
  { id: "fix", test: /\bfix(e[sd])?\b/i, price: 3500 },
  { id: "wip", test: /\bwip\b/i, price: 2500 },
  { id: "typo", test: /\btypo/i, price: 4000 },
  { id: "revert", test: /\brevert/i, price: 5000 },
  { id: "merge", test: /^merge/i, price: 1500 },
  { id: "final", test: /final/i, price: 6000 },
  { id: "please", test: /please|pls|plz|work\?|why/i, price: 7000 },
  { id: "asdf", test: /^(asdf|test|tmp|temp|update|\.|-|wip)$|\bupdate\b/i, price: 4500 },
  { id: "ai", test: /\b(claude|gpt|copilot|cursor|ai)\b/i, price: 1000 },
];

function kstHour(iso: string) {
  return (new Date(iso).getUTCHours() + 9) % 24;
}

export function buildReceipt(
  user: { login: string; name: string | null; avatar_url: string },
  commits: Commit[],
  topLanguage: string,
): Receipt {
  const items: LineItem[] = [];
  const ruleCounts = RULES.map(() => 0);
  let categorized = 0;
  for (const commit of commits) {
    const firstLine = commit.message.split("\n")[0];
    const ruleIndex = RULES.findIndex((rule) => rule.test.test(firstLine));
    if (ruleIndex >= 0) {
      ruleCounts[ruleIndex] += 1;
      categorized += 1;
    }
  }
  RULES.forEach((rule, index) => {
    const qty = ruleCounts[index];
    if (qty) items.push(item(rule.id, qty, rule.price));
  });
  const lateNight = commits.filter((c) => {
    const h = kstHour(c.date);
    return h >= 0 && h < 5;
  }).length;
  if (lateNight) items.push(item("lateNight", lateNight, 8000));
  const weekend = commits.filter((c) => {
    const d = new Date(new Date(c.date).getTime() + 9 * 3600e3).getUTCDay();
    return d === 0 || d === 6;
  }).length;
  if (weekend) items.push(item("weekend", weekend, 3000));

  const firstLines = commits.map((c) => c.message.split("\n")[0].trim()).filter(Boolean);
  const worst = firstLines.length
    ? firstLines.reduce((a, b) => (b.length < a.length ? b : a))
    : NO_COMMITS;
  const rest = commits.length - categorized;
  if (rest > 0) items.push(item("regular", rest, 1000));
  if (!items.length) items.push(item("empty", 1, 0));

  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  const tax = Math.round(subtotal * 0.1);
  const now = new Date();
  return {
    login: user.login,
    name: user.name || user.login,
    avatar: user.avatar_url,
    items,
    subtotal,
    tax,
    total: subtotal + tax,
    commits: commits.length,
    topLanguage,
    worstMessage: worst,
    lateNight,
    receiptNo: String(Math.abs(hash(user.login + now.toISOString().slice(0, 13)))).slice(0, 8),
    printedAt: now.toISOString(),
  };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

export const won = (n: number) => "₩" + n.toLocaleString("ko-KR");
