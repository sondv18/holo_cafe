// SPDX-License-Identifier: GPL-3.0-or-later
// Thanh toán: kiểm hóa đơn, giảm giá, thu tiền (một hoặc nhiều hình thức), đóng phiên → bàn chờ dọn.
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import type { BillDto, InvoiceDto } from '@cafe/shared';
import { api, errMsg } from '../lib/api.ts';
import { newKey } from '../lib/live.ts';
import { t } from '../lib/i18n.ts';
import { fmtVnd } from '../lib/format.ts';
import { toast, useApp } from '../lib/store.ts';
import { Badge, Button, Card, Field, Input, Loading, PageHeader, Select } from '../components/ui.tsx';

type Pay = { method: 'cash' | 'transfer' | 'card'; amount: number };
const METHODS: Pay['method'][] = ['cash', 'transfer', 'card'];
const METHOD_LABEL: Record<Pay['method'], string> = { cash: 'Tiền mặt', transfer: 'Chuyển khoản', card: 'Thẻ' };

export default function Payment() {
  const { sessionId } = useParams();
  const nav = useNavigate();
  const can = useApp((s) => s.can);
  const q = useQuery({ queryKey: ['bill', sessionId], queryFn: () => api.get<BillDto>(`/sessions/${sessionId}/bill`), enabled: !!sessionId });
  const [discount, setDiscount] = useState(0);
  const [note, setNote] = useState('');
  const [pays, setPays] = useState<Pay[]>([{ method: 'cash', amount: 0 }]);
  const [done, setDone] = useState<InvoiceDto | null>(null);

  const subtotal = q.data?.subtotal ?? 0;
  const total = Math.max(0, subtotal - discount);
  const paid = pays.reduce((n, p) => n + (p.amount || 0), 0);
  const change = Math.max(0, paid - total);

  const pay = useMutation({
    mutationFn: () => api.post<InvoiceDto>('/pay', { sessionId, clientKey: newKey(), discount, note, payments: pays.filter((p) => p.amount > 0) }),
    onSuccess: (inv) => setDone(inv),
    onError: (e) => toast(errMsg(e), 'error'),
  });

  const fillRest = useMemo(() => () => setPays((ps) => ps.map((p, i) => (i === 0 ? { ...p, amount: total } : p))), [total]);

  if (done) {
    return (
      <div className="mx-auto max-w-md">
        <PageHeader title={t('Đã thanh toán')} subtitle={`${done.code} · ${done.tableNames.join(' + ')}`} />
        <Card>
          <div className="space-y-1 text-sm">
            <Row label={t('Tiền món')} value={fmtVnd(done.subtotal)} />
            {done.discount > 0 && <Row label={t('Giảm giá')} value={`-${fmtVnd(done.discount)}`} />}
            <Row label={t('Tổng thanh toán')} value={fmtVnd(done.total)} bold />
            <Row label={t('Khách trả')} value={fmtVnd(done.paid)} />
            {done.change > 0 && <Row label={t('Tiền thừa')} value={fmtVnd(done.change)} bold />}
          </div>
          <Button className="mt-4 w-full" onClick={() => nav('/map')}>{t('Về sơ đồ bàn')}</Button>
        </Card>
      </div>
    );
  }

  if (!q.data) return <Loading />;
  const b = q.data;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader
        title={t('Hóa đơn {code}', { code: b.code })}
        subtitle={b.tableNames.join(' + ')}
        back={<Button variant="ghost" size="sm" onClick={() => nav(`/order/${sessionId}`)}>← {t('Về đơn')}</Button>}
      />
      {!b.servedAll && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">{t('Còn {n} suất chưa mang ra bàn. Vẫn có thể thanh toán nếu khách yêu cầu.', { n: b.pendingCount })}</div>}
      <Card title={t('Chi tiết')}>
        <div className="space-y-1 text-sm">
          {b.lines.map((l, i) => (
            <div key={i} className="flex justify-between gap-2 border-b border-slate-100 py-1 last:border-0">
              <span className="min-w-0">
                {l.name} <span className="text-slate-400">× {l.qty}</span>
                {l.options.length > 0 && <span className="block text-xs text-slate-500">{l.options.map((o) => o.name).join(', ')}</span>}
              </span>
              <span className="shrink-0 tabular-nums">{fmtVnd(l.amount)}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card title={t('Thanh toán')}>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span>{t('Tiền món')}</span>
            <span className="tabular-nums">{fmtVnd(subtotal)}</span>
          </div>
          <Field label={t('Giảm giá (đồng)')}>
            <Input type="number" min={0} value={discount} disabled={!can('order.price')} onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))} />
          </Field>
          <Field label={t('Ghi chú hóa đơn')}>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('không bắt buộc')} />
          </Field>
          <div className="flex items-center justify-between text-lg font-bold">
            <span>{t('Tổng thanh toán')}</span>
            <span className="tabular-nums text-brand-700">{fmtVnd(total)}</span>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">{t('Hình thức thu')}</span>
              <div className="flex gap-2">
                <Button size="xs" variant="outline" onClick={fillRest}>{t('Điền đủ')}</Button>
                <Button size="xs" variant="outline" onClick={() => setPays((p) => [...p, { method: 'transfer', amount: 0 }])}><Plus size={14} /></Button>
              </div>
            </div>
            {pays.map((p, idx) => (
              <div key={idx} className="flex gap-2">
                <Select className="w-40" value={p.method} onChange={(e) => setPays((ps) => ps.map((x, i) => (i === idx ? { ...x, method: e.target.value as Pay['method'] } : x)))}>
                  {METHODS.map((m) => <option key={m} value={m}>{t(METHOD_LABEL[m])}</option>)}
                </Select>
                <Input type="number" min={0} value={p.amount} onChange={(e) => setPays((ps) => ps.map((x, i) => (i === idx ? { ...x, amount: Math.max(0, Number(e.target.value)) } : x)))} />
                {pays.length > 1 && <Button size="sm" variant="ghost" onClick={() => setPays((ps) => ps.filter((_, i) => i !== idx))}><Trash2 size={16} /></Button>}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between text-sm">
            <span>{t('Khách trả')}</span>
            <span className="tabular-nums">{fmtVnd(paid)}</span>
          </div>
          {change > 0 && (
            <div className="flex items-center justify-between text-sm font-semibold text-emerald-600">
              <span>{t('Tiền thừa')}</span>
              <span className="tabular-nums">{fmtVnd(change)}</span>
            </div>
          )}
          {paid < total && <Badge color="amber">{t('Còn thiếu {v}', { v: fmtVnd(total - paid) })}</Badge>}
          <Button className="w-full" onClick={() => pay.mutate()} loading={pay.isPending} disabled={subtotal <= 0 || paid < total}>
            {t('Xác nhận thu {v}', { v: fmtVnd(total) })}
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? 'font-bold' : ''}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
