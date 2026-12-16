// SPDX-License-Identifier: GPL-3.0-or-later
// Gọi món theo bàn: chọn món (trái), xem & gửi đợt mới, theo dõi trạng thái từng món (phải).
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, Copy, CreditCard, Minus, Plus, Send } from 'lucide-react';
import type { CategoryDto, MenuItemDto, OrderDto, OrderItemStatus, SelectedOptionDto, TableMapDto } from '@cafe/shared';
import { api, errMsg } from '../lib/api.ts';
import { newKey } from '../lib/live.ts';
import { t } from '../lib/i18n.ts';
import { fmtVnd } from '../lib/format.ts';
import { toast, useApp } from '../lib/store.ts';
import { Badge, Button, Empty, Field, Input, Loading, Modal, PageHeader, Select } from '../components/ui.tsx';

const ST: Record<OrderItemStatus, { label: string; color: string }> = {
  queued: { label: 'Chờ bếp', color: 'slate' },
  cooking: { label: 'Đang làm', color: 'amber' },
  ready: { label: 'Chờ ra', color: 'blue' },
  served: { label: 'Đã ra', color: 'emerald' },
  void: { label: 'Đã hủy', color: 'red' },
};

type Draft = { key: string; item: MenuItemDto; qty: number; note: string; options: SelectedOptionDto[] };

