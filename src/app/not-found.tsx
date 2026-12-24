import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BinderClip, SelectionHandles, SparkleStar } from '@/components/public/CraftOrnaments';

export default function NotFound() {
  return (
    <main className="blueprint-grid flex min-h-screen items-center justify-center px-4 py-16 sm:px-6">
      <div className="relative w-full max-w-lg">
        <div className="pointer-events-none absolute -top-7 left-1/2 z-20 -translate-x-1/2">
          <BinderClip color="pink" />
        </div>

        <div className="paper-sheet torn-paper relative rounded-2xl border-2 border-[#071A42] px-6 pb-12 pt-14 text-center sm:px-10">
          <div className="pointer-events-none absolute left-6 right-6 top-4 h-4 punch-holes opacity-70" />

          <SparkleStar
            className="pointer-events-none absolute right-6 top-10 h-6 w-6 text-[#FFD23F]"
          />
          <SparkleStar
            className="pointer-events-none absolute bottom-10 left-7 h-5 w-5 text-[#FF4FA3]"
          />

          <p className="font-display mb-4 inline-block rounded-full border-2 border-[#071A42] bg-[#FFD23F] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#071A42] sticker-shadow-sm">
            Page Not Found
          </p>

          <div className="mx-auto mb-6 w-fit px-5 py-2 selection-box bg-[#F6F8FC]">
            <SelectionHandles />
            <h1 className="font-display text-6xl font-bold tracking-tight text-[#1557D6] sm:text-7xl">
              404
            </h1>
          </div>

          <h2 className="mb-3 text-xl font-bold text-[#071A42] sm:text-2xl">
            ไม่พบหน้าที่คุณกำลังค้นหา
          </h2>
          <p className="mx-auto mb-8 max-w-sm text-sm leading-relaxed text-[#475569] sm:text-base">
            ลิงก์นี้อาจถูกย้าย ลบ หรือยังไม่เปิดเผยแพร่ต่อสาธารณะ ลองกลับไปดูผลงานทั้งหมดที่หน้าแรกครับ
          </p>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border-2 border-[#071A42] bg-[#1557D6] px-6 py-3 text-sm font-bold text-[#FFFDF9] sticker-shadow transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD23F]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            กลับสู่หน้าหลัก
          </Link>
        </div>
      </div>
    </main>
  );
}
