'use client';

import { type DragEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Category, ProjectImage } from '@prisma/client';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ExternalLink,
  GripVertical,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { MarkdownContent } from '@/components/public/MarkdownContent';
import { parseVideoEmbedUrl } from '@/server/lib/video-embed';
import type { ProjectDTO } from '@/server/services/project.service';
import { ConfirmDialog } from './ConfirmDialog';
import { ImageUploadField } from './ImageUploadField';
import { extractApiError, moveItem, parseTagsInput, reorderList, slugifyPreview } from './helpers';

const ALLOWED_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

type QueuedGalleryFile = {
  localId: string;
  file: File;
  previewUrl: string;
  caption: string;
};

type LinkRow = {
  label: string;
  url: string;
};

export type ProjectEditorFormProps = {
  mode: 'create' | 'edit';
  categories: Category[];
  initialProject?: ProjectDTO;
  initialUploadWarning?: string | null;
};

export function ProjectEditorForm({
  mode,
  categories,
  initialProject,
  initialUploadWarning = null,
}: ProjectEditorFormProps) {
  const router = useRouter();
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const queuedRef = useRef<QueuedGalleryFile[]>([]);

  const [title, setTitle] = useState(initialProject?.title ?? '');
  const [slug, setSlug] = useState(initialProject?.slug ?? '');
  const [slugEdited, setSlugEdited] = useState(mode === 'edit');
  const [categoryId, setCategoryId] = useState(initialProject?.categoryId ?? '');
  const [summary, setSummary] = useState(initialProject?.summary ?? '');
  const [year, setYear] = useState(initialProject?.year ?? '');
  const [role, setRole] = useState(initialProject?.role ?? '');
  const [client, setClient] = useState(initialProject?.client ?? '');
  const [tags, setTags] = useState<string[]>(initialProject?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [links, setLinks] = useState<LinkRow[]>(initialProject?.links ?? []);
  const [contentMarkdown, setContentMarkdown] = useState(initialProject?.contentMarkdown ?? '');
  const [editorTab, setEditorTab] = useState<'write' | 'preview'>('write');
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(
    initialProject?.coverImageUrl ?? null,
  );
  const [videoUrl, setVideoUrl] = useState(initialProject?.videoUrl ?? '');
  const [isPublished, setIsPublished] = useState(initialProject?.isPublished ?? false);
  const [isFeatured, setIsFeatured] = useState(initialProject?.isFeatured ?? false);

  // Gallery state
  const [savedImages, setSavedImages] = useState<ProjectImage[]>(initialProject?.images ?? []);
  const [captionDrafts, setCaptionDrafts] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const img of initialProject?.images ?? []) {
      map[img.id] = img.caption;
    }
    return map;
  });
  const [queuedFiles, setQueuedFiles] = useState<QueuedGalleryFile[]>([]);
  const [isGalleryDragging, setIsGalleryDragging] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [isReorderingGallery, setIsReorderingGallery] = useState(false);
  const [draggedSavedId, setDraggedSavedId] = useState<string | null>(null);
  const [dragOverSavedId, setDragOverSavedId] = useState<string | null>(null);
  const [draggedQueuedId, setDraggedQueuedId] = useState<string | null>(null);
  const [dragOverQueuedId, setDragOverQueuedId] = useState<string | null>(null);
  const [imageBusyId, setImageBusyId] = useState<string | null>(null);

  // Save/feedback state
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadWarning, setUploadWarning] = useState<string | null>(initialUploadWarning);
  const [deleteImageTarget, setDeleteImageTarget] = useState<ProjectImage | null>(null);
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);

  queuedRef.current = queuedFiles;

  useEffect(() => {
    return () => {
      for (const item of queuedRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!slugEdited) {
      setSlug(slugifyPreview(nextTitle));
    }
  };

  const commitTagDraft = (raw: string) => {
    const incoming = parseTagsInput(raw);
    if (incoming.length === 0) {
      setTagDraft('');
      return;
    }
    setTags((prev) => parseTagsInput([...prev, ...incoming].join(',')));
    setTagDraft('');
  };

  const handleAddGalleryFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setError(null);
    setUploadWarning(null);

    if (mode === 'create') {
      const accepted: QueuedGalleryFile[] = [];
      const rejected: string[] = [];

      for (const file of files) {
        if (file.size > MAX_UPLOAD_BYTES) {
          rejected.push(`${file.name} (เกิน 10 MB)`);
          continue;
        }
        accepted.push({
          localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          previewUrl: URL.createObjectURL(file),
          caption: '',
        });
      }

      if (accepted.length > 0) {
        setQueuedFiles((prev) => [...prev, ...accepted]);
      }
      if (rejected.length > 0) {
        setUploadWarning(`ข้ามไฟล์ต่อไปนี้: ${rejected.join(', ')}`);
      }
      if (galleryInputRef.current) galleryInputRef.current.value = '';
      return;
    }

    if (!initialProject) return;

    setIsUploadingGallery(true);
    const createdAll: ProjectImage[] = [];
    const failed: string[] = [];

    try {
      for (const file of files) {
        if (file.size > MAX_UPLOAD_BYTES) {
          failed.push(`${file.name} (เกิน 10 MB)`);
          continue;
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('caption', '');

        try {
          const response = await fetch(`/api/admin/projects/${initialProject.id}/images`, {
            method: 'POST',
            body: formData,
          });
          if (!response.ok) {
            const msg = await extractApiError(response, 'อัปโหลดไม่สำเร็จ');
            failed.push(`${file.name} (${msg})`);
            continue;
          }
          const created = (await response.json()) as ProjectImage[];
          createdAll.push(...created);
        } catch {
          failed.push(`${file.name} (เชื่อมต่อล้มเหลว)`);
        }
      }

      if (createdAll.length > 0) {
        setSavedImages((prev) => [...prev, ...createdAll]);
        setCaptionDrafts((prev) => {
          const next = { ...prev };
          for (const img of createdAll) {
            next[img.id] = img.caption;
          }
          return next;
        });
        setNotice(`อัปโหลดรูปภาพเข้าแกลเลอรี ${createdAll.length} รูปเรียบร้อยแล้ว`);
      }

      if (failed.length > 0) {
        setUploadWarning(`อัปโหลดไม่สำเร็จ ${failed.length} ไฟล์: ${failed.join(', ')}`);
      }
    } finally {
      setIsUploadingGallery(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleGalleryDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsGalleryDragging(false);
    if (isUploadingGallery || isSaving) return;
    void handleAddGalleryFiles(event.dataTransfer.files);
  };

  const handleRemoveQueuedFile = (localId: string) => {
    setQueuedFiles((prev) => {
      const target = prev.find((item) => item.localId === localId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.localId !== localId);
    });
  };

  const handleSaveCaption = async (image: ProjectImage) => {
    if (!initialProject) return;
    setImageBusyId(image.id);
    setError(null);
    setNotice(null);

    try {
      const caption = captionDrafts[image.id] ?? '';
      const response = await fetch(
        `/api/admin/projects/${initialProject.id}/images/${image.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ caption }),
        },
      );
      if (!response.ok) {
        setError(await extractApiError(response, 'บันทึกคำบรรยายไม่สำเร็จ'));
        return;
      }
      const updated = (await response.json()) as ProjectImage;
      setSavedImages((prev) => prev.map((img) => (img.id === updated.id ? updated : img)));
      setNotice('บันทึกคำบรรยายรูปภาพแล้ว');
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setImageBusyId(null);
    }
  };

  const handleSetAsCover = async (image: ProjectImage) => {
    if (!initialProject) return;
    setImageBusyId(image.id);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(
        `/api/admin/projects/${initialProject.id}/images/${image.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ setAsCover: true }),
        },
      );
      if (!response.ok) {
        setError(await extractApiError(response, 'ตั้งเป็นรูปปกไม่สำเร็จ'));
        return;
      }
      const updatedProject = (await response.json()) as ProjectDTO;
      setCoverImageUrl(updatedProject.coverImageUrl);
      setNotice('ตั้งเป็นรูปปกเรียบร้อยแล้ว');
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setImageBusyId(null);
    }
  };

  const commitSavedGalleryReorder = async (reordered: ProjectImage[]) => {
    if (!initialProject || isReorderingGallery) return;
    if (reordered.every((item, idx) => item.id === savedImages[idx].id)) return;

    const previous = savedImages;
    setSavedImages(reordered);
    setIsReorderingGallery(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(`/api/admin/projects/${initialProject.id}/images/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((img) => img.id) }),
      });
      if (!response.ok) {
        setSavedImages(previous);
        setError(await extractApiError(response, 'จัดลำดับรูปภาพไม่สำเร็จ'));
      }
    } catch {
      setSavedImages(previous);
      setError('เกิดข้อผิดพลาดในการจัดลำดับรูปภาพ');
    } finally {
      setIsReorderingGallery(false);
    }
  };

  const handleMoveSavedImage = async (index: number, direction: 'up' | 'down') => {
    const reordered = moveItem(savedImages, index, direction);
    await commitSavedGalleryReorder(reordered);
  };

  const handleDropSavedImage = async (targetId: string) => {
    const sourceId = draggedSavedId;
    setDraggedSavedId(null);
    setDragOverSavedId(null);
    if (!sourceId || sourceId === targetId || !initialProject || isReorderingGallery) return;
    const fromIndex = savedImages.findIndex((img) => img.id === sourceId);
    const toIndex = savedImages.findIndex((img) => img.id === targetId);
    if (fromIndex < 0 || toIndex < 0) return;
    await commitSavedGalleryReorder(reorderList(savedImages, fromIndex, toIndex));
  };

  const handleDropQueuedFile = (targetId: string) => {
    const sourceId = draggedQueuedId;
    setDraggedQueuedId(null);
    setDragOverQueuedId(null);
    if (!sourceId || sourceId === targetId) return;
    setQueuedFiles((prev) => {
      const fromIndex = prev.findIndex((item) => item.localId === sourceId);
      const toIndex = prev.findIndex((item) => item.localId === targetId);
      if (fromIndex < 0 || toIndex < 0) return prev;
      return reorderList(prev, fromIndex, toIndex);
    });
  };

  const handleConfirmDeleteImage = async () => {
    if (!initialProject || !deleteImageTarget) return;
    setIsDeletingImage(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/admin/projects/${initialProject.id}/images/${deleteImageTarget.id}`,
        { method: 'DELETE' },
      );
      if (!response.ok) {
        setError(await extractApiError(response, 'ลบรูปภาพไม่สำเร็จ'));
        setDeleteImageTarget(null);
        return;
      }
      setSavedImages((prev) => prev.filter((img) => img.id !== deleteImageTarget.id));
      setDeleteImageTarget(null);
      setNotice('ลบรูปภาพออกจากแกลเลอรีแล้ว');
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
      setDeleteImageTarget(null);
    } finally {
      setIsDeletingImage(false);
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!initialProject) return;
    setIsDeletingProject(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/projects/${initialProject.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'ลบผลงานไม่สำเร็จ'));
        setConfirmDeleteProject(false);
        setIsDeletingProject(false);
        return;
      }
      router.push('/admin/projects');
      router.refresh();
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
      setConfirmDeleteProject(false);
      setIsDeletingProject(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('กรุณากรอกชื่อผลงาน');
      return;
    }

    const cleanedLinks: LinkRow[] = [];
    for (const row of links) {
      const trimmedLabel = row.label.trim();
      const trimmedUrl = row.url.trim();
      if (!trimmedLabel && !trimmedUrl) continue;
      if (!trimmedLabel || !trimmedUrl) {
        setError('กรุณากรอกทั้งชื่อลิงก์และ URL ให้ครบถ้วน หรือลบแถวที่ไม่ใช้งานออก');
        return;
      }
      cleanedLinks.push({ label: trimmedLabel, url: trimmedUrl });
    }

    const mergedTags = tagDraft.trim()
      ? parseTagsInput([...tags, ...parseTagsInput(tagDraft)].join(','))
      : tags;
    if (tagDraft.trim()) {
      setTags(mergedTags);
      setTagDraft('');
    }

    const payload = {
      title: trimmedTitle,
      slug: slug.trim() || undefined,
      summary: summary.trim(),
      contentMarkdown,
      coverImageUrl: coverImageUrl || null,
      videoUrl: videoUrl.trim() || null,
      categoryId: categoryId || null,
      year: year.trim(),
      role: role.trim(),
      client: client.trim(),
      tags: mergedTags,
      links: cleanedLinks,
      isPublished,
      isFeatured,
    };

    setIsSaving(true);
    let didNavigate = false;
    try {
      if (mode === 'create') {
        const response = await fetch('/api/admin/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          setError(await extractApiError(response, 'สร้างผลงานไม่สำเร็จ'));
          return;
        }
        const created = (await response.json()) as ProjectDTO;

        // Upload any queued gallery files sequentially so partial failures never lose valid uploads.
        const failedFiles: string[] = [];
        if (queuedFiles.length > 0) {
          for (const item of queuedFiles) {
            const formData = new FormData();
            formData.append('file', item.file);
            formData.append('caption', item.caption);

            try {
              const uploadResponse = await fetch(`/api/admin/projects/${created.id}/images`, {
                method: 'POST',
                body: formData,
              });
              if (!uploadResponse.ok) {
                const msg = await extractApiError(uploadResponse, 'อัปโหลดไม่สำเร็จ');
                failedFiles.push(`${item.file.name} (${msg})`);
              }
            } catch {
              failedFiles.push(`${item.file.name} (เชื่อมต่อล้มเหลว)`);
            }
          }
        }

        const nextUrl =
          failedFiles.length > 0
            ? `/admin/projects/${created.id}?uploadWarning=${encodeURIComponent(
                `สร้างผลงานแล้ว แต่อัปโหลดรูปในแกลเลอรีไม่สำเร็จ ${failedFiles.length} ไฟล์: ${failedFiles.join(', ')}`,
              )}`
            : `/admin/projects/${created.id}`;

        didNavigate = true;
        router.push(nextUrl);
        router.refresh();
        return;
      }

      if (!initialProject) return;
      const response = await fetch(`/api/admin/projects/${initialProject.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'บันทึกการแก้ไขไม่สำเร็จ'));
        return;
      }

      const updated = (await response.json()) as ProjectDTO;
      setSlug(updated.slug);
      setCoverImageUrl(updated.coverImageUrl);
      setNotice('บันทึกผลงานเรียบร้อยแล้ว');
      router.refresh();
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      if (!didNavigate) {
        setIsSaving(false);
      }
    }
  };

  const titleIsNonAsciiOnly = title.trim().length > 0 && slugifyPreview(title) === '';
  const trimmedVideoUrl = videoUrl.trim();
  const parsedVideoEmbed = trimmedVideoUrl ? parseVideoEmbedUrl(trimmedVideoUrl) : null;

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/projects"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-[#1557D6]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>กลับไปรายการผลงาน</span>
          </Link>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'create' ? 'เพิ่มผลงานใหม่' : 'แก้ไขผลงาน'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'edit' && initialProject ? (
            <>
              <a
                href={`/works/${encodeURIComponent(slug || initialProject.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <span>ดูหน้าผลงาน</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => setConfirmDeleteProject(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>ลบ</span>
              </button>
            </>
          ) : null}

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1557D6] px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0F46B3] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{mode === 'create' ? 'สร้างผลงาน' : 'บันทึกการเปลี่ยนแปลง'}</span>
          </button>
        </div>
      </div>

      {uploadWarning ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <p>{uploadWarning}</p>
          <button
            type="button"
            aria-label="ปิดคำเตือน"
            onClick={() => setUploadWarning(null)}
            className="rounded p-0.5 text-amber-700 hover:bg-amber-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-6 xl:col-span-2">
          {/* Basic details */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">ข้อมูลหลัก</h2>

            <div>
              <label htmlFor="project-title" className="block text-sm font-medium text-slate-800">
                ชื่อผลงาน <span className="text-red-500">*</span>
              </label>
              <input
                id="project-title"
                type="text"
                required
                value={title}
                onChange={(event) => handleTitleChange(event.target.value)}
                placeholder="เช่น Brand Identity สำหรับคาเฟ่สีฟ้า"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="project-slug" className="block text-sm font-medium text-slate-800">
                  Slug (URL ภาษาอังกฤษ)
                </label>
                <div className="mt-1.5 flex rounded-lg border border-slate-300 focus-within:border-[#1557D6] focus-within:ring-2 focus-within:ring-blue-100">
                  <span className="inline-flex items-center rounded-l-lg border-r border-slate-200 bg-slate-50 px-2.5 font-mono text-xs text-slate-500">
                    /works/
                  </span>
                  <input
                    id="project-slug"
                    type="text"
                    value={slug}
                    onChange={(event) => {
                      setSlugEdited(true);
                      setSlug(event.target.value);
                    }}
                    placeholder="auto-generated"
                    className="w-full rounded-r-lg px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {slug.trim() === '' || titleIsNonAsciiOnly
                    ? 'หากชื่อเป็นภาษาไทยล้วนหรือเว้นว่าง ระบบจะสร้าง slug อัตโนมัติเป็น work-<short-id>'
                    : 'ใช้ตัวอักษรภาษาอังกฤษพิมพ์เล็ก ตัวเลข และเครื่องหมายขีด (-) เท่านั้น'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="project-category"
                  className="block text-sm font-medium text-slate-800"
                >
                  หมวดหมู่ (Category)
                </label>
                <select
                  id="project-category"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">ไม่มีหมวดหมู่</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="project-summary" className="block text-sm font-medium text-slate-800">
                คำอธิบายสั้น (Summary)
              </label>
              <textarea
                id="project-summary"
                rows={3}
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
                placeholder="สรุปแนวคิดและผลลัพธ์ของผลงานแบบกระชับ 1–2 บรรทัด"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="project-year" className="block text-sm font-medium text-slate-800">
                  ปี (Year)
                </label>
                <input
                  id="project-year"
                  type="text"
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                  placeholder="2026"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label htmlFor="project-role" className="block text-sm font-medium text-slate-800">
                  บทบาท (Role)
                </label>
                <input
                  id="project-role"
                  type="text"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  placeholder="Art Director & UI"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label htmlFor="project-client" className="block text-sm font-medium text-slate-800">
                  ลูกค้า (Client)
                </label>
                <input
                  id="project-client"
                  type="text"
                  value={client}
                  onChange={(event) => setClient(event.target.value)}
                  placeholder="Personal Project"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </section>

          {/* Markdown Editor */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 sm:px-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  รายละเอียดผลงาน (Markdown)
                </h2>
                <p className="text-xs text-slate-500">
                  รองรับหัวข้อ, ตัวหนา, รายการ, ตาราง, โค้ด, และลิงก์ (ปลอดภัยด้วยตัวกรองเดียวกับหน้าเว็บจริง)
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setEditorTab('write')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    editorTab === 'write'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  เขียน (Write)
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('preview')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    editorTab === 'preview'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ตัวอย่าง (Preview)
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {editorTab === 'write' ? (
                <textarea
                  aria-label="เนื้อหา Markdown"
                  rows={14}
                  value={contentMarkdown}
                  onChange={(event) => setContentMarkdown(event.target.value)}
                  placeholder={`## แนวคิดและการออกแบบ\n\nเล่าที่มา โจทย์ กระบวนการทำงาน และผลลัพธ์ของโปรเจกต์...`}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 font-mono text-sm leading-relaxed text-slate-900 focus:border-[#1557D6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              ) : (
                <div className="min-h-[260px] rounded-xl border border-slate-200 bg-white p-5">
                  {contentMarkdown.trim() ? (
                    <MarkdownContent content={contentMarkdown} />
                  ) : (
                    <p className="text-sm text-slate-400">ยังไม่มีเนื้อหาสำหรับแสดงตัวอย่าง</p>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Gallery Uploader */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">แกลเลอรีรูปภาพ (Gallery)</h2>
                <p className="text-xs text-slate-500">
                  {mode === 'create'
                    ? 'เลือกหรือลากหลายรูปมาวางได้ ระบบจะอัปโหลดให้อัตโนมัติทันทีหลังสร้างผลงาน'
                    : 'อัปโหลดหลายรูป จัดลำดับ แก้ไขคำบรรยาย หรือตั้งเป็นรูปปกได้ทันที'}
                </p>
              </div>
              <button
                type="button"
                disabled={isUploadingGallery || isSaving}
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1557D6] transition hover:bg-blue-100 disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>เพิ่มรูปภาพ</span>
              </button>
            </div>

            <input
              ref={galleryInputRef}
              type="file"
              multiple
              accept={ALLOWED_ACCEPT}
              className="sr-only"
              onChange={(event) => void handleAddGalleryFiles(event.target.files)}
            />

            <div
              onDragOver={(event) => {
                event.preventDefault();
                setIsGalleryDragging(true);
              }}
              onDragLeave={() => setIsGalleryDragging(false)}
              onDrop={handleGalleryDrop}
              className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
                isGalleryDragging
                  ? 'border-[#1557D6] bg-blue-50'
                  : 'border-slate-300 bg-slate-50 hover:border-slate-400'
              }`}
            >
              {isUploadingGallery ? (
                <div className="flex items-center justify-center gap-2 text-sm font-medium text-[#1557D6]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>กำลังอัปโหลดรูปภาพเข้าแกลเลอรี...</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="text-sm font-medium text-slate-700 hover:text-[#1557D6]"
                >
                  ลากหลายไฟล์มาวางที่นี่ หรือคลิกเพื่อเลือกรูปภาพ (JPG, PNG, WebP, GIF ไม่เกิน 10 MB ต่อไฟล์)
                </button>
              )}
            </div>

            {/* Queued files in create mode */}
            {mode === 'create' && queuedFiles.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {queuedFiles.map((item, idx) => {
                  const isDragged = draggedQueuedId === item.localId;
                  const isDragOver =
                    dragOverQueuedId === item.localId && draggedQueuedId !== item.localId;
                  return (
                    <div
                      key={item.localId}
                      draggable={!isSaving}
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', item.localId);
                        setDraggedQueuedId(item.localId);
                      }}
                      onDragOver={(event) => {
                        if (event.dataTransfer.types.includes('Files') || !draggedQueuedId) return;
                        event.preventDefault();
                        event.dataTransfer.dropEffect = 'move';
                        if (dragOverQueuedId !== item.localId) {
                          setDragOverQueuedId(item.localId);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverQueuedId === item.localId) {
                          setDragOverQueuedId(null);
                        }
                      }}
                      onDrop={(event) => {
                        if (event.dataTransfer.types.includes('Files') || !draggedQueuedId) return;
                        event.preventDefault();
                        event.stopPropagation();
                        handleDropQueuedFile(item.localId);
                      }}
                      onDragEnd={() => {
                        setDraggedQueuedId(null);
                        setDragOverQueuedId(null);
                      }}
                      className={`space-y-2.5 rounded-xl border p-3 transition ${
                        isDragged
                          ? 'border-[#1557D6] bg-blue-50/40 opacity-50'
                          : isDragOver
                            ? 'border-[#1557D6] bg-blue-50/60 ring-2 ring-[#1557D6]/40'
                            : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-slate-200">
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white">
                          <GripVertical className="h-3 w-3 cursor-grab" aria-hidden="true" />
                          <span>รออัปโหลด #{idx + 1}</span>
                        </span>
                      </div>
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(event) =>
                        setQueuedFiles((prev) =>
                          prev.map((q) =>
                            q.localId === item.localId
                              ? { ...q, caption: event.target.value }
                              : q,
                          ),
                        )
                      }
                      placeholder="คำบรรยายรูปภาพ (ถ้ามี)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#1557D6] focus:outline-none"
                    />
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">{item.file.name}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveQueuedFile(item.localId)}
                        className="shrink-0 font-medium text-red-600 hover:underline"
                      >
                        เอาออก
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            ) : null}

            {/* Saved images in edit mode */}
            {mode === 'edit' && savedImages.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {savedImages.map((image, index) => {
                  const isCover = coverImageUrl === image.imageUrl;
                  const busy = imageBusyId === image.id;
                  const canDrag = !isReorderingGallery && !busy;
                  const isDragged = draggedSavedId === image.id;
                  const isDragOver =
                    dragOverSavedId === image.id && draggedSavedId !== image.id;
                  return (
                    <div
                      key={image.id}
                      draggable={canDrag}
                      onDragStart={(event) => {
                        if (!canDrag) return;
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', image.id);
                        setDraggedSavedId(image.id);
                      }}
                      onDragOver={(event) => {
                        if (
                          event.dataTransfer.types.includes('Files') ||
                          !canDrag ||
                          !draggedSavedId
                        ) {
                          return;
                        }
                        event.preventDefault();
                        event.dataTransfer.dropEffect = 'move';
                        if (dragOverSavedId !== image.id) {
                          setDragOverSavedId(image.id);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverSavedId === image.id) {
                          setDragOverSavedId(null);
                        }
                      }}
                      onDrop={(event) => {
                        if (
                          event.dataTransfer.types.includes('Files') ||
                          !canDrag ||
                          !draggedSavedId
                        ) {
                          return;
                        }
                        event.preventDefault();
                        event.stopPropagation();
                        void handleDropSavedImage(image.id);
                      }}
                      onDragEnd={() => {
                        setDraggedSavedId(null);
                        setDragOverSavedId(null);
                      }}
                      className={`space-y-3 rounded-xl border p-3 transition ${
                        isDragged
                          ? 'border-[#1557D6] bg-blue-50/40 opacity-50'
                          : isDragOver
                            ? 'border-[#1557D6] bg-blue-50/60 ring-2 ring-[#1557D6]/40'
                            : isCover
                              ? 'border-[#1557D6] bg-blue-50/30'
                              : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-slate-100">
                        <img
                          src={image.imageUrl}
                          alt={image.caption || `รูปภาพที่ ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <span
                          title="ลากเพื่อจัดลำดับรูปภาพ"
                          aria-hidden="true"
                          className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-md bg-slate-900/65 px-1.5 py-1 text-[10px] font-medium text-white backdrop-blur-xs cursor-grab active:cursor-grabbing"
                        >
                          <GripVertical className="h-3.5 w-3.5" />
                          <span>#{index + 1}</span>
                        </span>
                        {isCover ? (
                          <span className="absolute left-2 top-2 rounded-full bg-[#1557D6] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                            รูปปกปัจจุบัน
                          </span>
                        ) : null}
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={captionDrafts[image.id] ?? ''}
                          onChange={(event) =>
                            setCaptionDrafts((prev) => ({
                              ...prev,
                              [image.id]: event.target.value,
                            }))
                          }
                          placeholder="คำบรรยายรูปภาพ"
                          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#1557D6] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSaveCaption(image)}
                          className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          บันทึก
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`เลื่อนรูปที่ ${index + 1} ขึ้น`}
                            disabled={index === 0 || busy || isReorderingGallery}
                            onClick={() => void handleMoveSavedImage(index, 'up')}
                            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`เลื่อนรูปที่ ${index + 1} ลง`}
                            disabled={index === savedImages.length - 1 || busy || isReorderingGallery}
                            onClick={() => void handleMoveSavedImage(index, 'down')}
                            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy || isCover}
                            onClick={() => void handleSetAsCover(image)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#1557D6] hover:bg-blue-100 disabled:opacity-50"
                          >
                            <Star className="h-3 w-3" aria-hidden="true" />
                            <span>{isCover ? 'เป็นรูปปกแล้ว' : 'ตั้งเป็นรูปปก'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setDeleteImageTarget(image)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            <span>ลบ</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </section>
        </div>

        {/* Side Column */}
        <div className="space-y-6">
          {/* Publishing status */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">การเผยแพร่</h2>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <div>
                <span className="block text-sm font-medium text-slate-900">เผยแพร่ (Published)</span>
                <span className="text-xs text-slate-500">
                  เปิดเพื่อแสดงผลงานนี้บนหน้าเว็บไซต์สาธารณะ
                </span>
              </div>
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(event) => setIsPublished(event.target.checked)}
                className="mt-1 h-4 w-4 accent-[#1557D6]"
              />
            </label>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
              <div>
                <span className="block text-sm font-medium text-slate-900">ผลงานแนะนำ (Featured)</span>
                <span className="text-xs text-slate-500">
                  ติดป้าย Featured และดึงขึ้นแสดงในหน้าพรีวิวโฟลเดอร์หมวดหมู่ก่อน
                </span>
              </div>
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(event) => setIsFeatured(event.target.checked)}
                className="mt-1 h-4 w-4 accent-[#1557D6]"
              />
            </label>
          </section>

          {/* Cover image */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <ImageUploadField
              label="รูปปกผลงาน (Cover Image)"
              value={coverImageUrl}
              onChange={setCoverImageUrl}
              disabled={isSaving}
            />
          </section>

          {/* Video Embed */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 text-[#1557D6]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-900">วิดีโอประกอบผลงาน</h2>
              </div>
              {trimmedVideoUrl ? (
                <button
                  type="button"
                  onClick={() => setVideoUrl('')}
                  className="text-xs font-medium text-slate-500 hover:text-red-600"
                >
                  ล้างลิงก์
                </button>
              ) : null}
            </div>

            <div>
              <label htmlFor="project-video-url" className="sr-only">
                ลิงก์วิดีโอ (YouTube / TikTok / Instagram Reels)
              </label>
              <input
                id="project-video-url"
                type="url"
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=... / TikTok / Reels"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {parsedVideoEmbed ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <div className="flex items-center gap-2 font-medium">
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    รองรับแล้ว: {parsedVideoEmbed.platformLabel} ({parsedVideoEmbed.aspect})
                  </span>
                </div>
                <a
                  href={parsedVideoEmbed.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-emerald-900 underline-offset-2 hover:underline"
                >
                  <span>เปิดดู</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            ) : trimmedVideoUrl ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                รูปแบบลิงก์ยังไม่รองรับ — รองรับเฉพาะ YouTube, YouTube Shorts, TikTok และ Instagram Reels
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                วางลิงก์ YouTube, YouTube Shorts, TikTok หรือ Instagram Reels เพื่อฝังวิดีโอในหน้าผลงาน
              </p>
            )}
          </section>

          {/* Tags */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">แท็ก (Tags)</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagDraft}
                onChange={(event) => setTagDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ',') {
                    event.preventDefault();
                    commitTagDraft(tagDraft);
                  }
                }}
                placeholder="พิมพ์แล้วกด Enter หรือคั่นด้วย ,"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => commitTagDraft(tagDraft)}
                className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                เพิ่ม
              </button>
            </div>
            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#1557D6]"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      aria-label={`ลบแท็ก ${tag}`}
                      onClick={() => setTags((prev) => prev.filter((item) => item !== tag))}
                      className="rounded-full p-0.5 hover:bg-blue-200/70"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">ยังไม่มีแท็ก</p>
            )}
          </section>

          {/* External Links */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">ลิงก์ภายนอก</h2>
              <button
                type="button"
                onClick={() => setLinks((prev) => [...prev, { label: '', url: '' }])}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>เพิ่มลิงก์</span>
              </button>
            </div>

            {links.length === 0 ? (
              <p className="text-xs text-slate-400">เช่น Live Demo, Figma, GitHub, Behance</p>
            ) : (
              <div className="space-y-2.5">
                {links.map((row, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={row.label}
                        onChange={(event) =>
                          setLinks((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, label: event.target.value } : item,
                            ),
                          )
                        }
                        placeholder="ชื่อปุ่ม เช่น Live Demo"
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#1557D6] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`ลบลิงก์ที่ ${idx + 1}`}
                        onClick={() => setLinks((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={row.url}
                      onChange={(event) =>
                        setLinks((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, url: event.target.value } : item,
                          ),
                        )
                      }
                      placeholder="https://..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-[#1557D6] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteImageTarget)}
        title="ยืนยันการลบรูปภาพ"
        description="คุณต้องการลบรูปภาพนี้ออกจากแกลเลอรีใช่หรือไม่?"
        confirmLabel="ลบรูปภาพ"
        busy={isDeletingImage}
        onCancel={() => {
          if (!isDeletingImage) setDeleteImageTarget(null);
        }}
        onConfirm={() => void handleConfirmDeleteImage()}
      />

      <ConfirmDialog
        open={confirmDeleteProject}
        title="ยืนยันการลบผลงาน"
        description={`คุณต้องการลบผลงาน "${title || initialProject?.title || ''}" พร้อมรูปภาพทั้งหมดใช่หรือไม่?`}
        confirmLabel="ลบผลงาน"
        busy={isDeletingProject}
        onCancel={() => {
          if (!isDeletingProject) setConfirmDeleteProject(false);
        }}
        onConfirm={() => void handleConfirmDeleteProject()}
      />
    </form>
  );
}