export default function Order() {
  const { sessionId } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const order = useQuery({ queryKey: ['order', sessionId], queryFn: () => api.get<OrderDto>(`/sessions/${sessionId}`), enabled: !!sessionId });
  const cats = useQuery({ queryKey: ['menu-categories'], queryFn: () => api.get<CategoryDto[]>('/menu/categories') });
  const items = useQuery({ queryKey: ['menu-items'], queryFn: () => api.get<MenuItemDto[]>('/menu/items') });

  const [cat, setCat] = useState<string>('');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Draft[]>([]);
  const [optFor, setOptFor] = useState<MenuItemDto | null>(null);
  const [moveKind, setMoveKind] = useState<'move' | 'merge' | null>(null);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['order', sessionId] });
    void qc.invalidateQueries({ queryKey: ['map'] });
  };

  const send = useMutation({
    mutationFn: () =>
      api.post<OrderDto>('/orders/items', {
        sessionId,
        clientKey: newKey(),
        items: draft.map((d) => ({ itemId: d.item.id, qty: d.qty, note: d.note, options: d.options.map((o) => ({ name: o.name, priceDelta: o.priceDelta })) })),
      }),
    onSuccess: () => {
      setDraft([]);
      refresh();
      toast(t('Đã gửi bếp'));
    },
    onError: (e) => toast(errMsg(e), 'error'),
  });
  const voidItem = useMutation({
    mutationFn: ({ id, qty, reason }: { id: string; qty: number; reason: string }) => api.post(`/orders/items/${id}/void`, { qty, reason }),
    onSuccess: () => { refresh(); toast(t('Đã hủy món')); },
    onError: (e) => toast(errMsg(e), 'error'),
  });
  const serve = useMutation({
    mutationFn: ({ id, qty }: { id: string; qty: number }) => api.post('/serving/serve', { orderItemId: id, qty }),
    onSuccess: () => { refresh(); toast(t('Đã mang ra bàn')); },
    onError: (e) => toast(errMsg(e), 'error'),
  });
  const moveMerge = useMutation({
    mutationFn: ({ kind, tableId }: { kind: 'move' | 'merge'; tableId: string }) => api.post(`/sessions/${sessionId}/${kind}`, { tableId }),
    onSuccess: () => { setMoveKind(null); refresh(); toast(t('Đã cập nhật bàn')); },
    onError: (e) => toast(errMsg(e), 'error'),
  });

  const visibleItems = useMemo(() => {
    const list = (items.data ?? []).filter((i) => i.active && i.available);
    const norm = (s: string) => s.toLowerCase();
    return list.filter((i) => (!cat || i.categoryId === cat) && (!search || norm(i.name).includes(norm(search))));
  }, [items.data, cat, search]);

  const addItem = (it: MenuItemDto) => {
    if (it.options.length) return setOptFor(it);
    setDraft((d) => {
      const ex = d.find((x) => x.item.id === it.id && x.options.length === 0 && !x.note);
      if (ex) return d.map((x) => (x === ex ? { ...x, qty: x.qty + 1 } : x));
      return [...d, { key: newKey(), item: it, qty: 1, note: '', options: [] }];
    });
  };

  if (!order.data || !cats.data || !items.data) return <Loading />;
  const o = order.data;
  const draftTotal = draft.reduce((n, d) => n + (d.item.price + d.options.reduce((s, op) => s + op.priceDelta, 0)) * d.qty, 0);
  const closed = o.status === 'closed';

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${o.tables.map((x) => x.name).join(' + ') || t('Đơn')} · ${o.code}`}
        subtitle={`${o.guests ? t('{n} khách', { n: o.guests }) + ' · ' : ''}${t('Tạm tính')}: ${fmtVnd(o.subtotal)}`}
        back={<Button variant="ghost" size="sm" onClick={() => nav('/map')}>← {t('Sơ đồ bàn')}</Button>}
        actions={
          <>
            {can('table.manage') && !closed && <Button size="sm" variant="outline" onClick={() => setMoveKind('move')}><ArrowLeftRight size={16} /> {t('Chuyển bàn')}</Button>}
            {can('table.manage') && !closed && <Button size="sm" variant="outline" onClick={() => setMoveKind('merge')}><Copy size={16} /> {t('Ghép bàn')}</Button>}
            {can('payment.process') && !closed && <Button size="sm" onClick={() => nav(`/pay/${sessionId}`)} disabled={o.subtotal <= 0}><CreditCard size={16} /> {t('Thanh toán')}</Button>}
          </>
        }
      />
      {closed && <div className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">{t('Phiên đã thanh toán và đóng.')}</div>}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Chọn món */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setCat('')} className={`rounded-full px-3 py-1 text-sm ${!cat ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{t('Tất cả')}</button>
            {cats.data.filter((c) => c.active).map((c) => (
              <button key={c.id} onClick={() => setCat(c.id)} className={`rounded-full px-3 py-1 text-sm ${cat === c.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{c.name}</button>
            ))}
          </div>
          <Input placeholder={t('Tìm món…')} value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {visibleItems.map((it) => (
              <button key={it.id} disabled={closed} onClick={() => addItem(it)} className="rounded-lg border border-slate-200 bg-white p-2 text-left hover:border-brand-400 disabled:opacity-50">
                <div className="line-clamp-2 text-sm font-medium">{it.name}</div>
                <div className="mt-1 text-sm font-semibold text-brand-700">{fmtVnd(it.price)}</div>
                {it.options.length > 0 && <div className="text-[11px] text-slate-400">{t('có tùy chọn')}</div>}
              </button>
            ))}
            {visibleItems.length === 0 && <div className="col-span-full"><Empty title={t('Không có món')} /></div>}
          </div>
        </div>

        {/* Đơn hiện tại + giỏ gửi bếp */}
        <div className="space-y-4">
          {draft.length > 0 && (
            <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-3">
              <div className="mb-2 font-semibold text-slate-700">{t('Đợt mới (chưa gửi)')}</div>
              <div className="space-y-2">
                {draft.map((d) => (
                  <div key={d.key} className="flex items-center gap-2 text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{d.item.name}</div>
                      {d.options.length > 0 && <div className="truncate text-xs text-slate-500">{d.options.map((o) => o.name).join(', ')}</div>}
                      {d.note && <div className="truncate text-xs text-amber-600">{d.note}</div>}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="xs" variant="outline" onClick={() => setDraft((x) => x.map((y) => (y.key === d.key ? { ...y, qty: Math.max(1, y.qty - 1) } : y)))}><Minus size={14} /></Button>
                      <span className="w-6 text-center tabular-nums">{d.qty}</span>
                      <Button size="xs" variant="outline" onClick={() => setDraft((x) => x.map((y) => (y.key === d.key ? { ...y, qty: y.qty + 1 } : y)))}><Plus size={14} /></Button>
                      <Button size="xs" variant="ghost" onClick={() => setDraft((x) => x.filter((y) => y.key !== d.key))}>×</Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="font-semibold">{fmtVnd(draftTotal)}</span>
                <Button onClick={() => send.mutate()} loading={send.isPending}><Send size={16} /> {t('Gửi bếp')}</Button>
              </div>
            </div>
          )}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-2 font-semibold text-slate-700">{t('Món đã gọi')}</div>
            {o.items.length === 0 ? (
              <Empty title={t('Chưa gọi món nào')} />
            ) : (
              <div className="space-y-1.5">
                {o.items.map((it) => (
                  <div key={it.id} className="flex items-start gap-2 border-b border-slate-100 py-1.5 text-sm last:border-0">
                    <span className="mt-0.5 w-6 text-center text-xs text-slate-400">#{it.roundNo}</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">
                        {it.name} × {it.qty}
                        {it.voidQty > 0 && <span className="text-red-500"> (−{it.voidQty})</span>}
                      </div>
                      {it.options.length > 0 && <div className="text-xs text-slate-500">{it.options.map((o) => o.name).join(', ')}</div>}
                      {it.note && <div className="text-xs text-amber-600">{it.note}</div>}
                      <div className="mt-0.5 text-xs text-slate-400">{t('Xong')} {it.doneQty} · {t('Đã ra')} {it.servedQty}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge color={ST[it.status].color}>{t(ST[it.status].label)}</Badge>
                      {!closed && (
                        <div className="flex gap-1">
                          {can('serve.confirm') && it.doneQty > it.servedQty && <Button size="xs" variant="outline" onClick={() => serve.mutate({ id: it.id, qty: it.doneQty - it.servedQty })}>{t('Ra đồ')}</Button>}
                          {(can('order.edit') || can('order.void')) && it.qty - it.voidQty - it.servedQty > 0 && (
                            <Button size="xs" variant="ghost" onClick={() => {
                              const max = it.qty - it.voidQty - it.servedQty;
                              const reason = prompt(t('Lý do hủy {n} suất "{name}"?', { n: max, name: it.name }) ?? undefined);
                              if (reason !== null) voidItem.mutate({ id: it.id, qty: max, reason });
                            }}>{t('Hủy')}</Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {optFor && <OptionPicker item={optFor} onClose={() => setOptFor(null)} onAdd={(d) => { setDraft((x) => [...x, d]); setOptFor(null); }} />}
      {moveKind && <TablePicker kind={moveKind} onClose={() => setMoveKind(null)} onPick={(tableId) => moveMerge.mutate({ kind: moveKind, tableId })} busy={moveMerge.isPending} />}
    </div>
  );
}

function OptionPicker({ item, onClose, onAdd }: { item: MenuItemDto; onClose: () => void; onAdd: (d: Draft) => void }) {
  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const chosen = item.options.filter((o) => sel[o.id]);
  return (
    <Modal open onClose={onClose} title={item.name}
      footer={<><Button variant="ghost" onClick={onClose}>{t('Hủy')}</Button><Button onClick={() => onAdd({ key: newKey(), item, qty, note, options: chosen.map((o) => ({ name: o.name, priceDelta: o.priceDelta })) })}>{t('Thêm vào đợt')}</Button></>}>
      <div className="space-y-3">
        <div className="space-y-1">
          {item.options.map((o) => (
            <label key={o.id} className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 p-2 text-sm">
              <input type="checkbox" checked={!!sel[o.id]} onChange={(e) => setSel((s) => ({ ...s, [o.id]: e.target.checked }))} />
              <span className="flex-1">{o.groupName && <span className="text-slate-400">{o.groupName}: </span>}{o.name}</span>
              {o.priceDelta !== 0 && <span className="text-slate-500">{o.priceDelta > 0 ? '+' : ''}{fmtVnd(o.priceDelta)}</span>}
            </label>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Field label={t('Số lượng')} className="w-28"><Input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))} /></Field>
          <Field label={t('Ghi chú')} className="flex-1"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('ít cay, không hành…')} /></Field>
        </div>
      </div>
    </Modal>
  );
}

function TablePicker({ kind, onClose, onPick, busy }: { kind: 'move' | 'merge'; onClose: () => void; onPick: (id: string) => void; busy: boolean }) {
  const q = useQuery({ queryKey: ['map'], queryFn: () => api.get<TableMapDto>('/map') });
  const free = (q.data?.areas ?? []).flatMap((a) => a.tables.filter((t2) => t2.status === 'free').map((t2) => ({ ...t2, area: a.name })));
  const [pick, setPick] = useState('');
  return (
    <Modal open onClose={onClose} title={kind === 'move' ? t('Chuyển sang bàn trống') : t('Ghép thêm bàn trống')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('Hủy')}</Button><Button onClick={() => pick && onPick(pick)} loading={busy} disabled={!pick}>{t('Xác nhận')}</Button></>}>
      {free.length === 0 ? <Empty title={t('Không còn bàn trống')} /> : (
        <Select value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">{t('— Chọn bàn —')}</option>
          {free.map((tb) => <option key={tb.id} value={tb.id}>{tb.area} · {tb.name}</option>)}
        </Select>
      )}
    </Modal>
  );
}
