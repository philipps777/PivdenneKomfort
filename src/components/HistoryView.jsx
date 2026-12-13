import { useState } from 'react';
import { formatMoney } from '../utils/billing';

export function HistoryView({
  period,  history,
  remindDay,
  onRemindDayChange,
  onCloseMonth,
  onExportJson,
  onImportJson,
  onResetAll,
}) {
  const [importText, setImportText] = useState('');

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <h2 className="text-base font-bold text-white">Управление месяцем и напоминания</h2>
        <p className="mt-1 text-xs text-slate-400">
          «Закрыть месяц» сохранит суммы в историю, перенесёт текущие показания в «предыдущие» и сбросит статус оплаты.
        </p>

        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-xs text-slate-400">
            Напоминать о показаниях с числа
            <input
              type="number"
              min="1"
              max="31"
              value={remindDay}
              onChange={(e) => onRemindDayChange(Number(e.target.value) || 25)}
              className="mt-1 block w-28 rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-sm text-white"
            />
          </label>

          <button
            type="button"
            onClick={onCloseMonth}
            className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
          >
            Закрыть месяц ({period})
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <h2 className="text-base font-bold text-white">История ({history.length})</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">Сохранённых месяцев пока нет.</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {[...history].reverse().map((item, idx) => (
              <div key={idx} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>{item.period}</span>
                  <span className="text-sky-400">{formatMoney(item.total)} ₴</span>
                </div>
                <div className="mt-2 space-y-1 text-xs text-slate-300">
                  {(item.items || []).map((row, rIdx) => (
                    <div key={rIdx} className="flex justify-between">
                      <span>
                        {row.name} {row.paid ? '✓' : ''}
                      </span>
                      <span className="tabular-nums">{formatMoney(row.amount)} ₴</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <h2 className="text-base font-bold text-white">Резервная копия данных</h2>
        <p className="mt-1 text-xs text-slate-400">
          Экспортирует файл и копирует JSON в буфер обмена — удобно перенести данные на другой телефон.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onExportJson}
            className="rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700"
          >
            Экспорт JSON (файл + буфер)
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            Сбросить всё
          </button>
        </div>

        <label className="mt-3 block text-xs text-slate-400">
          Вставьте JSON для восстановления
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs text-slate-200"
          />
        </label>

        <button
          type="button"
          onClick={() => {
            if (onImportJson(importText)) setImportText('');
          }}
          className="mt-2 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700"
        >
          Восстановить из JSON
        </button>
      </div>
    </div>
  );
}