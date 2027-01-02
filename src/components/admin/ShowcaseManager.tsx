'use client';

import { type FormEvent, useState } from 'react';
import type { ShowcaseSlide } from '@prisma/client';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Orbit,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  SHOWCASE_LAYOUTS,
  type ShowcaseLayout,
} from '@/server/lib/showcase-layout';
import { ConfirmDialog } from './ConfirmDialog';
import { extractApiError, moveItem } from './helpers';
import { ImageUploadField } from './ImageUploadField';

export type ShowcaseManagerProps = {
  initialSlides: ShowcaseSlide[];
  initialShowShowcase: boolean;
  initialDefaultLayout: ShowcaseLayout;
  initialUseProjectsFallback: boolean;
};

const LAYOUT_LABELS: Record<ShowcaseLayout, string> = {
  sphere: 'Sphere (ลูกโลก 3D)',
  dome: 'Dome (ผนังโค้งพาโนรามา)',
  helix: 'Helix (เกลียวทรงกระบอก)',
  tunnel: 'Tunnel (อุโมงค์วงแหวน 3D)',
};

export function ShowcaseManager({
  initialSlides,
  initialShowShowcase,
  initialDefaultLayout,
  initialUseProjectsFallback,
}: ShowcaseManagerProps) {
  const [slides, setSlides] = useState<ShowcaseSlide[]>(initialSlides);
  const [showShowcase, setShowShowcase] = useState(initialShowShowcase);
  const [defaultLayout, setDefaultLayout] = useState<ShowcaseLayout>(initialDefaultLayout);
  const [useProjectsFallback, setUseProjectsFallback] = useState(initialUseProjectsFallback);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [isVisible, setIsVisible] = useState(true);
  const [isSavingSlide, setIsSavingSlide] = useState(false);

  const [isReordering, setIsReordering] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ShowcaseSlide | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setImageUrl(null);
    setLinkUrl('');
    setIsVisible(true);
  };

  const startEdit = (slide: ShowcaseSlide) => {
    setEditingId(slide.id);
    setTitle(slide.title);
    setSubtitle(slide.subtitle);
    setImageUrl(slide.imageUrl);
    setLinkUrl(slide.linkUrl ?? '');
    setIsVisible(slide.isVisible);
    setError(null);
    setNotice(null);
  };

  const handleSaveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSavingSettings(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          showShowcase,
          showcaseDefaultLayout: defaultLayout,
          showcaseUseProjectsFallback: useProjectsFallback,
        }),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'บันทึกการตั้งค่า Orbis Showcase ไม่สำเร็จ'));
        return;
      }
      setNotice('บันทึกการตั้งค่า Orbis 3D Showcase เรียบร้อยแล้ว');
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSubmitSlide = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('กรุณากรอกชื่อภาพ (Title)');
      return;
    }
    if (!imageUrl) {
      setError('กรุณาอัปโหลดรูปภาพสำหรับสไลด์');
      return;
    }

    setIsSavingSlide(true);
    try {
      const payload = {
        title: trimmedTitle,
        subtitle: subtitle.trim(),
        imageUrl,
        linkUrl: linkUrl.trim() || null,
        isVisible,
      };

      if (editingId) {
        const response = await fetch(`/api/admin/showcase/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          setError(await extractApiError(response, 'แก้ไขภาพไม่สำเร็จ'));
          return;
        }
        const updated = (await response.json()) as ShowcaseSlide;
        setSlides((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setNotice(`บันทึกการแก้ไข "${updated.title}" แล้ว`);
        resetForm();
      } else {
        const response = await fetch('/api/admin/showcase', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          setError(await extractApiError(response, 'เพิ่มภาพไม่สำเร็จ'));
          return;
        }
        const created = (await response.json()) as ShowcaseSlide;
        setSlides((prev) => [...prev, created]);
        setNotice(`เพิ่มภาพ "${created.title}" เข้าสู่ Orbis 3D Showcase แล้ว`);
        resetForm();
      }
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsSavingSlide(false);
    }
  };

  const handleToggleVisibility = async (slide: ShowcaseSlide) => {
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/showcase/${slide.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVisible: !slide.isVisible }),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'เปลี่ยนสถานะการแสดงผลไม่สำเร็จ'));
        return;
      }
      const updated = (await response.json()) as ShowcaseSlide;
      setSlides((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(
        updated.isVisible
          ? `เปิดแสดง "${updated.title}" บนหน้าแรกแล้ว`
          : `ซ่อน "${updated.title}" จากหน้าแรกแล้ว`,
      );
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (isReordering) return;
    const reordered = moveItem(slides, index, direction);
    if (reordered.every((item, idx) => item.id === slides[idx].id)) return;

    const previous = slides;
    setSlides(reordered);
    setIsReordering(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch('/api/admin/showcase/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((item) => item.id) }),
      });
      if (!response.ok) {
        setSlides(previous);
        setError(await extractApiError(response, 'จัดลำดับภาพไม่สำเร็จ'));
        return;
      }
      setNotice('บันทึกลำดับภาพเรียบร้อยแล้ว');
    } catch {
      setSlides(previous);
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsReordering(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/showcase/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'ลบภาพไม่สำเร็จ'));
        setDeleteTarget(null);
        return;
      }
      setSlides((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) resetForm();
      setNotice(`ลบภาพ "${deleteTarget.title}" แล้ว`);
      setDeleteTarget(null);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900">
          <Orbit className="h-6 w-6 text-[#1557D6]" aria-hidden="true" />
          <span>Orbis 3D Showcase</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          จัดการภาพในแกลเลอรี 3 มิติบนหน้าแรก (สลับมุมมอง Sphere / Dome / Helix / Tunnel)
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Global Showcase Settings */}
      <form
        onSubmit={(event) => void handleSaveSettings(event)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">ตั้งค่าการแสดงผลบนหน้าแรก</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <input
                type="checkbox"
                checked={showShowcase}
                onChange={(event) => setShowShowcase(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1557D6] focus:ring-[#1557D6]"
              />
              <span>
                <span className="block text-sm font-medium text-slate-900">
                  แสดง Orbis 3D Showcase บนหน้าแรก
                </span>
                <span className="block text-xs text-slate-500">
                  หากปิดไว้ Section นี้และลิงก์บนเมนูนำทางจะถูกซ่อนอัตโนมัติ
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <input
                type="checkbox"
                checked={useProjectsFallback}
                onChange={(event) => setUseProjectsFallback(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1557D6] focus:ring-[#1557D6]"
              />
              <span>
                <span className="block text-sm font-medium text-slate-900">
                  ดึงภาพจากผลงานที่เผยแพร่อัตโนมัติเมื่อยังไม่มีภาพที่เพิ่มเอง
                </span>
                <span className="block text-xs text-slate-500">
                  ทันทีที่คุณเพิ่มภาพด้านล่างอย่างน้อย 1 ภาพ ระบบจะใช้ภาพที่คุณจัดการเองทันที
                </span>
              </span>
            </label>
          </div>

          <div>
            <label
              htmlFor="showcase-default-layout"
              className="block text-sm font-medium text-slate-800"
            >
              มุมมอง 3D เริ่มต้น
            </label>
            <select
              id="showcase-default-layout"
              value={defaultLayout}
              onChange={(event) => setDefaultLayout(event.target.value as ShowcaseLayout)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {SHOWCASE_LAYOUTS.map((mode) => (
                <option key={mode} value={mode}>
                  {LAYOUT_LABELS[mode]}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              ผู้เข้าชมยังสามารถคลิกสลับโหมดทั้ง 4 รูปแบบเองบนหน้าเว็บได้ตลอดเวลา
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSavingSettings}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {isSavingSettings ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            <span>บันทึกการตั้งค่า</span>
          </button>
        </div>
      </form>

      {/* Add / Edit Slide Form */}
      <form
        onSubmit={(event) => void handleSubmitSlide(event)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'แก้ไขภาพ Showcase' : 'เพิ่มภาพ Showcase ใหม่'}
          </h2>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ยกเลิกการแก้ไข</span>
            </button>
          ) : null}
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ImageUploadField
              label="รูปภาพ Showcase *"
              value={imageUrl}
              onChange={setImageUrl}
              aspectClassName="aspect-[16/10]"
            />
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div>
              <label htmlFor="slide-title" className="block text-sm font-medium text-slate-800">
                ชื่อภาพ (Title) <span className="text-red-500">*</span>
              </label>
              <input
                id="slide-title"
                type="text"
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="เช่น Brand Visual System 2026"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="slide-subtitle" className="block text-sm font-medium text-slate-800">
                คำอธิบายสั้น (Subtitle)
              </label>
              <input
                id="slide-subtitle"
                type="text"
                value={subtitle}
                onChange={(event) => setSubtitle(event.target.value)}
                placeholder="เช่น Art Direction · UI Poster"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="slide-link" className="block text-sm font-medium text-slate-800">
                ลิงก์ปลายทางเมื่อคลิก (ไม่บังคับ)
              </label>
              <input
                id="slide-link"
                type="text"
                value={linkUrl}
                onChange={(event) => setLinkUrl(event.target.value)}
                placeholder="/works/my-project หรือ https://example.com"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isVisible}
                onChange={(event) => setIsVisible(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#1557D6] focus:ring-[#1557D6]"
              />
              <span>แสดงภาพนี้ใน Orbis 3D Showcase</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSavingSlide}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1557D6] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0F46B3] disabled:opacity-60"
          >
            {isSavingSlide ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{editingId ? 'บันทึกการแก้ไขภาพ' : 'เพิ่มภาพ Showcase'}</span>
          </button>
        </div>
      </form>

      {/* Slides List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            รายการภาพทั้งหมด ({slides.length} ภาพ)
          </h2>
        </div>

        {slides.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            ยังไม่มีภาพที่เพิ่มเอง —{' '}
            {useProjectsFallback
              ? 'หน้าเว็บกำลังดึงภาพจากผลงานที่เผยแพร่มาแสดงอัตโนมัติ'
              : 'กรุณาเพิ่มภาพด้านบนเพื่อแสดงผลบนหน้าแรก'}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {slides.map((slide, index) => (
              <li
                key={slide.id}
                className="flex flex-col gap-3 px-5 py-3.5 hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      aria-label={`เลื่อนภาพ "${slide.title}" ขึ้น`}
                      disabled={isReordering || index === 0}
                      onClick={() => void handleMove(index, 'up')}
                      className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`เลื่อนภาพ "${slide.title}" ลง`}
                      disabled={isReordering || index === slides.length - 1}
                      onClick={() => void handleMove(index, 'down')}
                      className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    <img
                      src={slide.imageUrl}
                      alt={slide.title}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-semibold text-slate-900">{slide.title}</span>
                      {!slide.isVisible ? (
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          ซ่อนอยู่
                        </span>
                      ) : null}
                    </div>
                    {slide.subtitle ? (
                      <p className="truncate text-xs text-slate-500">{slide.subtitle}</p>
                    ) : null}
                    {slide.linkUrl ? (
                      <p className="truncate font-mono text-[11px] text-[#1557D6]">
                        {slide.linkUrl}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleToggleVisibility(slide)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {slide.isVisible ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>ซ่อน</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>แสดง</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(slide)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-[#1557D6]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>แก้ไข</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(slide)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ลบ</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ยืนยันการลบภาพ Showcase"
        description={
          deleteTarget
            ? `คุณต้องการลบภาพ "${deleteTarget.title}" ออกจาก Orbis 3D Showcase ใช่หรือไม่?`
            : ''
        }
        confirmLabel="ลบภาพ"
        busy={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
