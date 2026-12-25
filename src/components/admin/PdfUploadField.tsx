'use client';

import { type DragEvent, useId, useRef, useState } from 'react';
import { ArrowUpRight, FileText, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { extractApiError } from './helpers';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_ACCEPT = 'application/pdf,.pdf';

export type PdfUploadFieldProps = {
  label: string;
  value: string | null;
  onChange: (nextUrl: string | null) => void;
  helperText?: string;
  disabled?: boolean;
};

export function PdfUploadField({
  label,
  value,
  onChange,
  helperText = 'รองรับเฉพาะไฟล์ PDF ขนาดไม่เกิน 10 MB',
  disabled = false,
}: PdfUploadFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = async (file: File) => {
    setError(null);

    if (file.size > MAX_BYTES) {
      setError('ไฟล์มีขนาดเกิน 10 MB');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/admin/upload/resume', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const message = await extractApiError(response, 'อัปโหลดไฟล์ PDF ไม่สำเร็จ');
        setError(message);
        return;
      }

      const data = (await response.json()) as { url?: string };
      if (!data.url) {
        setError('ไม่พบ URL ไฟล์ที่ส่งกลับจากเซิร์ฟเวอร์');
        return;
      }

      onChange(data.url);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อระหว่างอัปโหลด');
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void uploadFile(file);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-slate-800">
          {label}
        </label>
        {value ? (
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#1557D6] transition hover:bg-blue-100"
            >
              <span>เปิดดู PDF</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              disabled={disabled || isUploading}
              onClick={() => inputRef.current?.click()}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              เปลี่ยนไฟล์
            </button>
            <button
              type="button"
              disabled={disabled || isUploading}
              onClick={() => {
                setError(null);
                onChange(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ลบไฟล์</span>
            </button>
          </div>
        ) : null}
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ALLOWED_ACCEPT}
        disabled={disabled || isUploading}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void uploadFile(file);
          }
        }}
      />

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled && !isUploading) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative overflow-hidden rounded-xl border-2 border-dashed transition ${
          isDragging
            ? 'border-[#1557D6] bg-blue-50/70'
            : 'border-slate-300 bg-slate-50 hover:border-slate-400'
        }`}
      >
        {value ? (
          <div className="flex items-center gap-3 px-4 py-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-[#1557D6] shadow-xs ring-1 ring-slate-200">
              {isUploading ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <FileText className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-800">
                {isUploading ? 'กำลังอัปโหลดไฟล์ใหม่...' : 'แนบไฟล์ Resume PDF แล้ว'}
              </p>
              <p className="truncate font-mono text-xs text-slate-500">{value}</p>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled || isUploading}
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 px-4 py-6 text-center disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isUploading ? (
              <Loader2 className="h-7 w-7 animate-spin text-[#1557D6]" aria-hidden="true" />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#1557D6] shadow-xs ring-1 ring-slate-200">
                <UploadCloud className="h-5 w-5" aria-hidden="true" />
              </div>
            )}
            <div className="text-sm font-medium text-slate-700">
              {isUploading ? 'กำลังอัปโหลด...' : 'คลิกเพื่อเลือกไฟล์ หรือลากไฟล์ PDF มาวางที่นี่'}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{helperText}</span>
            </div>
          </button>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
