'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Category } from '@prisma/client';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  GripVertical,
  ImageOff,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { ProjectDTO } from '@/server/services/project.service';
import { ConfirmDialog } from './ConfirmDialog';
import { extractApiError, formatAdminDate, moveItem, reorderList } from './helpers';

export type ProjectsManagerProps = {
  initialProjects: ProjectDTO[];
  categories: Category[];
};

export function ProjectsManager({ initialProjects, categories }: ProjectsManagerProps) {
  const [projects, setProjects] = useState<ProjectDTO[]>(initialProjects);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isMutatingId, setIsMutatingId] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectDTO | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const isFirstRender = useRef(true);

  const hasActiveFilter =
    search.trim().length > 0 || categoryFilter !== 'all' || statusFilter !== 'all';

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('q', search.trim());
        if (categoryFilter !== 'all') params.set('categoryId', categoryFilter);
        if (statusFilter !== 'all') params.set('status', statusFilter);

        const qs = params.toString();
        const response = await fetch(`/api/admin/projects${qs ? `?${qs}` : ''}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          setError(await extractApiError(response, 'ไม่สามารถโหลดรายการผลงานได้'));
          return;
        }
        const data = (await response.json()) as ProjectDTO[];
        setProjects(data);
      } catch (err) {
        if ((err as { name?: string }).name !== 'AbortError') {
          setError('เกิดข้อผิดพลาดในการโหลดรายการผลงาน');
        }
      } finally {
        setIsLoading(false);
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, categoryFilter, statusFilter]);

  const handleTogglePublished = async (project: ProjectDTO) => {
    setError(null);
    setNotice(null);
    setIsMutatingId(project.id);
    try {
      const response = await fetch(`/api/admin/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !project.isPublished }),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'อัปเดตสถานะไม่สำเร็จ'));
        return;
      }
      const updated = (await response.json()) as ProjectDTO;
      setProjects((prev) => {
        const mapped = prev.map((item) => (item.id === updated.id ? updated : item));
        if (statusFilter === 'published') return mapped.filter((item) => item.isPublished);
        if (statusFilter === 'draft') return mapped.filter((item) => !item.isPublished);
        return mapped;
      });
      setNotice(
        updated.isPublished
          ? `เผยแพร่ "${updated.title}" แล้ว`
          : `ย้าย "${updated.title}" เป็นแบบร่างแล้ว`,
      );
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsMutatingId(null);
    }
  };

  const handleToggleFeatured = async (project: ProjectDTO) => {
    setError(null);
    setNotice(null);
    setIsMutatingId(project.id);
    try {
      const response = await fetch(`/api/admin/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: !project.isFeatured }),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'อัปเดตสถานะ Featured ไม่สำเร็จ'));
        return;
      }
      const updated = (await response.json()) as ProjectDTO;
      setProjects((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsMutatingId(null);
    }
  };

  const commitReorder = async (reordered: ProjectDTO[]) => {
    if (hasActiveFilter || isReordering) return;
    if (reordered.every((item, idx) => item.id === projects[idx].id)) return;

    const previous = projects;
    setProjects(reordered);
    setIsReordering(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch('/api/admin/projects/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((item) => item.id) }),
      });
      if (!response.ok) {
        setProjects(previous);
        setError(await extractApiError(response, 'จัดลำดับผลงานไม่สำเร็จ'));
        return;
      }
      setNotice('บันทึกลำดับผลงานเรียบร้อยแล้ว');
    } catch {
      setProjects(previous);
      setError('เกิดข้อผิดพลาดในการบันทึกลำดับ');
    } finally {
      setIsReordering(false);
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const reordered = moveItem(projects, index, direction);
    await commitReorder(reordered);
  };

  const handleDropRow = async (targetId: string) => {
    const sourceId = draggedId;
    setDraggedId(null);
    setDragOverId(null);
    if (!sourceId || sourceId === targetId || hasActiveFilter || isReordering) {
      return;
    }
    const fromIndex = projects.findIndex((item) => item.id === sourceId);
    const toIndex = projects.findIndex((item) => item.id === targetId);
    if (fromIndex < 0 || toIndex < 0) return;
    await commitReorder(reorderList(projects, fromIndex, toIndex));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(`/api/admin/projects/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'ลบผลงานไม่สำเร็จ'));
        setDeleteTarget(null);
        return;
      }
      setProjects((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setNotice(`ลบผลงาน "${deleteTarget.title}" แล้ว`);
      setDeleteTarget(null);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">ผลงาน (Projects)</h1>
          <p className="mt-1 text-sm text-slate-600">
            จัดการรายการผลงาน ค้นหา กรองสถานะ และจัดลำดับการแสดงผลบนหน้าเว็บไซต์
          </p>
        </div>
        <Link
          href="/admin/projects/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1557D6] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0F46B3]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>เพิ่มผลงานใหม่</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-12">
        <div className="relative md:col-span-6">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ค้นหาชื่อผลงาน, slug, ลูกค้า, บทบาท..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="กรองตามหมวดหมู่"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">ทุกหมวดหมู่</option>
            <option value="uncategorized">ไม่มีหมวดหมู่</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="กรองตามสถานะ"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as 'all' | 'published' | 'draft')
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">ทุกสถานะ</option>
            <option value="published">เผยแพร่แล้ว (Published)</option>
            <option value="draft">แบบร่าง (Draft)</option>
          </select>
        </div>
      </div>

      {hasActiveFilter ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900">
          <span>กำลังกรองรายการ — ปิดใช้งานการเลื่อนลำดับชั่วคราว ล้างตัวกรองเพื่อจัดลำดับผลงานทั้งหมด</span>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategoryFilter('all');
              setStatusFilter('all');
            }}
            className="shrink-0 font-semibold text-[#1557D6] hover:underline"
          >
            ล้างตัวกรอง
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {notice}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 px-6 py-12 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#1557D6]" aria-hidden="true" />
            <span>กำลังโหลดข้อมูล...</span>
          </div>
        ) : projects.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-700">
              {hasActiveFilter ? 'ไม่พบผลงานที่ตรงกับเงื่อนไขการค้นหา' : 'ยังไม่มีผลงานในระบบ'}
            </p>
            {!hasActiveFilter ? (
              <Link
                href="/admin/projects/new"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1557D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F46B3]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>เพิ่มผลงานแรก</span>
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">ลำดับ</th>
                  <th className="px-4 py-3">ผลงาน</th>
                  <th className="px-4 py-3">หมวดหมู่</th>
                  <th className="px-4 py-3">สถานะ</th>
                  <th className="px-4 py-3 text-center">Featured</th>
                  <th className="px-4 py-3 text-right">ยอดเข้าชม</th>
                  <th className="px-4 py-3">อัปเดตล่าสุด</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {projects.map((project, index) => {
                  const busy = isMutatingId === project.id;
                  const canDrag = !hasActiveFilter && !isReordering;
                  const isDragged = draggedId === project.id;
                  const isDragOver = dragOverId === project.id && draggedId !== project.id;
                  const thumb = project.coverImageUrl || project.images[0]?.imageUrl || null;
                  return (
                    <tr
                      key={project.id}
                      draggable={canDrag}
                      onDragStart={(event) => {
                        if (!canDrag) return;
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', project.id);
                        setDraggedId(project.id);
                      }}
                      onDragOver={(event) => {
                        if (!canDrag || !draggedId) return;
                        event.preventDefault();
                        event.dataTransfer.dropEffect = 'move';
                        if (dragOverId !== project.id) {
                          setDragOverId(project.id);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverId === project.id) {
                          setDragOverId(null);
                        }
                      }}
                      onDrop={(event) => {
                        if (!canDrag || !draggedId) return;
                        event.preventDefault();
                        void handleDropRow(project.id);
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverId(null);
                      }}
                      className={`transition-colors ${
                        isDragged
                          ? 'bg-blue-50/40 opacity-50'
                          : isDragOver
                            ? 'bg-blue-50/60 ring-2 ring-inset ring-[#1557D6]'
                            : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="px-4 py-3 align-middle">
                        <div className="flex items-center gap-1">
                          <span
                            title={canDrag ? 'ลากเพื่อจัดลำดับ' : 'ล้างตัวกรองเพื่อลากจัดลำดับ'}
                            aria-hidden="true"
                            className={`mr-0.5 flex items-center ${
                              canDrag
                                ? 'cursor-grab text-slate-400 hover:text-slate-700 active:cursor-grabbing'
                                : 'text-slate-200'
                            }`}
                          >
                            <GripVertical className="h-4 w-4" />
                          </span>
                          <span className="w-6 text-xs font-mono text-slate-400">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <div className="flex flex-col">
                            <button
                              type="button"
                              aria-label={`เลื่อน "${project.title}" ขึ้น`}
                              disabled={hasActiveFilter || isReordering || index === 0}
                              onClick={() => void handleMove(index, 'up')}
                              className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`เลื่อน "${project.title}" ลง`}
                              disabled={
                                hasActiveFilter || isReordering || index === projects.length - 1
                              }
                              onClick={() => void handleMove(index, 'down')}
                              className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={project.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-300">
                                <ImageOff className="h-4 w-4" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/projects/${project.id}`}
                              className="block truncate font-semibold text-slate-900 hover:text-[#1557D6]"
                            >
                              {project.title}
                            </Link>
                            <p className="truncate font-mono text-xs text-slate-500">
                              /{project.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 align-middle">
                        {project.category ? (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {project.category.name}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">ไม่มีหมวดหมู่</span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleTogglePublished(project)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                            project.isPublished
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              project.isPublished ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          />
                          <span>{project.isPublished ? 'เผยแพร่' : 'แบบร่าง'}</span>
                        </button>
                      </td>

                      <td className="px-4 py-3 text-center align-middle">
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={
                            project.isFeatured
                              ? `นำ "${project.title}" ออกจาก Featured`
                              : `ตั้ง "${project.title}" เป็น Featured`
                          }
                          aria-pressed={project.isFeatured}
                          onClick={() => void handleToggleFeatured(project)}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition disabled:opacity-50 ${
                            project.isFeatured
                              ? 'bg-amber-50 text-amber-500 hover:bg-amber-100'
                              : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500'
                          }`}
                        >
                          <Star
                            className={`h-4 w-4 ${project.isFeatured ? 'fill-amber-400' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      </td>

                      <td className="px-4 py-3 text-right align-middle font-mono text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {project.viewCount.toLocaleString('en-US')}
                        </span>
                      </td>

                      <td className="px-4 py-3 align-middle text-xs text-slate-500">
                        {formatAdminDate(project.updatedAt)}
                      </td>

                      <td className="px-4 py-3 text-right align-middle">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/admin/projects/${project.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#1557D6]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>แก้ไข</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(project)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>ลบ</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ยืนยันการลบผลงาน"
        description={
          deleteTarget
            ? `คุณต้องการลบผลงาน "${deleteTarget.title}" พร้อมรูปภาพในแกลเลอรีทั้งหมดใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้`
            : ''
        }
        confirmLabel="ลบผลงาน"
        busy={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
