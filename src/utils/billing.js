export function parseNum(val) {
  if (val === '' || val === null || val === undefined) return 0;
  const n = parseFloat(String(val).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

export function formatMoney(val) {
  return Number(val || 0).toLocaleString('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function getUtilityMetrics(u) {
  let consumption = 0;
  let calculatedAmount;

  if (u.mode === 'fixed') {
    calculatedAmount = parseNum(u.fixedAmount);
  } else if (u.id === 'electricity' && u.meterType === 'daynight') {
    const dayDiff = u.currReading === '' ? 0 : Math.max(0, parseNum(u.currReading) - parseNum(u.prevReading));
    const nightDiff = u.currNight === '' ? 0 : Math.max(0, parseNum(u.currNight) - parseNum(u.prevNight));
    consumption = +(dayDiff + nightDiff).toFixed(2);
    calculatedAmount = +(
      dayDiff * parseNum(u.tariffDay || u.tariffSingle) +
      nightDiff * parseNum(u.tariffNight)
    ).toFixed(2);
  } else {
    const diff = u.currReading === '' ? 0 : Math.max(0, parseNum(u.currReading) - parseNum(u.prevReading));
    consumption = +diff.toFixed(3);
    calculatedAmount = +(diff * parseNum(u.tariffSingle)).toFixed(2);
  }

  const hasOverride = u.billAmount !== '' && u.billAmount !== null && u.billAmount !== undefined;
  const finalAmount = hasOverride ? +parseNum(u.billAmount).toFixed(2) : calculatedAmount;

  return {
    consumption,
    calculatedAmount,
    finalAmount,
    hasOverride,
  };
}

export function calcUtilityAmount(u) {
  return getUtilityMetrics(u).finalAmount;
}

export function calcTotalAmount(utilities) {
  return (utilities || []).reduce((sum, u) => sum + calcUtilityAmount(u), 0);
}

export function calcUnpaidAmount(utilities) {
  return (utilities || []).reduce((sum, u) => (u.paid ? sum : sum + calcUtilityAmount(u)), 0);
}

export function buildBotReadingMessage(u, period, lang = 'ru') {
  const title = lang === 'uk' ? u.nameUk || u.nameRu : u.nameRu || u.nameUk;
  const accPart = u.accountNumber ? ` (о/р ${u.accountNumber})` : '';

  if (u.id === 'electricity' && u.meterType === 'daynight') {
    const dayVal = u.currReading === '' ? '—' : u.currReading;
    const nightVal = u.currNight === '' ? '—' : u.currNight;
    return `${title}${accPart}, ${period}: День ${dayVal}, Ночь ${nightVal} ${u.unit || 'кВт·год'}`;
  }

  const curVal = u.currReading === '' ? '—' : u.currReading;
  return `${title}${accPart}, ${period}: ${curVal} ${u.unit || ''}`.trim();
}

export function buildAllReadingsMessage(utilities, period, lang = 'ru') {
  const metered = (utilities || []).filter((u) => u.mode !== 'fixed');
  const lines = metered.map((u) => buildBotReadingMessage(u, period, lang));
  return `Показания (${period}):\n${lines.join('\n')}`;
}
