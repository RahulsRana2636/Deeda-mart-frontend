let hasWarnedMissingApiUrl = false;

const normalizeBaseUrl = (value?: string): string => {
  return (value || '').trim().replace(/\/+$/, '');
};

export const isApiProxyEnabled = (): boolean => {
  return process.env.NEXT_PUBLIC_USE_API_PROXY === 'true';
};

export const getApiBaseUrl = (): string => {
  if (isApiProxyEnabled()) {
    return '';
  }

  const configuredUrl = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL);
  if (!configuredUrl && typeof window !== 'undefined' && !hasWarnedMissingApiUrl) {
    hasWarnedMissingApiUrl = true;
    console.error(
      '[Deeda-Mart] NEXT_PUBLIC_API_URL is not configured. Set NEXT_PUBLIC_API_URL in your environment variables (e.g., .env.local or Vercel Project Settings).',
    );
  }

  return configuredUrl;
};

export const getSocketServerUrl = (): string => {
  return normalizeBaseUrl(
    process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_API_URL,
  );
};
