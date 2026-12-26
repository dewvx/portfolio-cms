import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AmbientAura } from '@/components/public/AmbientAura';
import { SparkleStar } from '@/components/public/CraftOrnaments';

export default function NotFound() {
  return (
    <main className="obsidian-stage relative flex min-h-screen items-center justify-center overflow-hidden bg-[#09090B] px-4 py-16 text-[#F5F3EE] sm:px-6">
      <AmbientAura />

      <div className="aura-card relative z-10 w-full max-w-lg rounded-2xl px-6 py-14 text-center sm:px-10">
        <SparkleStar className="pointer-events-none absolute right-6 top-6 h-5 w-5 text-[#F5C451]" />
        <SparkleStar className="pointer-events-none absolute bottom-6 left-6 h-4 w-4 text-[#A855F7]" />

        <p className="font-display mb-4 inline-block rounded-full border border-[#F5C451]/35 bg-[#F5C451]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#F5C451]">
          Page Not Found
        </p>

        <h1 className="font-editorial text-gold-gradient text-8xl font-normal italic leading-none sm:text-9xl">
          404
        </h1>

        <h2 className="mt-4 text-xl font-bold text-[#F5F3EE] sm:text-2xl">
          ไม่พบหน้าที่คุณกำลังค้นหา
        </h2>
        <p className="mx-auto mt-3 mb-8 max-w-sm text-sm leading-relaxed text-zinc-400 sm:text-base">
          ลิงก์นี้อาจถูกย้าย ลบ หรือยังไม่เปิดเผยแพร่ต่อสาธารณะ ลองกลับไปดูผลงานทั้งหมดที่หน้าแรกครับ
        </p>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-[#F5C451] px-6 py-3 text-sm font-bold text-[#09090B] shadow-[0_0_24px_-6px_rgba(245,196,81,0.5)] transition-transform hover:-translate-y-0.5 hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/40"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>กลับสู่หน้าหลัก</span>
        </Link>
      </div>
    </main>
  );
}
