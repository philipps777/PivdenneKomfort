import { useState } from 'react';
import { DEFAULT_UTILITIES } from './data/utilities';
import {
  buildAllReadingsMessage,
  buildBotReadingMessage,
  calcTotalAmount,
  calcUnpaidAmount,
  calcUtilityAmount,
} from './utils/billing';
import { useLocalStorage } from './hooks/useLocalStorage';
import { Header } from './components/Header';
import { UtilityCard } from './components/UtilityCard';
import { PaymentModal } from './components/PaymentModal';
import { HistoryView } from './components/HistoryView';

function getCurrentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function App() {
  const [lang, setLang] = useLocalStorage('pivdenne_lang', 'ru');
  const [period, setPeriod] = useLocalStorage('pivdenne_period', getCurrentMonth());
  const [utilities, setUtilities] = useLocalStorage('pivdenne_utilities', DEFAULT_UTILITIES);
  const [history, setHistory] = useLocalStorage('pivdenne_history', []);
  const [remindDay, setRemindDay] = useLocalStorage('pivdenne_remind_day', 25);
  const [webhookUrl, setWebhookUrl] = useLocalStorage(
    'pivdenne_webhook_url',
    import.meta.env.VITE_READINGS_API_URL || (import.meta.env.DEV ? '/api/readings' : '')
  );
  const [showHistory, setShowHistory] = useState(false);
  const [payState, setPayState] = useState({ utility: null, amount: 0 });
  const [meterModal, setMeterModal] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    window.clearTimeout(window.__pivdenneToastTimer);
    window.__pivdenneToastTimer = window.setTimeout(() => setToastMsg(''), 2500);
  };

  const copyText = (text, label = 'Скопировано в буфер обмена') => {
    try {
      navigator.clipboard.writeText(text).then(
        () => showToast(label),
        () => showToast('Не удалось скопировать')
      );
    } catch {
      showToast('Не удалось скопировать');
    }
  };

  const handleUpdateUtility = (id, patch) => {
    setUtilities((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  };

  const openMeterForm = (utility) => {
    const today = new Date().toISOString().slice(0, 10);
    setMeterModal({
      utility,
      curVal: String(utility.currReading ?? ''),
      nightVal: String(utility.currNight ?? ''),
      dateStr: today,
      noticeText: '',
    });
  };

  const confirmMeterSubmit = async ({ openBot = false }) => {
    if (!meterModal) return;
    const { utility, curVal, nightVal, dateStr } = meterModal;
    const numCur = Number(String(curVal).replace(',', '.'));
    if (curVal === '' || Number.isNaN(numCur)) {
      showToast('Введите текущее показание');
      return;
    }

    const patch = { currReading: numCur };
    if (utility.id === 'electricity' && utility.meterType === 'daynight' && nightVal !== '') {
      patch.currNight = Number(String(nightVal).replace(',', '.'));
    }

    const updated = { ...utility, ...patch };
    handleUpdateUtility(utility.id, patch);

    const messageText = `${buildBotReadingMessage(updated, period, lang)} (${dateStr})`;
    let sentViaWebhook = false;

    if (webhookUrl && webhookUrl.trim()) {
      try {
        const res = await fetch(webhookUrl.trim(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(import.meta.env.VITE_READINGS_API_KEY
              ? { 'X-Readings-Api-Key': import.meta.env.VITE_READINGS_API_KEY }
              : {}),
          },
          body: JSON.stringify({
            period,
            date: dateStr,
            serviceId: updated.id,
            accountNumber: updated.accountNumber || '',
            meterSerial: updated.meterSerial || '',
            reading: numCur,
            nightReading: patch.currNight ?? null,
            botUrl: updated.botUrl || '',
            text: messageText,
            telegramInitData: window.Telegram?.WebApp?.initData || '',
          }),
        });
        sentViaWebhook = res.ok;
      } catch {
        sentViaWebhook = false;
      }
    }

    if (!sentViaWebhook) {
      copyText(messageText, 'Показания скопированы в буфер обмена');
    } else {
      showToast('Показания отправлены в ваш Telegram-бот');
    }

    if (openBot && updated.botUrl) {
      window.open(updated.botUrl, '_blank', 'noopener,noreferrer');
    }

    setMeterModal((prev) => ({
      ...prev,
      utility: updated,
      noticeText: sentViaWebhook
        ? `Показник ${numCur} надіслано через webhook (${dateStr}).`
        : `Показник ${numCur} збережено та скопійовано у буфер обміну (${dateStr}).`,
    }));
  };

  const handleCloseMonth = () => {
    if (!window.confirm(`Закрыть месяц ${period}?`)) return;
    const items = utilities.map((u) => ({
      name: lang === 'uk' ? u.nameUk || u.nameRu : u.nameRu || u.nameUk,
      amount: calcUtilityAmount(u),
      paid: Boolean(u.paid),
    }));
    const total = items.reduce((acc, item) => acc + item.amount, 0);

    setHistory((prev) => [...prev, { period, total, items }]);
    setUtilities((prev) =>
      prev.map((u) => ({
        ...u,
        paid: false,
        billAmount: '',
        prevReading: u.currReading !== '' ? u.currReading : u.prevReading,
        currReading: '',
        prevNight: u.currNight !== '' ? u.currNight : u.prevNight,
        currNight: '',
      }))
    );

    const [y, m] = period.split('-');
    const next = new Date(Number(y), Number(m), 1);
    setPeriod(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`);
    showToast('Месяц закрыт');
  };

  const handleExportJson = () => {
    const dataStr = JSON.stringify({ period, utilities, history }, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pivdenne-komfort-${period}.json`;
    a.click();
    URL.revokeObjectURL(url);
    try {
      navigator.clipboard.writeText(dataStr).then(() => showToast('JSON скопирован в буфер обмена'));
    } catch {
      // ignore clipboard errors
    }
  };

  const handleImportJson = (rawText) => {
    try {
      const parsed = JSON.parse(rawText);
      if (!Array.isArray(parsed.utilities)) throw new Error('Invalid format');
      if (parsed.period) setPeriod(parsed.period);
      setUtilities(parsed.utilities);
      if (Array.isArray(parsed.history)) setHistory(parsed.history);
      showToast('Данные восстановлены');
      return true;
    } catch {
      showToast('Некорректный JSON');
      return false;
    }
  };

  const handleResetAll = () => {
    if (!window.confirm('Сбросить все данные?')) return;
    setPeriod(getCurrentMonth());
    setUtilities(DEFAULT_UTILITIES);
    setHistory([]);
    showToast('Данные сброшены');
  };

  const totalAmount = calcTotalAmount(utilities);
  const unpaidAmount = calcUnpaidAmount(utilities);

  const missingReadings = utilities.some(
    (u) =>
      u.mode !== 'fixed' &&
      (u.currReading === '' || (u.id === 'electricity' && u.meterType === 'daynight' && u.currNight === ''))
  );
  const remindBanner =
    missingReadings && new Date().getDate() >= remindDay
      ? `⏰ Напоминание (с ${remindDay} числа): передайте показания счётчиков.`
      : '';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header
        period={period}
        onPeriodChange={setPeriod}
        unpaidAmount={unpaidAmount}
        totalAmount={totalAmount}
        showHistory={showHistory}
        onToggleHistory={() => setShowHistory((v) => !v)}
        remindBanner={remindBanner}
      />

      <main className="mx-auto max-w-2xl px-4 py-4">
        {showHistory ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <label className="block text-xs text-slate-400">
                Webhook URL для автоотправки показаний (Cloudflare Worker / Node.js)
                <input
                  type="text"
                  value={webhookUrl}
                  placeholder="https://your-worker.workers.dev/readings"
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </label>
            </div>

            <HistoryView
              period={period}
              history={history}
              remindDay={remindDay}
              onRemindDayChange={setRemindDay}
              onCloseMonth={handleCloseMonth}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onResetAll={handleResetAll}
            />
          </div>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  copyText(buildAllReadingsMessage(utilities, period, lang), 'Все показания скопированы')
                }
                className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-slate-800 cursor-pointer"
              >
                Копировать все показания
              </button>
              <a
                href="https://t.me/GASUA_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                GASUA бот
              </a>
              <a
                href="https://t.me/DTEKOdeskiElektromerezhiBot"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                ДТЕК бот
              </a>
              <a
                href="https://t.me/GKH_IN_UA_BOT"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                GKH бот
              </a>

              <div className="ml-auto inline-flex rounded-xl border border-slate-800 bg-slate-900 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setLang('ru')}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    lang === 'ru' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                  }`}
                >
                  RU
                </button>
                <button
                  type="button"
                  onClick={() => setLang('uk')}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    lang === 'uk' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                  }`}
                >
                  UK
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {utilities.map((u) => (
                <UtilityCard
                  key={u.id}
                  utility={u}
                  lang={lang}
                  onUpdate={handleUpdateUtility}
                  onOpenPay={(srv, amt) => setPayState({ utility: srv, amount: amt })}
                  onCopyAndOpenBot={openMeterForm}
                />
              ))}
            </div>
          </>
        )}
      </main>

      {meterModal && (
        <div
          onClick={() => setMeterModal(null)}
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 shadow-2xl"
          >
            <div className="flex items-center justify-between bg-blue-700 px-5 py-3.5 text-white">
              <h3 className="text-sm font-bold">Введення показників</h3>
              <button
                type="button"
                onClick={() => setMeterModal(null)}
                className="text-sm text-white/80 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 p-5 text-xs">
              {meterModal.noticeText && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-3 font-semibold text-emerald-300">
                  {meterModal.noticeText}
                </div>
              )}

              <div>
                <div className="mb-1 text-slate-400">№ ліч. / Особовий рахунок</div>
                <input
                  type="text"
                  readOnly
                  value={`${meterModal.utility.meterSerial || '—'} · О/Р ${meterModal.utility.accountNumber || '—'}`}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-slate-300"
                />
              </div>

              <div>
                <div className="mb-1 text-slate-400">Попередній показник</div>
                <input
                  type="text"
                  readOnly
                  value={meterModal.utility.prevReading || 0}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-slate-300"
                />
              </div>

              <div>
                <div className="mb-1 font-semibold text-slate-200">Ввести показник *</div>
                <input
                  type="text"
                  inputMode="decimal"
                  value={meterModal.curVal}
                  onChange={(e) => setMeterModal((prev) => ({ ...prev, curVal: e.target.value }))}
                  className="w-full rounded-lg border border-sky-500/50 bg-slate-950 px-3 py-2 text-sm font-bold text-white outline-none"
                />
              </div>

              <div className="font-semibold text-sky-400">
                Різниця:{' '}
                {Math.max(
                  0,
                  Number(String(meterModal.curVal || 0).replace(',', '.')) -
                    Number(String(meterModal.utility.prevReading || 0).replace(',', '.'))
                ).toFixed(2)}
              </div>

              <div>
                <div className="mb-1 text-slate-400">Дата</div>
                <input
                  type="date"
                  value={meterModal.dateStr}
                  onChange={(e) => setMeterModal((prev) => ({ ...prev, dateStr: e.target.value }))}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => confirmMeterSubmit({ openBot: false })}
                  className="rounded-xl bg-amber-400 px-4 py-2 font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  Ввести
                </button>
                {meterModal.utility.botUrl && (
                  <button
                    type="button"
                    onClick={() => confirmMeterSubmit({ openBot: true })}
                    className="rounded-xl bg-sky-500 px-4 py-2 font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                  >
                    Ввести и открыть бота
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <PaymentModal
        utility={payState.utility}
        amount={payState.amount}
        period={period}
        onClose={() => setPayState({ utility: null, amount: 0 })}
        onCopy={(txt) => copyText(txt)}
        onMarkPaid={(id) =>
          handleUpdateUtility(id, { paid: !utilities.find((x) => x.id === id)?.paid })
        }
      />

      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
