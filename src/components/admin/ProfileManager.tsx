'use client';

import { type FormEvent, useState } from 'react';
import type { ExperienceItem, FocusArea, SkillItem } from '@prisma/client';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { ContactLink, ProfileMetaItem } from '@/server/lib/json-fields';
import type { AdminProfileBundle, SiteProfileDTO } from '@/server/services/profile.service';
import { ConfirmDialog } from './ConfirmDialog';
import { ImageUploadField } from './ImageUploadField';
import { PdfUploadField } from './PdfUploadField';
import { extractApiError, moveItem } from './helpers';

type TabKey = 'hero' | 'about' | 'focus' | 'contact';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'hero', label: 'Hero & Section Visibility' },
  { key: 'about', label: 'About Me' },
  { key: 'focus', label: 'What I Do' },
  { key: 'contact', label: 'Contact' },
];

type DeleteTarget =
  | { kind: 'experience'; item: ExperienceItem }
  | { kind: 'skill'; item: SkillItem }
  | { kind: 'focus'; item: FocusArea };

export type ProfileManagerProps = {
  initialBundle: AdminProfileBundle;
};

export function ProfileManager({ initialBundle }: ProfileManagerProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('hero');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Hero & visibility
  const [heroTitle, setHeroTitle] = useState(initialBundle.profile.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(initialBundle.profile.heroSubtitle);
  const [heroBadge, setHeroBadge] = useState(initialBundle.profile.heroBadge);
  const [heroIntro, setHeroIntro] = useState(initialBundle.profile.heroIntro);
  const [heroPrimaryCta, setHeroPrimaryCta] = useState(initialBundle.profile.heroPrimaryCta);
  const [heroSecondaryCta, setHeroSecondaryCta] = useState(initialBundle.profile.heroSecondaryCta);
  const [showAbout, setShowAbout] = useState(initialBundle.profile.showAbout);
  const [showFocusAreas, setShowFocusAreas] = useState(initialBundle.profile.showFocusAreas);
  const [showWorks, setShowWorks] = useState(initialBundle.profile.showWorks);
  const [showContact, setShowContact] = useState(initialBundle.profile.showContact);
  const [showResume, setShowResume] = useState(initialBundle.profile.showResume);
  const [showShowcase, setShowShowcase] = useState(initialBundle.profile.showShowcase);

  // About profile fields
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(
    initialBundle.profile.profileImageUrl,
  );
  const [resumeUrl, setResumeUrl] = useState<string | null>(initialBundle.profile.resumeUrl);
  const [aboutBio, setAboutBio] = useState(initialBundle.profile.aboutBio);
  const [profileMeta, setProfileMeta] = useState<ProfileMetaItem[]>(
    initialBundle.profile.profileMeta,
  );

  // Contact profile fields
  const [contactEmail, setContactEmail] = useState(initialBundle.profile.contactEmail);
  const [contactQrImageUrl, setContactQrImageUrl] = useState<string | null>(
    initialBundle.profile.contactQrImageUrl,
  );
  const [contactLinks, setContactLinks] = useState<ContactLink[]>(
    initialBundle.profile.contactLinks,
  );

  // Experiences state
  const [experiences, setExperiences] = useState<ExperienceItem[]>(initialBundle.experiences);
  const [expEditingId, setExpEditingId] = useState<string | null>(null);
  const [expPeriod, setExpPeriod] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expOrg, setExpOrg] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [isSavingExp, setIsSavingExp] = useState(false);

  // Skills state
  const [skills, setSkills] = useState<SkillItem[]>(initialBundle.skills);
  const [skillEditingId, setSkillEditingId] = useState<string | null>(null);
  const [skillName, setSkillName] = useState('');
  const [skillGroup, setSkillGroup] = useState('');
  const [isSavingSkill, setIsSavingSkill] = useState(false);

  // Focus areas state
  const [focusAreas, setFocusAreas] = useState<FocusArea[]>(initialBundle.focusAreas);
  const [focusEditingId, setFocusEditingId] = useState<string | null>(null);
  const [focusTitle, setFocusTitle] = useState('');
  const [focusDesc, setFocusDesc] = useState('');
  const [focusImageUrl, setFocusImageUrl] = useState<string | null>(null);
  const [focusVisible, setFocusVisible] = useState(true);
  const [isSavingFocus, setIsSavingFocus] = useState(false);

  // Shared delete dialog & per-list reorder locks
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isReorderingExperiences, setIsReorderingExperiences] = useState(false);
  const [isReorderingSkills, setIsReorderingSkills] = useState(false);
  const [isReorderingFocus, setIsReorderingFocus] = useState(false);

  const flashNotice = (message: string) => {
    setError(null);
    setNotice(message);
  };

  const saveProfilePatch = async (payload: Record<string, unknown>, successMessage: string) => {
    setIsSavingProfile(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'บันทึกข้อมูลไม่สำเร็จ'));
        return;
      }
      const updated = (await response.json()) as SiteProfileDTO;
      if ('profileImageUrl' in payload) {
        setProfileImageUrl(updated.profileImageUrl);
      }
      if ('contactQrImageUrl' in payload) {
        setContactQrImageUrl(updated.contactQrImageUrl);
      }
      if ('resumeUrl' in payload) {
        setResumeUrl(updated.resumeUrl);
      }
      if ('showResume' in payload) {
        setShowResume(updated.showResume);
      }
      flashNotice(successMessage);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveHero = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await saveProfilePatch(
      {
        heroTitle,
        heroSubtitle,
        heroBadge,
        heroIntro,
        heroPrimaryCta,
        heroSecondaryCta,
        showAbout,
        showFocusAreas,
        showWorks,
        showContact,
        showResume,
        showShowcase,
      },
      'บันทึก Hero และการเปิด-ปิด Section แล้ว',
    );
  };

  const handleSaveAboutProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedMeta: ProfileMetaItem[] = [];
    for (const item of profileMeta) {
      const label = item.label.trim();
      const value = item.value.trim();
      if (!label && !value) continue;
      if (!label) {
        setError('กรุณากรอกชื่อหัวข้อ (Label) ของข้อมูล Lanyard ให้ครบ หรือลบแถวที่ไม่ใช้งานออก');
        return;
      }
      cleanedMeta.push({ label, value });
    }
    setProfileMeta(cleanedMeta);
    await saveProfilePatch(
      {
        profileImageUrl: profileImageUrl || null,
        resumeUrl: resumeUrl || null,
        showResume,
        aboutBio,
        profileMeta: cleanedMeta,
      },
      'บันทึกข้อมูล About Me แล้ว',
    );
  };

  const handleSaveContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedLinks: ContactLink[] = [];
    for (const link of contactLinks) {
      const label = link.label.trim();
      const url = link.url.trim();
      const icon = link.icon.trim();
      if (!label && !url && !icon) continue;
      if (!label || !url) {
        setError('กรุณากรอกทั้งชื่อลิงก์และ URL ของ Contact Links ให้ครบถ้วน');
        return;
      }
      cleanedLinks.push({ label, url, icon });
    }
    setContactLinks(cleanedLinks);
    await saveProfilePatch(
      {
        contactEmail: contactEmail.trim(),
        contactQrImageUrl: contactQrImageUrl || null,
        contactLinks: cleanedLinks,
      },
      'บันทึกข้อมูลติดต่อแล้ว',
    );
  };

  // --- Experience CRUD ---
  const resetExpForm = () => {
    setExpEditingId(null);
    setExpPeriod('');
    setExpTitle('');
    setExpOrg('');
    setExpDesc('');
  };

  const handleSaveExperience = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!expPeriod.trim() || !expTitle.trim() || !expOrg.trim()) {
      setError('กรุณากรอกช่วงเวลา ตำแหน่ง และองค์กรให้ครบถ้วน');
      return;
    }
    setIsSavingExp(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        period: expPeriod.trim(),
        title: expTitle.trim(),
        organization: expOrg.trim(),
        description: expDesc.trim(),
      };
      const url = expEditingId
        ? `/api/admin/experiences/${expEditingId}`
        : '/api/admin/experiences';
      const response = await fetch(url, {
        method: expEditingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'บันทึกประสบการณ์ไม่สำเร็จ'));
        return;
      }
      const saved = (await response.json()) as ExperienceItem;
      setExperiences((prev) =>
        expEditingId ? prev.map((item) => (item.id === saved.id ? saved : item)) : [...prev, saved],
      );
      resetExpForm();
      flashNotice(expEditingId ? 'แก้ไขประสบการณ์แล้ว' : 'เพิ่มประสบการณ์แล้ว');
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsSavingExp(false);
    }
  };

  const handleReorderExperiences = async (index: number, direction: 'up' | 'down') => {
    if (isReorderingExperiences) return;
    const reordered = moveItem(experiences, index, direction);
    if (reordered.every((item, idx) => item.id === experiences[idx].id)) return;
    const previous = experiences;
    setExperiences(reordered);
    setIsReorderingExperiences(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch('/api/admin/experiences/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((item) => item.id) }),
      });
      if (!response.ok) {
        setExperiences(previous);
        setError(await extractApiError(response, 'จัดลำดับประสบการณ์ไม่สำเร็จ'));
      }
    } catch {
      setExperiences(previous);
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsReorderingExperiences(false);
    }
  };

  // --- Skill CRUD ---
  const resetSkillForm = () => {
    setSkillEditingId(null);
    setSkillName('');
    setSkillGroup('');
  };

  const handleSaveSkill = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!skillName.trim() || !skillGroup.trim()) {
      setError('กรุณากรอกชื่อทักษะและกลุ่มทักษะให้ครบถ้วน');
      return;
    }
    setIsSavingSkill(true);
    setError(null);
    setNotice(null);
    try {
      const payload = { name: skillName.trim(), group: skillGroup.trim() };
      const url = skillEditingId ? `/api/admin/skills/${skillEditingId}` : '/api/admin/skills';
      const response = await fetch(url, {
        method: skillEditingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'บันทึกทักษะไม่สำเร็จ'));
        return;
      }
      const saved = (await response.json()) as SkillItem;
      setSkills((prev) =>
        skillEditingId
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [...prev, saved],
      );
      resetSkillForm();
      flashNotice(skillEditingId ? 'แก้ไขทักษะแล้ว' : 'เพิ่มทักษะแล้ว');
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsSavingSkill(false);
    }
  };

  const handleReorderSkills = async (index: number, direction: 'up' | 'down') => {
    if (isReorderingSkills) return;
    const reordered = moveItem(skills, index, direction);
    if (reordered.every((item, idx) => item.id === skills[idx].id)) return;
    const previous = skills;
    setSkills(reordered);
    setIsReorderingSkills(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch('/api/admin/skills/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((item) => item.id) }),
      });
      if (!response.ok) {
        setSkills(previous);
        setError(await extractApiError(response, 'จัดลำดับทักษะไม่สำเร็จ'));
      }
    } catch {
      setSkills(previous);
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsReorderingSkills(false);
    }
  };

  // --- Focus Area CRUD ---
  const resetFocusForm = () => {
    setFocusEditingId(null);
    setFocusTitle('');
    setFocusDesc('');
    setFocusImageUrl(null);
    setFocusVisible(true);
  };

  const handleSaveFocusArea = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!focusTitle.trim() || !focusDesc.trim()) {
      setError('กรุณากรอกหัวข้อและคำอธิบายของ Focus Area ให้ครบถ้วน');
      return;
    }
    setIsSavingFocus(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        title: focusTitle.trim(),
        description: focusDesc.trim(),
        imageUrl: focusImageUrl || null,
        isVisible: focusVisible,
      };
      const url = focusEditingId
        ? `/api/admin/focus-areas/${focusEditingId}`
        : '/api/admin/focus-areas';
      const response = await fetch(url, {
        method: focusEditingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'บันทึก Focus Area ไม่สำเร็จ'));
        return;
      }
      const saved = (await response.json()) as FocusArea;
      setFocusAreas((prev) =>
        focusEditingId
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [...prev, saved],
      );
      resetFocusForm();
      flashNotice(focusEditingId ? 'แก้ไข Focus Area แล้ว' : 'เพิ่ม Focus Area แล้ว');
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsSavingFocus(false);
    }
  };

  const handleToggleFocusVisibility = async (area: FocusArea) => {
    setError(null);
    try {
      const response = await fetch(`/api/admin/focus-areas/${area.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVisible: !area.isVisible }),
      });
      if (!response.ok) {
        setError(await extractApiError(response, 'สลับสถานะการแสดงผลไม่สำเร็จ'));
        return;
      }
      const updated = (await response.json()) as FocusArea;
      setFocusAreas((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    }
  };

  const handleReorderFocusAreas = async (index: number, direction: 'up' | 'down') => {
    if (isReorderingFocus) return;
    const reordered = moveItem(focusAreas, index, direction);
    if (reordered.every((item, idx) => item.id === focusAreas[idx].id)) return;
    const previous = focusAreas;
    setFocusAreas(reordered);
    setIsReorderingFocus(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch('/api/admin/focus-areas/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((item) => item.id) }),
      });
      if (!response.ok) {
        setFocusAreas(previous);
        setError(await extractApiError(response, 'จัดลำดับ Focus Area ไม่สำเร็จ'));
      }
    } catch {
      setFocusAreas(previous);
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsReorderingFocus(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    setNotice(null);

    try {
      const endpoint =
        deleteTarget.kind === 'experience'
          ? `/api/admin/experiences/${deleteTarget.item.id}`
          : deleteTarget.kind === 'skill'
            ? `/api/admin/skills/${deleteTarget.item.id}`
            : `/api/admin/focus-areas/${deleteTarget.item.id}`;

      const response = await fetch(endpoint, { method: 'DELETE' });
      if (!response.ok) {
        setError(await extractApiError(response, 'ลบข้อมูลไม่สำเร็จ'));
        setDeleteTarget(null);
        return;
      }

      if (deleteTarget.kind === 'experience') {
        setExperiences((prev) => prev.filter((item) => item.id !== deleteTarget.item.id));
        if (expEditingId === deleteTarget.item.id) resetExpForm();
        flashNotice('ลบรายการประสบการณ์แล้ว');
      } else if (deleteTarget.kind === 'skill') {
        setSkills((prev) => prev.filter((item) => item.id !== deleteTarget.item.id));
        if (skillEditingId === deleteTarget.item.id) resetSkillForm();
        flashNotice('ลบรายการทักษะแล้ว');
      } else {
        setFocusAreas((prev) => prev.filter((item) => item.id !== deleteTarget.item.id));
        if (focusEditingId === deleteTarget.item.id) resetFocusForm();
        flashNotice('ลบรายการ Focus Area แล้ว');
      }
      setDeleteTarget(null);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          โปรไฟล์ & หน้าเว็บ (Profile & Sections)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          แก้ไขข้อความ รูปภาพ และเปิด-ปิดแต่ละ Section บนหน้าแรกของพอร์ตโฟลิโอ
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="ส่วนแก้ไขโปรไฟล์"
        className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.key);
                setError(null);
                setNotice(null);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-[#1557D6] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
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

      {/* TAB 1: Hero & Section Visibility */}
      {activeTab === 'hero' ? (
        <form onSubmit={(event) => void handleSaveHero(event)} className="space-y-6">
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">ข้อความส่วน Hero</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="hero-title" className="block text-sm font-medium text-slate-800">
                  หัวข้อหลัก (Hero Title)
                </label>
                <input
                  id="hero-title"
                  type="text"
                  value={heroTitle}
                  onChange={(event) => setHeroTitle(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label htmlFor="hero-subtitle" className="block text-sm font-medium text-slate-800">
                  หัวข้อรอง (Hero Subtitle)
                </label>
                <input
                  id="hero-subtitle"
                  type="text"
                  value={heroSubtitle}
                  onChange={(event) => setHeroSubtitle(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="hero-badge" className="block text-sm font-medium text-slate-800">
                ข้อความป้ายสติ๊กเกอร์ (Hero Badge)
              </label>
              <input
                id="hero-badge"
                type="text"
                value={heroBadge}
                onChange={(event) => setHeroBadge(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="hero-intro" className="block text-sm font-medium text-slate-800">
                คำแนะนำตัว (Hero Intro)
              </label>
              <textarea
                id="hero-intro"
                rows={3}
                value={heroIntro}
                onChange={(event) => setHeroIntro(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="hero-primary-cta"
                  className="block text-sm font-medium text-slate-800"
                >
                  ปุ่มหลัก (Primary CTA)
                </label>
                <input
                  id="hero-primary-cta"
                  type="text"
                  value={heroPrimaryCta}
                  onChange={(event) => setHeroPrimaryCta(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label
                  htmlFor="hero-secondary-cta"
                  className="block text-sm font-medium text-slate-800"
                >
                  ปุ่มรอง (Secondary CTA)
                </label>
                <input
                  id="hero-secondary-cta"
                  type="text"
                  value={heroSecondaryCta}
                  onChange={(event) => setHeroSecondaryCta(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">เปิด-ปิด Section บนหน้าแรก</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Orbis 3D Showcase', desc: 'แกลเลอรี 3 มิติแบบหมุนลากได้ (Sphere / Dome / Helix / Tunnel) หลัง Hero', checked: showShowcase, set: setShowShowcase },
                { label: 'About Me', desc: 'ประวัติ การ์ด Lanyard ประสบการณ์ และทักษะ', checked: showAbout, set: setShowAbout },
                { label: 'What I Do', desc: 'การ์ดความเชี่ยวชาญ / บริการบนบอร์ดไม้', checked: showFocusAreas, set: setShowFocusAreas },
                { label: 'Works Showcase', desc: 'โฟลเดอร์หมวดหมู่และรายการผลงาน', checked: showWorks, set: setShowWorks },
                { label: 'Contact & Footer', desc: 'อีเมล QR Code และปุ่มโซเชียลท้ายหน้า', checked: showContact, set: setShowContact },
                { label: 'ปุ่มเปิดอ่าน Resume (PDF)', desc: 'แสดงปุ่มเปิดอ่าน Resume ในหน้า Hero และ About เมื่ออัปโหลดไฟล์ PDF ในแท็บ About Me แล้ว', checked: showResume, set: setShowResume },
              ].map((toggle) => (
                <label
                  key={toggle.label}
                  className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50"
                >
                  <div>
                    <span className="block text-sm font-semibold text-slate-900">
                      {toggle.label}
                    </span>
                    <span className="text-xs text-slate-500">{toggle.desc}</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={toggle.checked}
                    onChange={(event) => toggle.set(event.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#1557D6]"
                  />
                </label>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingProfile}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1557D6] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#0F46B3] disabled:opacity-60"
            >
              {isSavingProfile ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>บันทึก Hero & Visibility</span>
            </button>
          </div>
        </form>
      ) : null}

      {/* TAB 2: About Me */}
      {activeTab === 'about' ? (
        <div className="space-y-6">
          <form
            onSubmit={(event) => void handleSaveAboutProfile(event)}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <h2 className="text-base font-semibold text-slate-900">
              รูปโปรไฟล์, ประวัติ และข้อมูล Lanyard
            </h2>

            <div className="grid gap-6 lg:grid-cols-3">
              <div>
                <ImageUploadField
                  label="รูปโปรไฟล์ (Profile Photo)"
                  value={profileImageUrl}
                  onChange={setProfileImageUrl}
                  aspectClassName="aspect-[4/5]"
                  disabled={isSavingProfile}
                />
              </div>

              <div className="space-y-4 lg:col-span-2">
                <div>
                  <label htmlFor="about-bio" className="block text-sm font-medium text-slate-800">
                    ประวัติแนะนำตัว (Bio)
                  </label>
                  <textarea
                    id="about-bio"
                    rows={5}
                    value={aboutBio}
                    onChange={(event) => setAboutBio(event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-800">
                      ข้อมูลในการ์ด Lanyard (Key–Value)
                    </span>
                    <button
                      type="button"
                      onClick={() => setProfileMeta((prev) => [...prev, { label: '', value: '' }])}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>เพิ่มแถว</span>
                    </button>
                  </div>

                  {profileMeta.map((meta, idx) => (
                    <div key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={meta.label}
                        onChange={(event) =>
                          setProfileMeta((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, label: event.target.value } : item,
                            ),
                          )
                        }
                        placeholder="หัวข้อ เช่น Location"
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#1557D6] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={meta.value}
                        onChange={(event) =>
                          setProfileMeta((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, value: event.target.value } : item,
                            ),
                          )
                        }
                        placeholder="ค่า เช่น Bangkok, TH"
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#1557D6] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`ลบข้อมูล Lanyard แถวที่ ${idx + 1}`}
                        onClick={() => setProfileMeta((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-200 pt-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">ไฟล์ Resume (PDF)</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  เมื่อเปิดใช้งานและมีไฟล์ PDF ระบบจะแสดงปุ่มเปิดอ่านไฟล์ในแท็บใหม่บนหน้า Hero และ About
                </p>
              </div>

              <PdfUploadField
                label="อัปโหลดไฟล์ Resume (.pdf)"
                value={resumeUrl}
                onChange={setResumeUrl}
                disabled={isSavingProfile}
              />

              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
                <div>
                  <span className="block text-sm font-semibold text-slate-900">
                    เปิดแสดงปุ่มเปิดอ่าน Resume (PDF) บนหน้าเว็บ
                  </span>
                  <span className="text-xs text-slate-500">
                    หากปิดสวิตช์นี้ ปุ่มจะถูกซ่อนจากผู้เข้าชมหน้าเว็บทั้งหมด
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={showResume}
                  onChange={(event) => setShowResume(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#1557D6]"
                />
              </label>

              {showResume && !resumeUrl ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                  เปิดใช้งานปุ่ม Resume แล้ว แต่ยังไม่ได้อัปโหลดไฟล์ PDF — กรุณาอัปโหลดไฟล์เพื่อให้ปุ่มแสดงบนหน้าเว็บ
                </p>
              ) : null}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1557D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F46B3] disabled:opacity-60"
              >
                {isSavingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                <span>บันทึกโปรไฟล์ & Lanyard</span>
              </button>
            </div>
          </form>

          {/* Experiences */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                ไทม์ไลน์ประสบการณ์ (Experience)
              </h2>
              {expEditingId ? (
                <button
                  type="button"
                  onClick={resetExpForm}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ยกเลิกการแก้ไข</span>
                </button>
              ) : null}
            </div>

            <form
              onSubmit={(event) => void handleSaveExperience(event)}
              className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-3"
            >
              <input
                type="text"
                required
                value={expPeriod}
                onChange={(event) => setExpPeriod(event.target.value)}
                placeholder="ช่วงเวลา เช่น 2024 – Present"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1557D6] focus:outline-none"
              />
              <input
                type="text"
                required
                value={expTitle}
                onChange={(event) => setExpTitle(event.target.value)}
                placeholder="ตำแหน่ง / บทบาท"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1557D6] focus:outline-none"
              />
              <input
                type="text"
                required
                value={expOrg}
                onChange={(event) => setExpOrg(event.target.value)}
                placeholder="องค์กร / บริษัท"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1557D6] focus:outline-none"
              />
              <textarea
                rows={2}
                value={expDesc}
                onChange={(event) => setExpDesc(event.target.value)}
                placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1557D6] focus:outline-none md:col-span-2"
              />
              <div className="flex items-end justify-end">
                <button
                  type="submit"
                  disabled={isSavingExp}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1557D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F46B3] disabled:opacity-60 md:w-auto"
                >
                  {isSavingExp ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{expEditingId ? 'อัปเดต' : 'เพิ่มประสบการณ์'}</span>
                </button>
              </div>
            </form>

            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {experiences.length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-slate-400">
                  ยังไม่มีรายการประสบการณ์
                </li>
              ) : (
                experiences.map((item, idx) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col">
                        <button
                          type="button"
                          aria-label={`เลื่อนประสบการณ์ "${item.title}" ขึ้น`}
                          disabled={isReorderingExperiences || idx === 0}
                          onClick={() => void handleReorderExperiences(idx, 'up')}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`เลื่อนประสบการณ์ "${item.title}" ลง`}
                          disabled={isReorderingExperiences || idx === experiences.length - 1}
                          onClick={() => void handleReorderExperiences(idx, 'down')}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {item.title}{' '}
                          <span className="font-normal text-slate-500">@ {item.organization}</span>
                        </p>
                        <p className="text-xs font-medium text-[#1557D6]">{item.period}</p>
                        {item.description ? (
                          <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 sm:shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setExpEditingId(item.id);
                          setExpPeriod(item.period);
                          setExpTitle(item.title);
                          setExpOrg(item.organization);
                          setExpDesc(item.description);
                        }}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-blue-50 hover:text-[#1557D6]"
                        aria-label={`แก้ไขประสบการณ์ "${item.title}"`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'experience', item })}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        aria-label={`ลบประสบการณ์ "${item.title}"`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </section>

          {/* Skills */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">ทักษะ (Skills)</h2>
              {skillEditingId ? (
                <button
                  type="button"
                  onClick={resetSkillForm}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ยกเลิกการแก้ไข</span>
                </button>
              ) : null}
            </div>

            <form
              onSubmit={(event) => void handleSaveSkill(event)}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row"
            >
              <input
                type="text"
                required
                value={skillName}
                onChange={(event) => setSkillName(event.target.value)}
                placeholder="ชื่อทักษะ เช่น Figma"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1557D6] focus:outline-none"
              />
              <input
                type="text"
                required
                value={skillGroup}
                onChange={(event) => setSkillGroup(event.target.value)}
                placeholder="กลุ่ม เช่น Design Tools"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1557D6] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSavingSkill}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1557D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F46B3] disabled:opacity-60"
              >
                {isSavingSkill ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{skillEditingId ? 'อัปเดต' : 'เพิ่มทักษะ'}</span>
              </button>
            </form>

            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {skills.length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-slate-400">ยังไม่มีรายการทักษะ</li>
              ) : (
                skills.map((item, idx) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col">
                        <button
                          type="button"
                          aria-label={`เลื่อนทักษะ "${item.name}" ขึ้น`}
                          disabled={isReorderingSkills || idx === 0}
                          onClick={() => void handleReorderSkills(idx, 'up')}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`เลื่อนทักษะ "${item.name}" ลง`}
                          disabled={isReorderingSkills || idx === skills.length - 1}
                          onClick={() => void handleReorderSkills(idx, 'down')}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <span className="text-sm font-medium text-slate-900">{item.name}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                        {item.group}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSkillEditingId(item.id);
                          setSkillName(item.name);
                          setSkillGroup(item.group);
                        }}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-blue-50 hover:text-[#1557D6]"
                        aria-label={`แก้ไขทักษะ "${item.name}"`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'skill', item })}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        aria-label={`ลบทักษะ "${item.name}"`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      ) : null}

      {/* TAB 3: What I Do (Focus Areas) */}
      {activeTab === 'focus' ? (
        <div className="space-y-6">
          <form
            onSubmit={(event) => void handleSaveFocusArea(event)}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {focusEditingId ? 'แก้ไข Focus Area' : 'เพิ่ม Focus Area ใหม่'}
              </h2>
              {focusEditingId ? (
                <button
                  type="button"
                  onClick={resetFocusForm}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ยกเลิกการแก้ไข</span>
                </button>
              ) : null}
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                <div>
                  <label htmlFor="focus-title" className="block text-sm font-medium text-slate-800">
                    หัวข้อ <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="focus-title"
                    type="text"
                    required
                    value={focusTitle}
                    onChange={(event) => setFocusTitle(event.target.value)}
                    placeholder="เช่น Brand & Identity"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label htmlFor="focus-desc" className="block text-sm font-medium text-slate-800">
                    คำอธิบาย <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="focus-desc"
                    rows={3}
                    required
                    value={focusDesc}
                    onChange={(event) => setFocusDesc(event.target.value)}
                    placeholder="สรุปขอบเขตงานหรือสิ่งที่ส่งมอบ"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={focusVisible}
                    onChange={(event) => setFocusVisible(event.target.checked)}
                    className="h-4 w-4 accent-[#1557D6]"
                  />
                  <span>แสดงบนหน้าเว็บไซต์ (Visible)</span>
                </label>
              </div>
              <div>
                <ImageUploadField
                  label="รูปภาพประกอบ (ถ้ามี)"
                  value={focusImageUrl}
                  onChange={setFocusImageUrl}
                  disabled={isSavingFocus}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingFocus}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1557D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F46B3] disabled:opacity-60"
              >
                {isSavingFocus ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{focusEditingId ? 'บันทึกการแก้ไข' : 'เพิ่ม Focus Area'}</span>
              </button>
            </div>
          </form>

          <ul className="space-y-3">
            {focusAreas.length === 0 ? (
              <li className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-400">
                ยังไม่มีรายการ Focus Area
              </li>
            ) : (
              focusAreas.map((area, idx) => (
                <li
                  key={area.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col">
                      <button
                        type="button"
                        aria-label={`เลื่อน Focus Area "${area.title}" ขึ้น`}
                        disabled={isReorderingFocus || idx === 0}
                        onClick={() => void handleReorderFocusAreas(idx, 'up')}
                        className="rounded p-0.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`เลื่อน Focus Area "${area.title}" ลง`}
                        disabled={isReorderingFocus || idx === focusAreas.length - 1}
                        onClick={() => void handleReorderFocusAreas(idx, 'down')}
                        className="rounded p-0.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    {area.imageUrl ? (
                      <img
                        src={area.imageUrl}
                        alt={area.title}
                        className="h-14 w-20 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{area.title}</span>
                        {!area.isVisible ? (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                            ซ่อนอยู่
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                        {area.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 sm:shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleFocusVisibility(area)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {area.isVisible ? (
                        <>
                          <Eye className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          <span>แสดง</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          <span>ซ่อน</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFocusEditingId(area.id);
                        setFocusTitle(area.title);
                        setFocusDesc(area.description);
                        setFocusImageUrl(area.imageUrl);
                        setFocusVisible(area.isVisible);
                      }}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-blue-50 hover:text-[#1557D6]"
                      aria-label={`แก้ไข Focus Area "${area.title}"`}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'focus', item: area })}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      aria-label={`ลบ Focus Area "${area.title}"`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}

      {/* TAB 4: Contact */}
      {activeTab === 'contact' ? (
        <form
          onSubmit={(event) => void handleSaveContact(event)}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div>
                <label htmlFor="contact-email" className="block text-sm font-medium text-slate-800">
                  อีเมลติดต่อ (Contact Email)
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  placeholder="hello@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-800">
                    ช่องทางติดต่อ / โซเชียล (Contact Links)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setContactLinks((prev) => [...prev, { label: '', url: '', icon: '' }])
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>เพิ่มช่องทาง</span>
                  </button>
                </div>

                {contactLinks.length === 0 ? (
                  <p className="text-xs text-slate-400">เช่น Instagram, Behance, LinkedIn, LINE</p>
                ) : (
                  <div className="space-y-2.5">
                    {contactLinks.map((link, idx) => (
                      <div
                        key={idx}
                        className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12 sm:items-center"
                      >
                        <input
                          type="text"
                          value={link.label}
                          onChange={(event) =>
                            setContactLinks((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, label: event.target.value } : item,
                              ),
                            )
                          }
                          placeholder="Label"
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm sm:col-span-3"
                        />
                        <input
                          type="text"
                          value={link.url}
                          onChange={(event) =>
                            setContactLinks((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, url: event.target.value } : item,
                              ),
                            )
                          }
                          placeholder="https://..."
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs sm:col-span-5"
                        />
                        <input
                          type="text"
                          value={link.icon}
                          onChange={(event) =>
                            setContactLinks((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, icon: event.target.value } : item,
                              ),
                            )
                          }
                          placeholder="icon (optional)"
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-3"
                        />
                        <div className="flex justify-end sm:col-span-1">
                          <button
                            type="button"
                            aria-label={`ลบช่องทางติดต่อที่ ${idx + 1}`}
                            onClick={() =>
                              setContactLinks((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <ImageUploadField
                label="รูป QR Code ติดต่อ"
                value={contactQrImageUrl}
                onChange={setContactQrImageUrl}
                aspectClassName="aspect-square"
                disabled={isSavingProfile}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingProfile}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1557D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F46B3] disabled:opacity-60"
            >
              {isSavingProfile ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>บันทึกข้อมูลติดต่อ</span>
            </button>
          </div>
        </form>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === 'experience'
            ? 'ยืนยันการลบประสบการณ์'
            : deleteTarget?.kind === 'skill'
              ? 'ยืนยันการลบทักษะ'
              : 'ยืนยันการลบ Focus Area'
        }
        description={
          deleteTarget?.kind === 'experience'
            ? `ต้องการลบ "${deleteTarget.item.title}" ออกจากไทม์ไลน์หรือไม่?`
            : deleteTarget?.kind === 'skill'
              ? `ต้องการลบทักษะ "${deleteTarget.item.name}" หรือไม่?`
              : deleteTarget?.kind === 'focus'
                ? `ต้องการลบ Focus Area "${deleteTarget.item.title}" หรือไม่?`
                : ''
        }
        confirmLabel="ยืนยันการลบ"
        busy={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
