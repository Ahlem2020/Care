/**
 * UX/UI measurement audit for Med'in Africa.
 * Launches headless Chrome, drives it through CDP (Node 24 global WebSocket),
 * and reports measurable accessibility / layout defects per route + viewport.
 *
 * Usage: node tools/audit/audit.mjs [baseUrl] [routeFilter]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.argv[2] || 'http://localhost:5199';
const FILTER = process.argv[3] || '';

const ROUTES = [
  '/',
  '/medecins',
  '/verifier-medicament',
  '/je-suis-medecin',
  '/comment-ca-marche',
  '/impact',
  '/partenaires',
  '/don',
  '/blog',
  '/legal/mentions',
  '/login',
].filter((r) => !FILTER || r.includes(FILTER));

const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 720, dpr: 2, mobile: true },
  { name: 'mobile-390', width: 390, height: 844, dpr: 2, mobile: true },
  { name: 'tablet-768', width: 768, height: 1024, dpr: 1, mobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, dpr: 1, mobile: false },
];

const userDataDir = mkdtempSync(join(tmpdir(), 'cdp-'));

const chrome = spawn(
  'google-chrome',
  [
    '--headless=new',
    '--remote-debugging-port=9333',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-color-profile=srgb',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9333/json/version');
      const json = await res.json();
      if (json.webSocketDebuggerUrl) return json.webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error('Chrome CDP endpoint never became available');
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.waiters = [];
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      } else if (msg.method) {
        this.waiters = this.waiters.filter((w) => {
          if (w.method === msg.method) {
            w.resolve(msg.params);
            return false;
          }
          return true;
        });
      }
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`timeout: ${method}`));
        }
      }, 30000);
    });
  }
  once(method) {
    return new Promise((resolve) => this.waiters.push({ method, resolve }));
  }
}

/** Runs inside the page. Must be self-contained. */
const AUDIT_FN = String.raw`
(() => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const out = { url: location.pathname, viewport: vw, height: doc.scrollHeight };

  // ---------- parse colours ----------
  const parse = (c) => {
    if (!c) return null;
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const blend = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });
  const bgOf = (el) => {
    let node = el, acc = null;
    while (node && node !== doc) {
      const s = getComputedStyle(node);
      const c = parse(s.backgroundColor);
      if (c && c.a > 0) {
        acc = acc ? blend(acc, c) : c;
        if (acc.a >= 0.999 || c.a >= 0.999) return acc;
      }
      if (s.backgroundImage && s.backgroundImage !== 'none' && !acc) return null;
      node = node.parentElement;
    }
    return acc || { r: 255, g: 255, b: 255, a: 1 };
  };

  const visible = (el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    if (r.width * r.height === 0) return false;
    if (el.closest('[hidden], .sr-only, .visually-hidden')) return false;
    return true;
  };
  const label = (el) => {
    const t = (el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('title') || el.tagName).trim();
    return t.replace(/\s+/g, ' ').slice(0, 48);
  };
  const path = (el) => {
    const bits = [];
    let n = el;
    for (let i = 0; i < 4 && n && n !== doc; i++) {
      bits.unshift(n.tagName.toLowerCase() + (n.className && typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
      n = n.parentElement;
    }
    return bits.join(' > ');
  };

  // ---------- horizontal overflow ----------
  out.overflowX = doc.scrollWidth - doc.clientWidth;
  out.offenders = [];
  if (out.overflowX > 1) {
    document.querySelectorAll('*').forEach((el) => {
      if (out.offenders.length > 12) return;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.position === 'fixed') return;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 1 && r.width > 0) {
        out.offenders.push({ el: path(el), right: Math.round(r.right), label: label(el).slice(0, 30) });
      }
    });
  }

  // ---------- tap targets ----------
  const interactive = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [tabindex]:not([tabindex="-1"])')];
  out.smallTargets = [];
  interactive.forEach((el) => {
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    // inline links inside a paragraph are exempt from strict 44px sizing
    const inline = el.tagName === 'A' && el.closest('p, li, address, .field-hint');
    if (inline) return;
    if (r.height < 44 || r.width < 24) {
      out.smallTargets.push({ el: path(el), label: label(el), w: Math.round(r.width), h: Math.round(r.height) });
    }
  });
  out.smallTargets = out.smallTargets.slice(0, 20);

  // ---------- contrast on real text ----------
  out.lowContrast = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (!el || seen.has(el) || !visible(el)) continue;
    seen.add(el);
    const s = getComputedStyle(el);
    const fg = parse(s.color);
    const bg = bgOf(el);
    if (!fg || !bg) continue;
    const cr = ratio(blend(fg, bg), bg);
    const size = parseFloat(s.fontSize);
    const bold = Number(s.fontWeight) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    const min = large ? 3 : 4.5;
    if (cr < min) {
      out.lowContrast.push({
        el: path(el),
        text: node.nodeValue.trim().replace(/\s+/g, ' ').slice(0, 40),
        ratio: Math.round(cr * 100) / 100,
        min,
        size: Math.round(size * 10) / 10,
        color: s.color,
      });
    }
  }
  out.lowContrast = out.lowContrast.slice(0, 24);

  // ---------- semantics ----------
  out.h1 = [...document.querySelectorAll('h1')].map((h) => h.textContent.trim().replace(/\s+/g, ' ').slice(0, 60));
  out.headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
  let jump = null;
  out.headings.reduce((prev, cur) => {
    if (prev && cur - prev > 1 && !jump) jump = 'h' + prev + ' -> h' + cur;
    return cur;
  }, 0);
  out.headingJump = jump;
  out.landmarks = {
    main: document.querySelectorAll('main').length,
    header: document.querySelectorAll('header').length,
    footer: document.querySelectorAll('footer').length,
    nav: document.querySelectorAll('nav').length,
  };
  out.skipLink = !!document.querySelector('.skip-link, a[href="#main-content"]');
  out.mainTarget = !!document.getElementById('main-content') || !!document.querySelector('main');
  out.imgNoAlt = [...document.querySelectorAll('img:not([alt])')].map((i) => i.currentSrc.split('/').pop()).slice(0, 10);
  out.imgNoDim = [...document.querySelectorAll('img')].filter((i) => !i.getAttribute('width') && !i.getAttribute('height')).length;
  out.inputsNoLabel = [...document.querySelectorAll('input:not([type=hidden]), select, textarea')]
    .filter((i) => !i.labels?.length && !i.getAttribute('aria-label') && !i.getAttribute('aria-labelledby') && !i.getAttribute('placeholder'))
    .map((i) => i.name || i.type);
  out.emptyLinks = [...document.querySelectorAll('a[href], button')]
    .filter((b) => visible(b) && !label(b).replace(/^(A|BUTTON)$/, ''))
    .map((b) => path(b)).slice(0, 8);

  // ---------- typography ----------
  const sizes = [...document.querySelectorAll('p, li, span, a, td, small')]
    .filter(visible)
    .map((el) => parseFloat(getComputedStyle(el).fontSize))
    .filter((n) => Number.isFinite(n));
  out.minFont = sizes.length ? Math.round(Math.min(...sizes) * 10) / 10 : null;
  out.tinyTextCount = sizes.filter((n) => n < 12).length;
  const line = document.querySelector('p');
  if (line) {
    const s = getComputedStyle(line);
    out.bodyLineHeight = s.lineHeight;
    out.bodyFont = s.fontFamily;
  }
  // measure reading width of the widest paragraph
  let widest = 0;
  document.querySelectorAll('p').forEach((p) => {
    if (!visible(p)) return;
    const fs = parseFloat(getComputedStyle(p).fontSize);
    const w = p.getBoundingClientRect().width / fs;
    if (w > widest) widest = w;
  });
  out.maxMeasureChars = Math.round(widest);

  // ---------- misc ----------
  out.horizontalScrollInside = [...document.querySelectorAll('*')]
    .filter((el) => {
      const s = getComputedStyle(el);
      return el.scrollWidth - el.clientWidth > 4 && s.overflowX !== 'visible' && s.overflowX !== 'hidden';
    })
    .map((el) => path(el)).slice(0, 8);

  out.brokenAnchorTargets = [...document.querySelectorAll('a[href^="#"]')]
    .map((a) => a.getAttribute('href'))
    .filter((h) => h.length > 1 && !document.querySelector(h))
    .slice(0, 10);

  return out;
})()
`;

