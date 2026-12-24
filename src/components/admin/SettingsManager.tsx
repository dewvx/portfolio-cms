'use client';

import { type FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Check, KeyRound, Loader2, Save } from 'lucide-react';
import { ImageUploadField } from './ImageUploadField';
import { extractApiError } from './helpers';

export type SettingsManagerProps = {
  initialSettings: {
    siteName: string;
    metaDescription: string;
    ogImageUrl: string | null;
  };
  initialIsDefaultPassword: boolean;
  adminEmail: string;
};

export function SettingsManager({
  initialSettings,
  initialIsDefaultPassword,
  adminEmail,
}: SettingsManagerProps) {
  const router = useRouter();

  // SEO form
  const [siteName, setSiteName] = useState(initialSettings.siteName);
  const [metaDescription, setMetaDescription] = useState(initialSettings.metaDescription);
  const [ogImageUrl, setOgImageUrl] = useState<string | null>(initialSettings.ogImageUrl);
  const [isSavingSeo, setIsSavingSeo] = useState(false);
  const [seoError, setSeoError] = useState<string | null>(null);
  const [seoNotice, setSeoNotice] = useState<string | null>(null);

  // Password form
  const [isDefaultPassword, setIsDefaultPassword] = useState(initialIsDefaultPassword);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  const handleSaveSeo = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSeoError(null);
    setSeoNotice(null);

    if (!siteName.trim()) {
      setSeoError('กรุณากรอกชื่อเว็บไซต์');
      return;
    }

    setIsSavingSeo(true);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteName: siteName.trim(),
          metaDescription: metaDescription.trim(),
          ogImageUrl: ogImageUrl || null,
        }),
      });
      if (!response.ok) {
        setSeoError(await extractApiError(response, 'บันทึกการตั้งค่า SEO ไม่สำเร็จ'));
        return;
      }
      setSeoNotice('บันทึกการตั้งค่าเว็บไซต์และ SEO เรียบร้อยแล้ว');
      router.refresh();
    } catch {
      setSeoError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsSavingSeo(false);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordNotice(null);

    if (newPassword.length < 8) {
      setPasswordError('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    setIsSavingPassword(true);
    try {
      const response = await fetch('/api/admin/settings/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      if (!response.ok) {
        setPasswordError(await extractApiError(response, 'เปลี่ยนรหัสผ่านไม่สำเร็จ'));
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsDefaultPassword(false);
      setPasswordNotice('เปลี่ยนรหัสผ่านผู้ดูแลระบบเรียบร้อยแล้ว');
      router.refresh();
    } catch {
      setPasswordError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">ตั้งค่า (Settings)</h1>
        <p className="mt-1 text-sm text-slate-600">
          กำหนดค่า SEO สำหรับการแชร์ลิงก์ และจัดการรหัสผ่านบัญชีผู้ดูแลระบบ
        </p>
      </div>

      {/* SEO Settings */}
      <form
        onSubmit={(event) => void handleSaveSeo(event)}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900">ข้อมูลเว็บไซต์ & SEO</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            ใช้สำหรับ title tag, meta description และรูปปกเริ่มต้นเวลาแชร์ลิงก์บนโซเชียล
          </p>
        </div>

        {seoError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
          >
            {seoError}
          </div>
        ) : null}

        {seoNotice ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{seoNotice}</span>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div>
              <label htmlFor="site-name" className="block text-sm font-medium text-slate-800">
                ชื่อเว็บไซต์ (Site Name) <span className="text-red-500">*</span>
              </label>
              <input
                id="site-name"
                type="text"
                required
                value={siteName}
                onChange={(event) => setSiteName(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="meta-description"
                className="block text-sm font-medium text-slate-800"
              >
                คำอธิบายเว็บไซต์ (Meta Description)
              </label>
              <textarea
                id="meta-description"
                rows={4}
                value={metaDescription}
                onChange={(event) => setMetaDescription(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <ImageUploadField
              label="รูปปกเริ่มต้น (Default OG Image)"
              value={ogImageUrl}
              onChange={setOgImageUrl}
              aspectClassName="aspect-[1200/630]"
              disabled={isSavingSeo}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSavingSeo}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1557D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F46B3] disabled:opacity-60"
          >
            {isSavingSeo ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            <span>บันทึกการตั้งค่า SEO</span>
          </button>
        </div>
      </form>

      {/* Password Settings */}
      <form
        onSubmit={(event) => void handleChangePassword(event)}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1557D6]">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">เปลี่ยนรหัสผ่านผู้ดูแลระบบ</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              บัญชีที่ใช้งานอยู่: <span className="font-mono text-slate-700">{adminEmail}</span>
            </p>
          </div>
        </div>

        {isDefaultPassword ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <p>
              คุณกำลังใช้รหัสผ่านเริ่มต้นจากระบบ กรุณาเปลี่ยนเป็นรหัสผ่านส่วนตัวที่มีความยาวอย่างน้อย 8
              ตัวอักษรเพื่อความปลอดภัย
            </p>
          </div>
        ) : null}

        {passwordError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
          >
            {passwordError}
          </div>
        ) : null}

        {passwordNotice ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{passwordNotice}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="current-password"
              className="block text-sm font-medium text-slate-800"
            >
              รหัสผ่านปัจจุบัน
            </label>
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label htmlFor="new-password" className="block text-sm font-medium text-slate-800">
              รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label
              htmlFor="confirm-password"
              className="block text-sm font-medium text-slate-800"
            >
              ยืนยันรหัสผ่านใหม่
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSavingPassword}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {isSavingPassword ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            )}
            <span>อัปเดตรหัสผ่าน</span>
          </button>
        </div>
      </form>
    </div>
  );
}
