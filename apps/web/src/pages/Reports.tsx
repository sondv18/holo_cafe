// SPDX-License-Identifier: GPL-3.0-or-later
// Báo cáo theo khoảng ngày: doanh thu thực thu, số đơn / ly, theo phương thức, theo hình thức phục vụ,
// theo ngày, theo giờ, món bán chạy, giảm giá, hoàn tiền, ly hủy. Xuất Excel.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PAY_METHODS, PAY_METHOD_LABELS, type ReportDto } from '@cafe/shared';
import { Download } from 'lucide-react';
import { api, download, errMsg } from '../lib/api.ts';
import { t } from '../lib/i18n.ts';
import { fmtDate, fmtNum, fmtVnd, todayIso } from '../lib/format.ts';
import { toast } from '../lib/store.ts';
import { Button, Card, Empty, Field, Input, Loading, PageHeader } from '../components/ui.tsx';
import { modeLabel } from '../components/cafe.tsx';

const monthStart = () => todayIso().slice(0, 8) + '01';

export default function Reports() {
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(todayIso);
  const q = useQuery({ queryKey: ['report', from, to], queryFn: () => api.get<ReportDto>(`/reports?from=${from}&to=${to}`), enabled: !!from && !!to && from <= to });
  const r = q.data;
  const maxDay = Math.max(1, ...(r?.byDay.map((d) => d.revenue) ?? [1]));
  const maxHour = Math.max(1, ...(r?.byHour.map((d) => d.revenue) ?? [1]));
  return (
    <div className="space-y-4">
      <PageHeader
        title={t('Báo cáo')}
        actions={
          <div className="flex flex-wrap items-end gap-2" data-tour="reports-range">
            <Field label={t('Từ ngày')}>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label={t('Đến ngày')}>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
            <Button data-tour="reports-export" variant="outline" onClick={() => download(`/reports/export?from=${from}&to=${to}`, 'bao-cao.xlsx').catch((e) => toast(errMsg(e), 'error'))}>
              <Download size={16} /> {t('Xuất Excel')}
            </Button>
          </div>
        }
      />
      {!r ? (
        <Loading />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-tour="reports-stats">
            <Stat label={t('Doanh thu thực thu')} value={fmtVnd(r.revenue)} tone="text-emerald-600" />
            <Stat label={t('Số đơn / ly')} value={`${fmtNum(r.orders)} / ${fmtNum(r.cups)}`} />
            <Stat label={t('Trung bình mỗi đơn')} value={fmtVnd(r.avgOrder)} />
            <Stat label={t('Giảm giá · Hoàn tiền')} value={`${fmtVnd(r.discount)} · ${fmtVnd(r.refunds)}`} tone="text-amber-600" />
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Card title={t('Theo phương thức thanh toán')}>
              {PAY_METHODS.map((m) => (
                <Line key={m} a={t(PAY_METHOD_LABELS[m])} b={fmtVnd(r.byMethod[m] ?? 0)} />
              ))}
            </Card>
            <Card title={t('Theo hình thức phục vụ')}>
              {r.byMode.length === 0 ? <Empty title={t('Chưa có đơn')} /> : r.byMode.map((m) => <Line key={m.mode} a={`${modeLabel(m.mode)} · ${t('{n} đơn', { n: m.orders })}`} b={fmtVnd(m.amount)} />)}
            </Card>
            <Card title={t('Theo ngày')}>
              {r.byDay.map((d) => (
                <Bar key={d.day} label={fmtDate(d.day)} v={d.revenue} max={maxDay} extra={t('{n} đơn', { n: d.orders })} />
              ))}
            </Card>
            <Card title={t('Theo giờ')}>
              {r.byHour.map((d) => (
                <Bar key={d.hour} label={`${String(d.hour).padStart(2, '0')}h`} v={d.revenue} max={maxHour} />
              ))}
            </Card>
            <Card title={t('Món bán chạy')}>
              {r.topItems.map((it) => (
                <Line key={it.name} a={`${it.name} × ${fmtNum(it.qty)}`} b={fmtVnd(it.amount)} />
              ))}
            </Card>
            <Card title={t('Hủy & điều chỉnh')}>
              <Line a={t('Đơn đã hủy')} b={fmtNum(r.cancelledOrders)} />
              <Line a={t('Ly hủy')} b={`${fmtNum(r.voids.qty)} · ${fmtVnd(r.voids.amount)}`} />
              <Line a={t('Số hóa đơn')} b={fmtNum(r.invoices)} />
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
      <div className={`mt-1 text-2xl font-bold ${tone ?? 'text-slate-900'}`}>{value}</div>
    </Card>
  );
}
const Line = ({ a, b }: { a: string; b: string }) => (
  <div className="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0">
    <span>{a}</span>
    <span className="tabular-nums">{b}</span>
  </div>
);
const Bar = ({ label, v, max, extra }: { label: string; v: number; max: number; extra?: string }) => (
  <div className="flex items-center gap-2 py-0.5 text-sm">
    <span className="w-20 shrink-0 text-slate-500">{label}</span>
    <div className="h-3 flex-1 rounded bg-slate-100">
      <div className="h-3 rounded bg-brand-500" style={{ width: `${Math.round((v / max) * 100)}%` }} />
    </div>
    <span className="w-28 shrink-0 text-right tabular-nums">{fmtVnd(v)}</span>
    {extra && <span className="w-16 shrink-0 text-right text-xs text-slate-400">{extra}</span>}
  </div>
);
