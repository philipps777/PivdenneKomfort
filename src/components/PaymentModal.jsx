import { useEffect, useState } from 'react';
import { buildNbuPayment, renderQrDataUrl } from '../utils/nbuQr';
import { formatMoney } from '../utils/billing';

export function PaymentModal({ utility, amount, period, onClose, onCopy, onMarkPaid }) {
  const [qrState, setQrState] = useState({ key: '', url: '' });

  const currentKey = utility ? `${utility.id}|${amount}|${period}` : '';
  const iban = utility ? (utility.iban || '').replace(/\s+/g, '').toUpperCase() : '';
  const validIban = /^UA\d{27}$/.test(iban);
  const canGenerateQr = Boolean(utility && validIban && amount > 0);

  useEffect(() => {
    if (!canGenerateQr) return;
    let cancelled = false;
    const { url } = buildNbuPayment(utility, amount, period);

    renderQrDataUrl(url)
      .then((dataUrl) => {
        if (!cancelled) setQrState({ key: currentKey, url: dataUrl });
      })
      .catch(() => {
        if (!cancelled) setQrState({ key: currentKey, url: '' });
      });

    return () => {
      cancelled = true;
    };
  }, [canGenerateQr, currentKey, utility, amount, period]);

  if (!utility) return null;

  const qrUrl = canGenerateQr && qrState.key === currentKey ? qrState.url : '';
  const { url, edrpou, purpose } = buildNbuPayment(utility, amount, period);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-30 flex items-end justify-center bg-black/70 p-3 sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-5 text-slate-100 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">
            {utility.icon} {utility.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:text-white"
          >
            ✕
          </button>
        </div>

        {!validIban && (
          <p className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300">
            Укажите IBAN (UA + 27 цифр) в реквизитах услуги, чтобы сформировать QR и ссылку для банка.
          </p>
        )}

        {qrUrl && (
          <div className="my-3 flex flex-col items-center">
            <img src={qrUrl} alt="NBU QR" className="h-48 w-48 rounded-xl bg-white p-2" />
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
              >
                Открыть в банке
              </a>
              <button
                type="button"
                onClick={() => onCopy(url)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold"
              >
                Копировать ссылку
              </button>
            </div>
          </div>
        )}

        <div className="mt-3 space-y-1.5 text-xs">
          <div className="flex justify-between gap-2 border-b border-slate-800 py-1.5">
            <span className="text-slate-400">Получатель</span>
            <span className="text-right font-medium">{utility.provider}</span>
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-800 py-1.5">
            <span className="text-slate-400">IBAN</span>
            <span className="text-right font-mono">{iban || '—'}</span>
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-800 py-1.5">
            <span className="text-slate-400">ЕДРПОУ</span>
            <span className="text-right font-mono">{edrpou || '—'}</span>
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-800 py-1.5">
            <span className="text-slate-400">Сумма</span>
            <span className="text-right font-bold text-sky-400">{formatMoney(amount)} ₴</span>
          </div>
          <div className="flex justify-between gap-2 py-1.5">
            <span className="text-slate-400">Назначение</span>
            <span className="text-right text-slate-300">{purpose}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {iban && (
            <button
              type="button"
              onClick={() => onCopy(iban)}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold"
            >
              Копировать IBAN
            </button>
          )}
          <button
            type="button"
            onClick={() => onCopy(Number(amount || 0).toFixed(2))}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold"
          >
            Копировать сумму
          </button>
          <button
            type="button"
            onClick={() => {
              onMarkPaid(utility.id);
              onClose();
            }}
            className="ml-auto rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-300 border border-emerald-500/30"
          >
            {utility.paid ? 'Снять отметку' : '✓ Оплачено'}
          </button>
        </div>
      </div>
    </div>
  );
}
