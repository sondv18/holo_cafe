// SPDX-License-Identifier: GPL-3.0-or-later
// Cài đặt: thông tin quán, hình thức phục vụ, in hóa đơn & tem cốc, dữ liệu mẫu, sao lưu,
// giao diện & ngôn ngữ, tài khoản & điều khoản.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SERVICE_MODES, SERVICE_MODE_LABELS, type ShopDto } from '@cafe/shared';
import { api, download, errMsg } from '../lib/api.ts';
import { t } from '../lib/i18n.ts';
import { toast, useApp } from '../lib/store.ts';
import { Appearance } from '../components/Appearance.tsx';
import { LegalSummary } from '../components/Terms.tsx';
import { Button, Card, Field, Input, Loading, PageHeader, Select, Switch, Tabs } from '../components/ui.tsx';
import { OnboardingSettingsCard } from '../onboarding/index.ts';

type Tab = 'shop' | 'appearance' | 'account';

export default function Settings() {
  const can = useApp((s) => s.can);
  const [sp, setSp] = useSearchParams();
  const items: { id: Tab; label: string }[] = [
    ...(can('settings.manage') ? [{ id: 'shop' as Tab, label: t('Quán') }] : []),
    { id: 'appearance', label: t('Giao diện & ngôn ngữ') },
    { id: 'account', label: t('Tài khoản & điều khoản') },
  ];
  const want = sp.get('tab') ?? '';
  const tab: Tab = items.find((i) => i.id === want)?.id ?? items[0]!.id;
  const setTab = (v: Tab) => setSp({ tab: v }, { replace: true });
  return (
    <div>
      <PageHeader title={t('Cài đặt')} />
      <Tabs value={tab} onChange={setTab} items={items} />
      {tab === 'shop' && <Shop />}
      {tab === 'appearance' && (
        <div className="space-y-4">
          <div data-tour="settings-appearance">
            <Appearance />
          </div>
          <OnboardingSettingsCard />
        </div>
      )}
      {tab === 'account' && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <Account />
          <Card title={t('Điều khoản sử dụng và miễn trừ trách nhiệm')}>
            <LegalSummary />
          </Card>
        </div>
      )}
    </div>
  );
}

