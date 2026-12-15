/**
 * Safe singleton loader for Razorpay Standard Checkout SDK.
 * Official URL: https://checkout.razorpay.com/v1/checkout.js
 *
 * Ensures the script is injected only once into the document,
 * handles SSR gracefully, and rejects on network timeout or load failure.
 */

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
const SCRIPT_TIMEOUT_MS = 15000;

let loadPromise: Promise<boolean> | null = null;

export const loadRazorpayScript = (): Promise<boolean> => {
  // 1. SSR check
  if (typeof window === 'undefined') {
    return Promise.resolve(false);
  }

  // 2. Already loaded and ready
  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  // 3. Reuse in-flight promise to prevent concurrent duplicate injections
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise<boolean>((resolve, reject) => {
    // Check if an existing script tag already exists in DOM
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );

    if (existingScript) {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      existingScript.addEventListener('load', () => resolve(true), { once: true });
      existingScript.addEventListener(
        'error',
        () => {
          loadPromise = null;
          reject(new Error('Failed to load Razorpay SDK from existing script tag.'));
        },
        { once: true }
      );
      return;
    }

    // Create and inject new script tag
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;

    // Timeout safety
    const timeoutId = setTimeout(() => {
      loadPromise = null;
      script.remove();
      reject(new Error('Razorpay SDK script loading timed out. Please check your internet connection.'));
    }, SCRIPT_TIMEOUT_MS);

    script.onload = () => {
      clearTimeout(timeoutId);
      resolve(true);
    };

    script.onerror = () => {
      clearTimeout(timeoutId);
      loadPromise = null;
      script.remove();
      reject(new Error('Unable to connect to Razorpay payment servers. Please check your network or ad-blocker.'));
    };

    document.body.appendChild(script);
  });

  return loadPromise;
};
