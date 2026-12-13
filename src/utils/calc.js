import { num } from './format.js';
import { state } from '../state/store.js';

export function calc(s) {
  if (num(s.bill) > 0) return num(s.bill);
  if (s.mode === 'fixed') return num(s.fixed);
  return s.meters.reduce(
    (total, m) =>
      m.cur === '' ? total : total + Math.max(0, num(m.cur) - num(m.prev)) * num(m.tariff),
    0
  );
}

export function use(s) {
  const values = s.meters.map((m) =>
    m.cur === '' ? '—' : +Math.max(0, num(m.cur) - num(m.prev)).toFixed(3)
  );
  return `${values.join(' / ')} ${s.unit}`;
}

export function totals() {
  let unpaid = 0;
  let all = 0;
  state.data.services.forEach((s) => {
    const c = calc(s);
    all += c;
    if (!s.paid) unpaid += c;
  });
  return { u: unpaid, a: all };
}

export function needReadings() {
  return state.data.services.some(
    (s) => s.mode === 'meter' && s.meters.some((m) => m.cur === '')
  );
}