function Shop() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['shop'], queryFn: () => api.get<ShopDto>('/shop') });
  const [f, setF] = useState<ShopDto | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (q.data) setF(q.data);
  }, [q.data]);
  if (!f) return <Loading />;
  const dirty = JSON.stringify(f) !== JSON.stringify(q.data);
  const save = async () => {
    setBusy(true);
    try {
      await api.put('/shop', f);
      await qc.invalidateQueries({ queryKey: ['shop'] });
      toast(t('Đã lưu'));
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">{t('Hiện trên giao diện và hóa đơn in.')}</p>
        <Button onClick={save} loading={busy} disabled={!dirty} data-tour="settings-save">
          {dirty ? t('Lưu thay đổi') : t('Đã lưu')}
        </Button>
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <div data-tour="settings-shop">
        <Card title={t('Thông tin quán')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Tên quán')} className="sm:col-span-2">
              <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            </Field>
            <Field label={t('Địa chỉ')}>
              <Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
            </Field>
            <Field label={t('Số điện thoại')}>
              <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            </Field>
            <Field label={t('Múi giờ')} hint={t('Dùng để tính ngày của đơn. Để trống: theo giờ của máy chạy phần mềm.')} className="sm:col-span-2">
              <Input value={f.timezone} placeholder="Asia/Ho_Chi_Minh" onChange={(e) => setF({ ...f, timezone: e.target.value })} />
            </Field>
          </div>
        </Card>
        </div>
        <div data-tour="settings-bank">
        <Card title={t('Tài khoản nhận chuyển khoản')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Mã BIN ngân hàng')} hint={t('6 chữ số theo chuẩn VietQR.')}>
              <Input value={f.bankBin} onChange={(e) => setF({ ...f, bankBin: e.target.value.replace(/\D/g, '').slice(0, 6) })} />
            </Field>
            <Field label={t('Số tài khoản')}>
              <Input value={f.bankAccountNo} onChange={(e) => setF({ ...f, bankAccountNo: e.target.value.trim() })} />
            </Field>
            <Field label={t('Tên chủ tài khoản')} className="sm:col-span-2">
              <Input value={f.bankAccountName} onChange={(e) => setF({ ...f, bankAccountName: e.target.value.toUpperCase() })} />
            </Field>
          </div>
        </Card>
        </div>
        <Card title={t('In hóa đơn')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Khổ giấy máy in nhiệt')}>
              <Select value={f.paperWidth} onChange={(e) => setF({ ...f, paperWidth: e.target.value as '80' | '58' })}>
                <option value="80">80 mm (K80)</option>
                <option value="58">58 mm (K58)</option>
              </Select>
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input type="checkbox" checked={f.autoPrint} onChange={(e) => setF({ ...f, autoPrint: e.target.checked })} /> {t('Tự in hóa đơn sau khi thanh toán')}
            </label>
            <Field label={t('Lời chào cuối hóa đơn')} className="sm:col-span-2">
              <Input value={f.receiptFooter} onChange={(e) => setF({ ...f, receiptFooter: e.target.value })} />
            </Field>
          </div>
        </Card>
        <div data-tour="settings-modes">
        <Card title={t('Hình thức phục vụ')}>
          <div className="flex flex-wrap gap-4">
            {SERVICE_MODES.map((m) => (
              <label key={m} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={f.serviceModes.includes(m)}
                  onChange={(e) => setF({ ...f, serviceModes: e.target.checked ? [...f.serviceModes, m] : f.serviceModes.filter((x) => x !== m) })}
                />
                {t(SERVICE_MODE_LABELS[m])}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">{t('Tại quầy, tự nhận, mang về mặc định thu tiền trước rồi mới gửi pha chế; tại bàn mặc định trả sau.')}</p>
        </Card>
        </div>
        <div data-tour="settings-labels">
        <Card title={t('Tem cốc')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Khổ tem (mm)')}>
              <Select value={f.labelSize} onChange={(e) => setF({ ...f, labelSize: e.target.value as ShopDto['labelSize'] })}>
                <option value="40x30">40 × 30</option>
                <option value="50x30">50 × 30</option>
                <option value="58x40">58 × 40</option>
              </Select>
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input type="checkbox" checked={f.labelAutoPrint} onChange={(e) => setF({ ...f, labelAutoPrint: e.target.checked })} /> {t('Tự in tem khi thu tiền xong')}
            </label>
          </div>
        </Card>
        </div>
        <DataTools />
        <OrdersExcel />
      </div>
    </div>
  );
}

function Account() {
  const me = useApp((s) => s.me)!;
  const [f, setF] = useState({ current: '', next: '', next2: '' });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (f.next !== f.next2) return toast(t('Hai mật khẩu không khớp'), 'error');
    setBusy(true);
    try {
      await api.post('/auth/password', { current: f.current, next: f.next });
      setF({ current: '', next: '', next2: '' });
      toast(t('Đã đổi mật khẩu'));
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title={t('Đổi mật khẩu · {name}', { name: `${me.fullName} (@${me.username})` })}>
      <div className="space-y-3">
        <Field label={t('Mật khẩu hiện tại')}>
          <Input type="password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} autoComplete="current-password" />
        </Field>
        <Field label={t('Mật khẩu mới')}>
          <Input type="password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} autoComplete="new-password" />
        </Field>
        <Field label={t('Nhập lại mật khẩu mới')}>
          <Input type="password" value={f.next2} onChange={(e) => setF({ ...f, next2: e.target.value })} autoComplete="new-password" />
        </Field>
        <Button onClick={save} loading={busy} disabled={!f.current || f.next.length < 8}>
          {t('Đổi mật khẩu')}
        </Button>
      </div>
    </Card>
  );
}

interface OrdersExcelList {
  enabled: boolean;
  keep: number;
  items: { name: string; size: number; createdAt: number }[];
}

/** Excel đơn hàng hằng ngày: bật / tắt và tải các file đã lưu (5 ngày gần nhất). */
function OrdersExcel() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['orders-excel'], queryFn: () => api.get<OrdersExcelList>('/orders-excel') });
  const [busy, setBusy] = useState(false);
  const toggle = async (enabled: boolean) => {
    setBusy(true);
    try {
      await api.put('/orders-excel', { enabled });
      await qc.invalidateQueries({ queryKey: ['orders-excel'] });
      toast(enabled ? t('Đã bật xuất Excel đơn hàng hằng ngày') : t('Đã tắt xuất Excel đơn hàng hằng ngày'));
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  const get = (name: string) => download(`/orders-excel/${encodeURIComponent(name)}/download`, name).catch((e) => toast(errMsg(e), 'error'));
  const d = q.data;
  return (
    <Card title={t('Excel đơn hàng hằng ngày')}>
      <div className="space-y-3 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-medium">{t('Xuất Excel danh sách đơn hàng mỗi ngày')}</div>
            <div className="text-slate-500">
              {t('Sau mỗi ngày bán, tự lưu file Excel hóa đơn và món của ngày đó cạnh bản sao lưu. Giữ 5 bản gần nhất. Mở được bằng Excel hoặc Google Sheets mà không cần phần mềm.')}
            </div>
          </div>
          {d && <Switch checked={d.enabled} disabled={busy} onChange={(v) => void toggle(v)} label={t('Xuất Excel danh sách đơn hàng mỗi ngày')} />}
        </div>
        {!d ? (
          <Loading />
        ) : d.items.length === 0 ? (
          <div className="text-slate-500">{d.enabled ? t('Chưa có file nào. File đầu tiên được tạo sau khi hết ngày bán.') : t('Đang tắt')}</div>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
            {d.items.map((f) => (
              <li key={f.name} className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="font-mono text-xs">{f.name}</span>
                <span className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">{Math.max(1, Math.round(f.size / 1024))} KB</span>
                  <Button variant="outline" onClick={() => void get(f.name)}>
                    {t('Tải về')}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

/** Nạp thực đơn mẫu (chỉ khi thực đơn trống) và sao lưu ngay. */
function DataTools() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState('');
  const run = async (k: string, f: () => Promise<unknown>, ok: string) => {
    setBusy(k);
    try {
      await f();
      await qc.invalidateQueries();
      toast(ok);
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy('');
    }
  };
  return (
    <Card title={t('Dữ liệu')}>
      <div className="space-y-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" loading={busy === 'seed'} onClick={() => void run('seed', () => api.post('/demo/seed'), t('Đã nạp thực đơn mẫu'))}>
            {t('Nạp thực đơn & bàn mẫu')}
          </Button>
          <span className="text-slate-500">{t('Chỉ dùng khi thực đơn còn trống: 2 khu vực, 10 bàn, 14 đồ uống có size, đường, đá, topping.')}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" loading={busy === 'backup'} onClick={() => void run('backup', () => api.post('/backups'), t('Đã sao lưu'))}>
            {t('Sao lưu ngay')}
          </Button>
          <span className="text-slate-500">{t('Bản sao lưu lưu trong thư mục dữ liệu của phần mềm.')}</span>
        </div>
      </div>
    </Card>
  );
}
