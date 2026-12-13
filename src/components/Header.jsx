import { formatMoney } from '../utils/billing';

export function Header({
  period,
  onPeriodChange,
  unpaidAmount,
  totalAmount,
  showHistory,
  onToggleHistory,
  remindBanner,
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto max-w-2xl px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">Південне · ЖКХ</h1>
            <p className="text-xs text-slate-400">
              К оплате: <span className="font-semibold text-sky-400">{formatMoney(unpaidAmount)} ₴</span> · Всего: {formatMoney(totalAmount)} ₴
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="month"
              value={period}
              onChange={(e) => onPeriodChange(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 outline-none focus:border-sky-500"
            />
            <button
              type="button"
              onClick={onToggleHistory}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              {showHistory ? 'Услуги' : 'История'}
            </button>
          </div>
        </div>

        {remindBanner && (
          <div className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
            {remindBanner}
          </div>
        )}
      </div>
    </header>
  );
}