// SPDX-License-Identifier: GPL-3.0-or-later
import { getLang } from './i18n.ts';

export const loc = () => (getLang() === 'en' ? 'en-US' : 'vi-VN');

/** Làm tròn rồi bỏ dấu âm của số 0 (Intl in -0 và -0,4 thành "-0"). */
const clean = (n: number, digits: number) => {
  const f = 10 ** digits;
  const r = Math.round((Number(n) || 0) * f) / f;
  return r === 0 ? 0 : r;
};
export const fmtNum = (n: number) => new Intl.NumberFormat(loc()).format(clean(n, 3));
/** Tiền đồng: 70.000 ₫ (lưu số nguyên đồng). */
export const fmtVnd = (n: number) => new Intl.NumberFormat(loc(), { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(clean(n, 0));
/** Khoản trừ (giảm giá, hoàn tiền): "−5.000 ₫"; bằng 0 thì "0 ₫", không có dấu trừ. */
export const fmtMinus = (n: number) => (clean(n, 0) > 0 ? `−${fmtVnd(n)}` : fmtVnd(0));
export const fmtUsd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: n < 1 ? 4 : 2 }).format(n);
export const fmtDateTime = (ms: number | null | undefined) =>
  ms ? new Intl.DateTimeFormat(loc(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(ms) : '';
export const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

/** "5 phút trước" */
export function fmtAgo(ms: number): string {
  const s = Math.round((Date.now() - ms) / 1000);
  const rtf = new Intl.RelativeTimeFormat(loc(), { numeric: 'auto' });
  if (s < 60) return rtf.format(-s, 'second');
  if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
  if (s < 30 * 86400) return rtf.format(-Math.round(s / 86400), 'day');
  return fmtDateTime(ms);
}

/** Ngày hôm nay theo giờ máy, dạng yyyy-mm-dd. */
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function monthStartMs(): number {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}
