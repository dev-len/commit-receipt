import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/lib/i18n";
import ReceiptApp from "./receipt-app";

function LoadingShell({ label }: { label: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#111112] text-zinc-100">
      <div className="text-center">
        <div className="text-6xl">🧾</div>
        <p className="mt-4 font-mono text-sm uppercase tracking-[0.3em] text-zinc-500">{label}</p>
      </div>
    </main>
  );
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <Suspense fallback={<LoadingShell label={getDictionary(lang).warmingUp} />}>
      <ReceiptApp initialLocale={lang} />
    </Suspense>
  );
}
