'use client';

import { type FormEvent, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Category } from '@prisma/client';
import type { CategoryWithMeta } from '@/server/services/category.service';
import { ConfirmDialog } from './ConfirmDialog';
import { extractApiError, moveItem, slugifyPreview } from './helpers';

export type CategoriesManagerProps = {
  initialCategories: CategoryWithMeta[];
};

export function CategoriesManager({ initialCategories }: CategoriesManagerProps) {
  const [categories, setCategories] = useState<CategoryWithMeta[]>(initialCategories);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CategoryWithMeta | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setSlugEdited(false);
    setDescription('');
  };

  const startEdit = (category: CategoryWithMeta) => {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setSlugEdited(true);
    setDescription(category.description);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('กรุณากรอกชื่อหมวดหมู่');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: trimmedName,
        slug: slug.trim() || undefined,
        description: description.trim(),
      };

      if (editingId) {
        const response = await fetch(`/api/admin/categories/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          setError(await extractApiError(response, 'แก้ไขหมวดหมู่ไม่สำเร็จ'));
          return;
        }
        const updated = (await response.json()) as Category;
        setCategories((prev) =>
          prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
        );
        setNotice(`บันทึกหมวดหมู่ "${updated.name}" แล้ว`);
        resetForm();
      } else {
        const response = await fetch('/api/admin/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          setError(await extractApiError(response, 'สร้างหมวดหมู่ไม่สำเร็จ'));
          return;
        }
        const created = (await response.json()) as Category;
        setCategories((prev) => [
          ...prev,
          { ...created, _count: { projects: 0 }, publishedCount: 0 },
        ]);
        setNotice(`เพิ่มหมวดหมู่ "${created.name}" แล้ว`);
        resetForm();
      }
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (isReordering) return;
    const reordered = moveItem(categories, index, direction);
    if (reordered.every((item, idx) => item.id === categories[idx].id)) return;

    const previous = categories;
    setCategories(reordered);
    setIsReordering(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch('/api/admin/categories/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((item) => item.id) }),
      });
      if (!response.ok) {
        setCategories(previous);
        setError(await extractApiError(response, 'จัดลำดับหมวดหมู่ไม่สำเร็จ'));
        return;
      }
      setNotice('บันทึกลำดับหมวดหมู่เรียบร้อยแล้ว');
    } catch {
      setCategories(previous);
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
      const response = await fetch(`/api/admin/categories/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'ลบหมวดหมู่ไม่สำเร็จ'));
        setDeleteTarget(null);
        return;
      }
      const result = (await response.json()) as { uncategorizedCount?: number };
      setCategories((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) resetForm();
      const countMsg =
        result.uncategorizedCount && result.uncategorizedCount > 0
          ? ` (ผลงาน ${result.uncategorizedCount} รายการถูกเปลี่ยนเป็นไม่มีหมวดหมู่)`
          : '';
      setNotice(`ลบหมวดหมู่ "${deleteTarget.name}" แล้ว${countMsg}`);
      setDeleteTarget(null);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const nameIsNonAsciiOnly = name.trim().length > 0 && slugifyPreview(name) === '';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">หมวดหมู่ (Categories)</h1>
        <p className="mt-1 text-sm text-slate-600">
          จัดการโฟลเดอร์หมวดหมู่สำหรับแสดงผลในส่วน Works Showcase บนหน้าแรก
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

      {/* Create / Edit Form */}
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'แก้ไขหมวดหมู่' : 'เพิ่มหมวดหมู่ใหม่'}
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

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="category-name" className="block text-sm font-medium text-slate-800">
              ชื่อหมวดหมู่ <span className="text-red-500">*</span>
            </label>
            <input
              id="category-name"
              type="text"
              required
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (!slugEdited) {
                  setSlug(slugifyPreview(event.target.value));
                }
              }}
              placeholder="เช่น Brand Identity"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label htmlFor="category-slug" className="block text-sm font-medium text-slate-800">
              Slug (ภาษาอังกฤษ)
            </label>
            <input
              id="category-slug"
              type="text"
              value={slug}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(event.target.value);
              }}
              placeholder="brand-identity"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <p className="mt-1 text-xs text-slate-500">
              {slug.trim() === '' || nameIsNonAsciiOnly
                ? 'หากชื่อเป็นภาษาไทยล้วนหรือเว้นว่าง ระบบจะสร้างอัตโนมัติเป็น category-<short-id>'
                : 'ใช้เป็นพารามิเตอร์ ?category=<slug> สำหรับแชร์ลิงก์กรองผลงาน'}
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="category-description"
            className="block text-sm font-medium text-slate-800"
          >
            คำอธิบายหมวดหมู่
          </label>
          <input
            id="category-description"
            type="text"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="รายละเอียดสั้น ๆ ของผลงานในหมวดนี้"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1557D6] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0F46B3] disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{editingId ? 'บันทึกการแก้ไข' : 'เพิ่มหมวดหมู่'}</span>
          </button>
        </div>
      </form>

      {/* Categories List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {categories.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            ยังไม่มีหมวดหมู่ในระบบ
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {categories.map((category, index) => (
              <li
                key={category.id}
                className="flex flex-col gap-3 px-5 py-4 hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      aria-label={`เลื่อนหมวดหมู่ "${category.name}" ขึ้น`}
                      disabled={isReordering || index === 0}
                      onClick={() => void handleMove(index, 'up')}
                      className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`เลื่อนหมวดหมู่ "${category.name}" ลง`}
                      disabled={isReordering || index === categories.length - 1}
                      onClick={() => void handleMove(index, 'down')}
                      className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{category.name}</span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                        {category.slug}
                      </span>
                    </div>
                    {category.description ? (
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {category.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#1557D6]">
                    {category._count.projects} ผลงาน (เผยแพร่ {category.publishedCount})
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(category)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-[#1557D6]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>แก้ไข</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(category)}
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
        title="ยืนยันการลบหมวดหมู่"
        description={
          deleteTarget
            ? deleteTarget._count.projects > 0
              ? `หมวดหมู่ "${deleteTarget.name}" มีผลงานผูกอยู่ทั้งหมด ${deleteTarget._count.projects} รายการ หากลบหมวดหมู่นี้ ผลงานดังกล่าวจะถูกเปลี่ยนเป็น "ไม่มีหมวดหมู่" (ไม่ถูกลบ) ต้องการดำเนินการต่อหรือไม่?`
              : `คุณต้องการลบหมวดหมู่ "${deleteTarget.name}" ใช่หรือไม่?`
            : ''
        }
        confirmLabel="ลบหมวดหมู่"
        busy={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
