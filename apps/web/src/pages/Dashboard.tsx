// SPDX-License-Identifier: GPL-3.0-or-later
// Tổng quan trong ngày: doanh thu, số đơn / ly, bàn đang có khách, ly chờ pha; doanh thu theo giờ; món bán chạy.
import { useQuery } from '@tanstack/react-query';
import { ROLE_LABELS, type DashboardDto, type ShopDto } from '@cafe/shared';
import { api } from '../lib/api.ts';
import { t } from '../lib/i18n.ts';
import { fmtNum, fmtVnd } from '../lib/format.ts';
import { useApp } from '../lib/store.ts';
import { Card, Empty, Loading, PageHeader } from '../components/ui.tsx';
import { OnboardingChecklist } from '../onboarding/index.ts';

export default function Dashboard() {
  const me = useApp((s) => s.me)!;
  const shop = useQuery({ queryKey: ['shop'], queryFn: () => api.get<ShopDto>('/shop') });
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<DashboardDto>('/dashboard'), refetchInterval: 30_000 });
  const d = q.data;
  const maxHour = Math.max(1, ...(d?.byHour.map((h) => h.revenue) ?? [1]));
  return (
    <div className="space-y-4">
      <PageHeader title={shop.data?.name ?? 'HOLO Cafe'} subtitle={`${me.fullName} · ${t(ROLE_LABELS[me.role])}`} />
      <OnboardingChecklist />
      {!d ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-tour="dash-stats">
            <Stat label={t('Doanh thu hôm nay')} value={fmtVnd(d.revenueToday)} tone="text-emerald-600" />
            <Stat label={t('Đơn · ly hôm nay')} value={`${fmtNum(d.ordersToday)} · ${fmtNum(d.cupsToday)}`} />
            <Stat label={t('Trung bình mỗi đơn')} value={fmtVnd(d.avgOrder)} />
            <Stat label={t('Bàn có khách · ly chờ pha')} value={`${fmtNum(d.tablesInUse)} · ${fmtNum(d.pendingPrep)}`} tone="text-amber-600" />
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-2" data-tour="dash-charts">
            <Card title={t('Doanh thu theo giờ')}>
              {d.byHour.length === 0 ? (
                <Empty title={t('Chưa có doanh thu hôm nay')} />
              ) : (
                <div className="space-y-2">
                  {d.byHour.map((h) => (
                    <div key={h.hour} className="flex items-center gap-2 text-sm">
                      <span className="w-14 shrink-0 text-slate-500">{String(h.hour).padStart(2, '0')}h</span>
                      <div className="h-4 flex-1 rounded bg-slate-100">
                        <div className="h-4 rounded bg-brand-500" style={{ width: `${Math.round((h.revenue / maxHour) * 100)}%` }} />
                      </div>
                      <span className="w-24 shrink-0 text-right tabular-nums">{fmtVnd(h.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
            <Card title={t('Món bán chạy hôm nay')}>
              {d.topItems.length === 0 ? (
                <Empty title={t('Chưa có món nào bán ra')} />
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500">
                      <th className="pb-2 font-medium">{t('Món')}</th>
                      <th className="pb-2 text-right font-medium">{t('SL')}</th>
                      <th className="pb-2 text-right font-medium">{t('Doanh thu')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.topItems.map((it) => (
                      <tr key={it.name} className="border-t border-slate-100">
                        <td className="py-1.5">{it.name}</td>
                        <td className="py-1.5 text-right tabular-nums">{fmtNum(it.qty)}</td>
                        <td className="py-1.5 text-right tabular-nums">{fmtVnd(it.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <Card>
      <div className="text-sm text-slate-500">{label}</div>
      <div className={`mt-1 text-lg font-bold sm:text-2xl ${tone ?? 'text-slate-900'}`}>{value}</div>
    </Card>
  );
}