async function main() {
  const wsUrl = await getWsUrl();
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const cdp = new Cdp(ws);

  const { targetInfos } = await cdp.send('Target.getTargets');
  const page = targetInfos.find((t) => t.type === 'page');
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: page.targetId, flatten: true });
  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId);

  const results = [];
  for (const vp of VIEWPORTS) {
    await cdp.send(
      'Emulation.setDeviceMetricsOverride',
      { width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile },
      sessionId,
    );
    for (const route of ROUTES) {
      const loaded = cdp.once('Page.loadEventFired');
      await cdp.send('Page.navigate', { url: BASE + route }, sessionId);
      await loaded.catch(() => {});
      await sleep(1400); // let lazy chunks + entrance animations settle
      try {
        const { result } = await cdp.send(
          'Runtime.evaluate',
          { expression: AUDIT_FN, returnByValue: true, awaitPromise: false },
          sessionId,
        );
        results.push({ ...vp, ...result.value });
      } catch (err) {
        results.push({ route, viewport: vp.width, error: String(err.message) });
      }
    }
  }

  // screenshot a few key states for the record (not viewed automatically)
  writeFileSync('tools/audit/report.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(summarize(results), null, 2));

  ws.close();
  chrome.kill();
}

function summarize(results) {
  const byRoute = {};
  for (const r of results) {
    const key = r.url || r.route || '?';
    byRoute[key] ||= {};
    byRoute[key][r.viewport] = {
      overflowX: r.overflowX,
      offenders: (r.offenders || []).slice(0, 3),
      smallTargets: (r.smallTargets || []).length,
      lowContrast: (r.lowContrast || []).length,
      h1: r.h1,
      headingJump: r.headingJump,
      landmarks: r.landmarks,
      skipLink: r.skipLink,
      imgNoAlt: r.imgNoAlt,
      inputsNoLabel: r.inputsNoLabel,
      minFont: r.minFont,
      tinyTextCount: r.tinyTextCount,
      maxMeasureChars: r.maxMeasureChars,
      brokenAnchors: r.brokenAnchorTargets,
    };
  }
  return byRoute;
}

main().catch(async (err) => {
  console.error(err);
  chrome.kill();
  process.exit(1);
});
