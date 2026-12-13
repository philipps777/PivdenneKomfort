import { useState } from 'react';
import { formatMoney, getUtilityMetrics, parseNum } from '../utils/billing';

export function UtilityCard({ utility, lang = 'ru', onUpdate, onOpenPay, onCopyAndOpenBot }) {
  const [expanded, setExpanded] = useState(false);
  const metrics = getUtilityMetrics(utility);
  const title = lang === 'uk' ? utility.nameUk || utility.nameRu : utility.nameRu || utility.nameUk;
  const provider =
    lang === 'uk' ? utility.providerUk || utility.providerRu : utility.providerRu || utility.providerUk;
  const isMetered = utility.mode !== 'fixed';

  return (
    <div
      className={`rounded-2xl border p-4 transition ${
        utility.paid
          ? 'border-emerald-500/30 bg-emerald-950/15'
          : 'border-slate-800 bg-slate-900 hover:border-slate-700'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="text-xl leading-none mt-0.5">{utility.icon}</span>
          <div>
            <h2 className="text-base font-bold text-white">{title}</h2>
            <p className="text-xs text-slate-400">
              {provider}
              {utility.accountNumber ? ` · о/р ${utility.accountNumber}` : ''}
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-base font-extrabold tabular-nums text-white">
            {formatMoney(metrics.finalAmount)} ₴
          </div>
          <button
            type="button"
            onClick={() => onUpdate(utility.id, { paid: !utility.paid })}
            className={`mt-1 rounded-full px-2.5 py-0.5 text-xs font-semibold cursor-pointer ${
              utility.paid
                ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                : 'border border-amber-500/30 bg-amber-500/15 text-amber-300'
            }`}
          >
            {utility.paid ? '✓ Оплачено' : 'К оплате'}
          </button>
        </div>
      </div>

      {isMetered && (
        <div className="mt-3 space-y-2.5 rounded-xl border border-slate-800/90 bg-slate-950/60 p-3">
          {utility.id === 'electricity' && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Зоны счётчика:</span>
              <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                <button
                  type="button"
                  onClick={() => onUpdate(utility.id, { meterType: 'single' })}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    utility.meterType !== 'daynight'
                      ? 'bg-sky-500 text-slate-950 font-bold'
                      : 'text-slate-400'
                  }`}
                >
                  1 зона
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate(utility.id, { meterType: 'daynight' })}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    utility.meterType === 'daynight'
                      ? 'bg-sky-500 text-slate-950 font-bold'
                      : 'text-slate-400'
                  }`}
                >
                  День / Ночь
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <label className="text-[11px] text-slate-400">
              {utility.meterType === 'daynight' ? 'День пред.' : 'Предыдущие'}
              <input
                type="text"
                inputMode="decimal"
                value={utility.prevReading ?? ''}
                onChange={(e) => onUpdate(utility.id, { prevReading: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-sm text-white outline-none focus:border-sky-500"
              />
            </label>
            <label className="text-[11px] text-slate-400">
              {utility.meterType === 'daynight' ? 'День тек.' : 'Текущие'}
              <input
                type="text"
                inputMode="decimal"
                value={utility.currReading ?? ''}
                onChange={(e) => onUpdate(utility.id, { currReading: e.target.value })}
                className="mt-1 w-full rounded-lg border border-sky-500/40 bg-slate-900 px-2 py-1.5 text-sm font-semibold text-white outline-none focus:border-sky-400"
              />
            </label>
            <label className="text-[11px] text-slate-400">
              {utility.meterType === 'daynight' ? 'Тариф день (₴)' : 'Тариф (₴)'}
              <input
                type="text"
                inputMode="decimal"
                value={utility.tariffSingle ?? ''}
                placeholder="0.00"
                onChange={(e) => onUpdate(utility.id, { tariffSingle: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-sm text-white outline-none focus:border-sky-500"
              />
            </label>
          </div>

          {utility.id === 'electricity' && utility.meterType === 'daynight' && (
            <div className="grid grid-cols-3 gap-2 border-t border-slate-800/80 pt-2">
              <label className="text-[11px] text-slate-400">
                Ночь пред.
                <input
                  type="text"
                  inputMode="decimal"
                  value={utility.prevNight ?? ''}
                  onChange={(e) => onUpdate(utility.id, { prevNight: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-sm text-white outline-none focus:border-sky-500"
                />
              </label>
              <label className="text-[11px] text-slate-400">
                Ночь тек.
                <input
                  type="text"
                  inputMode="decimal"
                  value={utility.currNight ?? ''}
                  onChange={(e) => onUpdate(utility.id, { currNight: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-indigo-500/40 bg-slate-900 px-2 py-1.5 text-sm font-semibold text-white outline-none focus:border-indigo-400"
                />
              </label>
              <label className="text-[11px] text-slate-400">
                Тариф ночь (₴)
                <input
                  type="text"
                  inputMode="decimal"
                  value={utility.tariffNight ?? ''}
                  placeholder="0.00"
                  onChange={(e) => onUpdate(utility.id, { tariffNight: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-sm text-white outline-none focus:border-sky-500"
                />
              </label>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Расход: <strong className="text-sky-400">{metrics.consumption}</strong> {utility.unit}
            </span>
            {metrics.hasOverride && (
              <span className="text-amber-300">По квитанции: {parseNum(utility.billAmount).toFixed(2)} ₴</span>
            )}
          </div>
        </div>
      )}

      {!isMetered && (
        <div className="mt-3">
          <label className="block text-xs text-slate-400">
            Сумма по тарифу / начислению (₴)
            <input
              type="text"
              inputMode="decimal"
              value={utility.fixedAmount ?? ''}
              onChange={(e) => onUpdate(utility.id, { fixedAmount: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
            />
          </label>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onOpenPay(utility, metrics.finalAmount)}
          className="rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
        >
          QR / Банк
        </button>

        {isMetered && (
          <button
            type="button"
            onClick={() => onCopyAndOpenBot(utility)}
            className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 cursor-pointer"
          >
            Копировать и в бот
          </button>
        )}

        {utility.portalUrl && (
          <a
            href={utility.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            Кабинет
          </a>
        )}

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="ml-auto rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
        >
          {expanded ? 'Скрыть' : 'Реквизиты'}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2 border-t border-slate-800 pt-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-slate-400">
              Лицевой счёт
              <input
                type="text"
                value={utility.accountNumber ?? ''}
                onChange={(e) => onUpdate(utility.id, { accountNumber: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-white"
              />
            </label>
            <label className="text-slate-400">
              ЕДРПОУ
              <input
                type="text"
                value={utility.edrpou ?? ''}
                onChange={(e) => onUpdate(utility.id, { edrpou: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-white"
              />
            </label>
          </div>
          <label className="block text-slate-400">
            IBAN
            <input
              type="text"
              value={utility.iban ?? ''}
              placeholder="UA..."
              onChange={(e) => onUpdate(utility.id, { iban: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-slate-400">
              Ссылка на бот / чат
              <input
                type="text"
                value={utility.botUrl ?? ''}
                onChange={(e) => onUpdate(utility.id, { botUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-white"
              />
            </label>
            <label className="text-slate-400">
              Ссылка на кабинет
              <input
                type="text"
                value={utility.portalUrl ?? ''}
                onChange={(e) => onUpdate(utility.id, { portalUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-white"
              />
            </label>
          </div>
          <label className="block text-slate-400">
            Точная сумма по квитанции (перекрывает расчёт, ₴)
            <input
              type="text"
              inputMode="decimal"
              value={utility.billAmount ?? ''}
              onChange={(e) => onUpdate(utility.id, { billAmount: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-white"
            />
          </label>
        </div>
      )}
    </div>
  );
}
