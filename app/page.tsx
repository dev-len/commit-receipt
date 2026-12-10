import { Suspense } from "react";
import ReceiptApp from "./receipt-app";

function LoadingShell() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#111112] text-zinc-100">
      <div className="text-center">
        <div className="text-6xl">🧾</div>
        <p className="mt-4 font-mono text-sm uppercase tracking-[0.3em] text-zinc-500">warming up printer</p>
      </div>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<LoadingShell />}>
      <ReceiptApp />
    </Suspense>
  );
}
