# Pivdenne Comfort — Utility Bills Tracker

A single-file Progressive Web App (PWA) for tracking utility meter readings, calculating bills, and paying via QR codes for residents of **Pivdenne (Yuzhne)**, Odesa Oblast, Ukraine.

Built with React 18, Tailwind CSS, and Babel Standalone — no build step, no backend, no external dependencies beyond CDN scripts. Just open the HTML file and it works.

---

## Features

### 📋 Bills & Meter Readings
- Five utility categories out of the box: electricity (DTEK), gas (Naftogaz), water, heating, and building maintenance (SDPT/OSBB)
- Editable previous/current meter readings with automatic consumption calculation
- Support for **single-tariff** and **day/night (two-zone)** electricity meters
- Manual amount override for cases where the exact billed figure from the utility company or housing office differs from the calculated one
- Per-utility paid/unpaid status tracking

### 📱 QR Payments (NBU Standard)
- Generates **real, scannable QR codes** using a self-contained QR encoder (versions 1–16, error correction level M, Reed-Solomon error correction) — no external QR library
- Payload follows the **National Bank of Ukraine QR payment standard** (BCD format with IBAN, EDRPOU, amount, and payment purpose)
- Works with Monobank, Privat24, and other Ukrainian banking apps — zero acquiring fees
- One-tap copy for IBAN, EDRPOU, account number, and the full QR payload string
- Bundle view aggregates all unpaid bills into a single summary for quick payment

### 📊 History & Analytics
- Save the current billing period as a snapshot in one click
- Visual bar chart showing month-over-month spending
- Detailed per-utility breakdown for each saved period

### ⚙️ Settings & Data Management
- Editable provider names, account numbers, IBANs, EDRPOU codes, tariffs, and apartment area
- **JSON export/import** for backup and migration
- Reset to demo data
- All state persisted in `localStorage` — data never leaves the device

### 🌐 Bilingual & Accessible
- Full **Russian / Ukrainian** interface with a one-tap language switcher
- **Dark mode** with system preference detection and manual toggle
- Responsive layout that works on phones, tablets, and desktops
- Tabular numerals for clean financial figures

### 📲 PWA Support
- Dynamically generated web app manifest with an inline SVG icon
- Lightweight service worker for offline shell caching
- Installable to the home screen on supported browsers

---

## Tech Stack

| Layer | Choice |
|---|---|
| UI framework | React 18 (UMD, no bundler) |
| Styling | Tailwind CSS via CDN with custom theme config |
| Transpilation | Babel Standalone (in-browser JSX) |
| QR generation | Custom vanilla JS implementation (GF(256), Reed-Solomon) |
| Persistence | `localStorage` |
| PWA | Injected manifest + service worker via Blob URLs |

No `npm install`, no `package.json`, no build pipeline. The entire app is one `.html` file.

---

## Getting Started

1. Download `code_artifact.html`
2. Open it in any modern browser (Chrome, Firefox, Safari, Edge)
3. That's it — the app runs locally with demo data preloaded

> **Note:** Service worker registration requires a secure context (`https://` or `localhost`). Opening the file via `file://` works for everything except offline caching.

---

## Demo Data

The app ships with a complete demo profile for a Pivdenne apartment:
- Electricity: 145 kWh consumed, day/night meter support
- Gas: 13.5 m³
- Water: 6.4 m³
- Heating: 62 m² × 28.50 UAH/m²
- SDPT: 62 m² × 8.40 UAH/m²

All providers, IBANs, and EDRPOU codes are realistic placeholders for the Odesa region. Two months of history (September and October 2026) are included for the analytics view.

---

## Data Privacy

Everything runs client-side. Meter readings, account numbers, and payment history are stored **only in the browser's `localStorage`** — nothing is transmitted to any server. The JSON export feature gives you full ownership of your data.

---

## Customization

To adapt the app for a different city or utility set, edit the `INITIAL_UTILITIES` array near the top of the script:

```js
const INITIAL_UTILITIES = [
  {
    id: "electricity",
    providerRu: "Your provider name",
    accountNumber: "123456789",
    iban: "UA...",
    edrpou: "12345678",
    tariffSingle: 4.32,
    // ...
  },
  // ...
];
```

Provider names, tariffs, and IBANs can also be edited at runtime through the **Settings** tab.

---

## Known Limitations

- The QR encoder supports up to version 16 (byte mode, level M). Longer payloads are truncated to fit.
- Service worker is skipped in sandboxed iframes and non-secure contexts.
- History snapshots store amounts as-is; recalculating past periods after a tariff change is not supported.
- No multi-apartment or multi-user support — this is a single-household tracker.

---

## License

Free to use, modify, and distribute for personal or municipal purposes. No warranty provided — always verify payment details against your official utility receipts before transferring money.
