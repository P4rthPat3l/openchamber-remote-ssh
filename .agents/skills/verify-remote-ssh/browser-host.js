// Long-lived Playwright browser for the verification skill. The control CLI sends one operation at a time.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium, devices } from 'playwright';

const port = Number(process.env.CONTROL_PORT);
const token = process.env.CONTROL_TOKEN;
const baseURL = process.env.CONTROL_BASE_URL;
if (!port || !token || !baseURL) throw new Error('CONTROL_PORT, CONTROL_TOKEN and CONTROL_BASE_URL are required');

const browser = await chromium.launch({ headless: true });
const { defaultBrowserType: _ignored, ...pixel } = devices['Pixel 7'];
const contexts = {
  desktop: await browser.newContext({ viewport: { width: 392, height: 760 } }),
  phone: await browser.newContext({ ...pixel, viewport: { width: 360, height: 740 } }),
};
const pages = {
  desktop: await contexts.desktop.newPage(),
  phone: await contexts.phone.newPage(),
};
let currentDevice = 'desktop';
const currentPage = () => pages[currentDevice];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const timeoutOf = (value) => Number(value ?? 15000);

function locatorFor(page, selector) {
  if (typeof selector !== 'string' || selector.length === 0) throw new Error('a selector is required');
  const shorthand = /^@([^\s]+)(?:\s+([\s\S]+))?$/.exec(selector);
  if (!shorthand) return page.locator(selector);
  const base = page.getByTestId(shorthand[1]);
  return shorthand[2] ? base.locator(shorthand[2]) : base;
}

async function clickTarget(page, selector) {
  if (!selector.startsWith('@') || /\s/.test(selector)) return locatorFor(page, selector).first();
  const base = page.getByTestId(selector.slice(1));
  await base.first().waitFor({ state: 'visible', timeout: 15000 });
  const isKit = await base.first().evaluate((element) => element.classList?.contains('kit')).catch(() => false);
  if (!isKit) return base.first();
  for (const role of ['button', 'checkbox', 'radio']) {
    const inner = base.getByRole(role);
    if ((await inner.count()) > 0) return inner.first();
  }
  return base.first();
}

async function checkTarget(page, selector) {
  if (!selector.startsWith('@') || /\s/.test(selector)) return locatorFor(page, selector).first();
  const base = page.getByTestId(selector.slice(1));
  await base.first().waitFor({ state: 'visible', timeout: 15000 });
  const isKit = await base.first().evaluate((element) => element.classList?.contains('kit')).catch(() => false);
  if (!isKit) return base.first();
  for (const role of ['checkbox', 'radio']) {
    const inner = base.getByRole(role);
    if ((await inner.count()) > 0) return inner.first();
  }
  return base.first();
}

async function waitText(page, selector, needle, timeout = 15000) {
  const locator = locatorFor(page, selector).first();
  const deadline = Date.now() + timeout;
  let text = '';
  while (Date.now() < deadline) {
    text = await locator.innerText({ timeout: 1000 }).catch(() => '');
    if (text.includes(needle)) return;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${selector} to contain ${JSON.stringify(needle)}; saw ${JSON.stringify(text.slice(0, 600))}`);
}

async function waitNoText(page, selector, needle, timeout = 15000) {
  const locator = locatorFor(page, selector).first();
  const deadline = Date.now() + timeout;
  let text = '';
  while (Date.now() < deadline) {
    text = await locator.innerText({ timeout: 1000 }).catch(() => '');
    if (!text.includes(needle)) return;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${selector} to stop containing ${JSON.stringify(needle)}`);
}

async function waitToast(page, needle, timeout = 15000) {
  const deadline = Date.now() + timeout;
  let toasts = [];
  while (Date.now() < deadline) {
    toasts = await page.evaluate(() => window.harness?.toasts ?? []);
    if (toasts.some((message) => String(message).includes(needle))) return toasts;
    await sleep(100);
  }
  throw new Error(`timed out waiting for a toast containing ${JSON.stringify(needle)}; saw ${JSON.stringify(toasts)}`);
}

