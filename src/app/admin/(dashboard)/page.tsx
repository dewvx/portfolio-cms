import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Eye,
  FileEdit,
  FolderKanban,
  Globe,
  ImageOff,
  Layers,
  Plus,
  Tags,
} from 'lucide-react';
import { formatAdminDate } from '@/components/admin/helpers';
import { getDashboardStats } from '@/server/services/profile.service';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const stats = await getDashboardStats();

  const kpis = [
    {
      label: 'ผลงานทั้งหมด',
      sublabel: 'Total Projects',
      value: stats.totalProjects,
      icon: FolderKanban,
      tone: 'bg-blue-50 text-[#1557D6]',
    },
    {
      label: 'เผยแพร่แล้ว',
      sublabel: 'Published',
      value: stats.publishedProjects,
      icon: Globe,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'แบบร่าง',
      sublabel: 'Drafts',
      value: stats.draftProjects,
      icon: FileEdit,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'หมวดหมู่',
      sublabel: 'Categories',
      value: stats.categoryCount,
      icon: Tags,
      tone: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'ความเชี่ยวชาญ',
      sublabel: 'Focus Areas',
      value: stats.focusAreaCount,
      icon: Layers,
      tone: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'ยอดเข้าชมรวม',
      sublabel: 'Total Views',
      value: stats.totalViews.toLocaleString('en-US'),
      icon: Eye,
      tone: 'bg-sky-50 text-sky-700',
    },
  ];
  const maxViews = Math.max(1, ...stats.topProjects.map((project) => project.viewCount));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            ภาพรวมเนื้อหาพอร์ตโฟลิโอและรายการผลงานที่แก้ไขล่าสุด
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

      {stats.isDefaultPassword ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">กำลังใช้รหัสผ่านเริ่มต้นจากระบบ</p>
              <p className="text-xs text-amber-800">
                แนะนำให้เปลี่ยนรหัสผ่านผู้ดูแลระบบทันทีในหน้า Settings เพื่อความปลอดภัย
              </p>
            </div>
          </div>
          <Link
            href="/admin/settings"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            <span>ไปหน้าตั้งค่า</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {/* KPI Cards */}
      <section aria-label="สถิติภาพรวม" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.sublabel}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{kpi.sublabel}</span>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.tone}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{kpi.value}</p>
              <p className="mt-1 text-xs font-medium text-slate-600">{kpi.label}</p>
            </div>
          );
        })}
      </section>

      {/* Project Views Analytics */}
      <section
        aria-label="สถิติยอดเข้าชมผลงาน"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#1557D6]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              ยอดเข้าชมผลงานยอดนิยม (Project Views Analytics)
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            นับยอดเข้าชมแบบไม่เก็บข้อมูลส่วนบุคคล และไม่นับการเปิดดูจากผู้ดูแลระบบ
          </span>
        </div>

        {stats.topProjects.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500">
            ยังไม่มีผลงานที่เผยแพร่สำหรับแสดงสถิติการเข้าชม
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 px-5 py-2 sm:px-6">
            {stats.topProjects.map((project, idx) => {
              const widthPercent =
                project.viewCount === 0
                  ? 0
                  : Math.max(4, Math.round((project.viewCount / maxViews) * 100));
              return (
                <li key={project.id} className="space-y-2 py-3.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="w-5 shrink-0 font-mono text-xs font-semibold text-slate-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <Link
                        href={`/admin/projects/${project.id}`}
                        className="truncate font-medium text-slate-900 hover:text-[#1557D6]"
                      >
                        {project.title}
                      </Link>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold text-slate-700">
                      <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {project.viewCount.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#1557D6] transition-all"
                      style={{ width: `${widthPercent}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Recently Updated Projects */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <h2 className="text-base font-semibold text-slate-900">ผลงานที่อัปเดตล่าสุด</h2>
          <Link
            href="/admin/projects"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#1557D6] hover:underline"
          >
            <span>ดูทั้งหมด</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {stats.recentProjects.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            ยังไม่มีผลงานในระบบ คลิก &ldquo;เพิ่มผลงานใหม่&rdquo; เพื่อเริ่มต้น
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">ผลงาน</th>
                  <th className="px-5 py-3">หมวดหมู่</th>
                  <th className="px-5 py-3">สถานะ</th>
                  <th className="px-5 py-3 text-right">ยอดเข้าชม</th>
                  <th className="px-5 py-3">อัปเดตล่าสุด</th>
                  <th className="px-5 py-3 text-right">แก้ไข</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentProjects.map((project) => {
                  const thumb = project.coverImageUrl || project.images[0]?.imageUrl || null;
                  return (
                    <tr key={project.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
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
                            <p className="truncate font-semibold text-slate-900">{project.title}</p>
                            <p className="truncate font-mono text-xs text-slate-500">
                              /{project.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {project.category?.name ?? 'ไม่มีหมวดหมู่'}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            project.isPublished
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {project.isPublished ? 'เผยแพร่' : 'แบบร่าง'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-slate-600">
                        {project.viewCount.toLocaleString('en-US')}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {formatAdminDate(project.updatedAt)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/admin/projects/${project.id}`}
                          className="font-medium text-[#1557D6] hover:underline"
                        >
                          แก้ไข
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
