/**
 * Browser side of the Pi SDK: loads pi-sdk.js on demand and initializes it once.
 * Nothing here runs unless the server told the page that Pi is configured.
 */

export type PiPaymentCallbacks = {
  onReadyForServerApproval: (paymentId: string) => void;
  onReadyForServerCompletion: (paymentId: string, txid: string) => void;
  onCancel: (paymentId: string) => void;
  onError: (error: Error, payment?: { identifier: string }) => void;
};

export type PiSdk = {
  init: (options: { version: string; sandbox?: boolean }) => Promise<void>;
  authenticate: (
    scopes: string[],
    onIncompletePaymentFound?: (payment: { identifier: string }) => void,
  ) => Promise<{ accessToken: string; user: { uid: string; username?: string } }>;
  createPayment: (
    data: { amount: number; memo: string; metadata: Record<string, unknown> },
    callbacks: PiPaymentCallbacks,
  ) => void;
};

declare global {
  interface Window {
    Pi?: PiSdk;
  }
}

const SDK_URL = 'https://sdk.minepi.com/pi-sdk.js';

let sdkPromise: Promise<PiSdk> | null = null;
let initPromise: Promise<void> | null = null;
let initSandbox: boolean | null = null;

export function loadPiSdk(): Promise<PiSdk> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Pi SDK needs a browser'));
  if (window.Pi) return Promise.resolve(window.Pi);

  if (!sdkPromise) {
    sdkPromise = new Promise<PiSdk>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-pi-sdk]');
      const script = existing ?? document.createElement('script');
      script.addEventListener('load', () => {
        if (window.Pi) resolve(window.Pi);
        else reject(new Error('Pi SDK did not load'));
      });
      script.addEventListener('error', () => reject(new Error('Pi SDK failed to load')));
      if (!existing) {
        script.src = SDK_URL;
        script.async = true;
        script.dataset.piSdk = 'true';
        document.head.appendChild(script);
      }
    });
    sdkPromise.catch(() => {
      sdkPromise = null;
    });
  }
  return sdkPromise;
}

/** Loads the SDK and awaits Pi.init() once, as every Pi app must before any SDK call. */
export async function initPi(sandbox: boolean): Promise<PiSdk> {
  const sdk = await loadPiSdk();
  if (!initPromise || initSandbox !== sandbox) {
    initSandbox = sandbox;
    initPromise = Promise.resolve(sdk.init({ version: '2.0', sandbox })).then(() => undefined);
  }
  await initPromise;
  return sdk;
}

/**
 * The Pi SDK refuses payments when the app is embedded by *.pinet.com: its
 * createPayment() starts with `if (/^https:\/\/(?:([a-zA-Z0-9]+)\.)?pinet\.com/.test(document.referrer)) throw new Error("Method unsupported in PiNet")`.
 * We use the same rule so the order page can explain it instead of failing.
 */
const PINET_REFERRER = /^https:\/\/(?:([a-zA-Z0-9]+)\.)?pinet\.com(\/?[^?#]*)\??([^#]*)#?(.*)/;

export function isPiNetEmbed(): boolean {
  if (typeof document === 'undefined') return false;
  return PINET_REFERRER.test(document.referrer || '');
}
