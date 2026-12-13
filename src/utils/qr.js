import qrcode from 'qrcode-generator';

export function b64u(str) {
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function buildNbuUrl(service, amount, period) {
  const iban = service.iban.replace(/\s/g, '').toUpperCase();
  const purpose = `Оплата за ${service.name}, о/р ${service.account || '—'}, ${period}`;
  const payload = [
    'BCD',
    '002',
    '1',
    'UCT',
    '',
    service.provider,
    iban,
    `UAH${amount.toFixed(2)}`,
    service.edrpou,
    '',
    '',
    purpose,
  ].join('\n');

  return {
    url: `https://bank.gov.ua/qr/${b64u(payload)}`,
    iban,
    purpose,
  };
}

export function qrSvg(text) {
  try {
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    let path = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (q.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
      }
    }
    return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${path}" fill="#000"/></svg>`;
  } catch {
    return '';
  }
}