async function run(op, args) {
  const page = currentPage();
  switch (op) {
    case 'goto': {
      const input = String(args[0] ?? '/');
      const target = /^https?:\/\//.test(input) ? input : new URL(input, `${baseURL}/`).href;
      await page.goto(target, { waitUntil: 'domcontentloaded' });
      return target;
    }
    case 'reload':
      await page.reload({ waitUntil: 'domcontentloaded' });
      return null;
    case 'device': {
      const next = String(args[0] ?? '');
      if (!(next in pages)) throw new Error('device must be desktop or phone');
      currentDevice = next;
      return currentDevice;
    }
    case 'resize':
      await page.setViewportSize({ width: Number(args[0]), height: Number(args[1]) });
      return null;
    case 'click':
      await (await clickTarget(page, args[0])).click({ timeout: timeoutOf(args[1]) });
      return null;
    case 'rightclick':
      await locatorFor(page, args[0]).first().click({ button: 'right', timeout: timeoutOf(args[1]) });
      return null;
    case 'dblclick':
      await locatorFor(page, args[0]).first().dblclick({ timeout: timeoutOf(args[1]) });
      return null;
    case 'hover':
      await locatorFor(page, args[0]).first().hover({ timeout: timeoutOf(args[1]) });
      return null;
    case 'check':
      await (await checkTarget(page, args[0])).check({ timeout: timeoutOf(args[1]) });
      return null;
    case 'uncheck':
      await (await checkTarget(page, args[0])).uncheck({ timeout: timeoutOf(args[1]) });
      return null;
    case 'fill':
      await locatorFor(page, args[0]).first().fill(String(args[1] ?? ''), { timeout: timeoutOf(args[2]) });
      return null;
    case 'select':
      await locatorFor(page, args[0]).first().selectOption(String(args[1] ?? ''), { timeout: timeoutOf(args[2]) });
      return null;
    case 'select-label':
      await locatorFor(page, args[0]).first().selectOption({ label: String(args[1] ?? '') }, { timeout: timeoutOf(args[2]) });
      return null;
    case 'set-files':
      await locatorFor(page, args[0]).first().setInputFiles(args.slice(1));
      return null;
    case 'press':
      await locatorFor(page, args[0]).first().press(String(args[1]), { timeout: timeoutOf(args[2]) });
      return null;
    case 'key':
      await page.keyboard.press(String(args[0]));
      return null;
    case 'type':
      await page.keyboard.type(String(args[0] ?? ''));
      return null;
    case 'wait-visible':
      await locatorFor(page, args[0]).first().waitFor({ state: 'visible', timeout: timeoutOf(args[1]) });
      return null;
    case 'wait-hidden':
      await locatorFor(page, args[0]).first().waitFor({ state: 'hidden', timeout: timeoutOf(args[1]) });
      return null;
    case 'wait-text':
      await waitText(page, args[0], String(args[1] ?? ''), timeoutOf(args[2]));
      return null;
    case 'wait-no-text':
      await waitNoText(page, args[0], String(args[1] ?? ''), timeoutOf(args[2]));
      return null;
    case 'wait-toast':
      return await waitToast(page, String(args[0] ?? ''), timeoutOf(args[1]));
    case 'toasts':
      return await page.evaluate(() => window.harness?.toasts ?? []);
    case 'clipboard':
      return await page.evaluate(() => window.harness?.clipboard ?? []);
    case 'text':
      return await locatorFor(page, args[0]).first().innerText({ timeout: timeoutOf(args[1]) });
    case 'value':
      return await locatorFor(page, args[0]).first().inputValue({ timeout: timeoutOf(args[1]) });
    case 'attr':
      return await locatorFor(page, args[0]).first().getAttribute(String(args[1]), { timeout: timeoutOf(args[2]) });
    case 'count':
      return await locatorFor(page, args[0]).count();
    case 'eval':
      return await page.evaluate(String(args[0]));
    case 'screenshot': {
      const path = String(args[0] ?? '');
      mkdirSync(dirname(path), { recursive: true });
      await page.screenshot({ path, fullPage: args.includes('--full') });
      return path;
    }
    case 'aria': {
      const path = String(args[0] ?? '');
      const snapshot = await page.locator('body').ariaSnapshot();
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, `${snapshot}\n`);
      return path;
    }
    case 'url':
      return page.url();
    case 'title':
      return await page.title();
    default:
      throw new Error(`unknown browser command: ${op}`);
  }
}

const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  idleTimeout: 0,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/health') return Response.json({ ok: true, device: currentDevice });
    if (request.method !== 'POST' || url.pathname !== '/cmd') return new Response('not found', { status: 404 });
    if (request.headers.get('x-control-token') !== token) return new Response('forbidden', { status: 403 });
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ ok: false, error: 'invalid JSON request' }, { status: 400 });
    }
    try {
      const result = await run(body.op, Array.isArray(body.args) ? body.args : []);
      return Response.json({ ok: true, result });
    } catch (error) {
      return Response.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 500 });
    }
  },
});

let stopping = false;
const stop = async () => {
  if (stopping) return;
  stopping = true;
  await Promise.allSettled([contexts.desktop.close(), contexts.phone.close()]);
  await browser.close().catch(() => {});
  server.stop(true);
  process.exit(0);
};
process.on('SIGTERM', () => void stop());
process.on('SIGINT', () => void stop());
