import qrcode from 'qrcode-generator';

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function buildNbuPayment(u, amount, period) {
  const iban = (u.iban || '').replace(/\s+/g, '').toUpperCase();
  const edrpou = (u.edrpou || '').replace(/\D+/g, '');
  const purpose = `Оплата за ${u.name}, о/р ${u.account || '—'}, ${period}`;
  const payload = [
    'BCD',
    '002',
    '1',
    'UCT',
    '',
    u.provider || u.name,
    iban,
    `UAH${Number(amount || 0).toFixed(2)}`,
    edrpou,
    '',
    '',
    purpose,
  ].join('\n');

  return {
    iban,
    edrpou,
    purpose,
    url: `https://bank.gov.ua/qr/${toBase64Url(payload)}`,
  };
}

export async function renderQrDataUrl(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const svgTag = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  return `data:image/svg+xml;utf8,${encodeURIComponent(svgTag)}`;
}
