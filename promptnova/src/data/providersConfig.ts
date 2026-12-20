export type ProviderId = 'gemini' | 'groq' | 'openrouter' | 'nvidia' | 'cloudflare';

export interface ProviderModelOption {
  label: string;
  value: string;
}

export interface ProviderConfig {
  id: ProviderId;
  name: string;
  apiKeyLabel: string;
  apiKeyPlaceholder: string;
  url: string;
  description: string;
  requiresAccountId?: boolean;
  models: ProviderModelOption[];
}

export const DEFAULT_PROVIDER: ProviderId = 'gemini';

export const PROVIDERS_CONFIG: Record<ProviderId, ProviderConfig> = {
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    apiKeyLabel: 'Gemini API Key',
    apiKeyPlaceholder: 'Enter your API key',
    url: 'https://aistudio.google.com/app/apikey',
    description: 'Expert Google models providing detailed, long, and well-structured prompts with strong reasoning quality.',
    models: [
      { label: 'Gemini 3.8 Flash', value: 'gemini-3.8-flash' },
      { label: 'Gemini 3.5 Flash', value: 'gemini-3.5-flash' },
      { label: 'Gemini 3.1 Pro Preview', value: 'gemini-3.1-pro-preview' },
      { label: 'Gemini 3.1 Flash Lite', value: 'gemini-3.1-flash-lite' },
    ],
  },
  groq: {
    id: 'groq',
    name: 'Groq',
    apiKeyLabel: 'Groq API Key',
    apiKeyPlaceholder: 'Enter your API key',
    url: 'https://console.groq.com/keys',
    description: 'Ultra-fast inference ideal for quick iterations across open-weight Llama, Qwen, and GPT-OSS models.',
    models: [
      { label: 'Llama 3.3 70b Versatile', value: 'llama-3.3-70b-versatile' },
      { label: 'Llama 3.1 8b Instant', value: 'llama-3.1-8b-instant' },
      { label: 'Qwen3 32b', value: 'qwen/qwen3-32b' },
      { label: 'GPT-OSS 120b', value: 'openai/gpt-oss-120b' },
      { label: 'GPT-OSS 20b', value: 'openai/gpt-oss-20b' },
      { label: 'Llama 4 Scout 17b', value: 'meta-llama/llama-4-scout-17b-16e-instruct' },
    ],
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    apiKeyLabel: 'OpenRouter API Key',
    apiKeyPlaceholder: 'Enter your API key',
    url: 'https://openrouter.ai/keys',
    description: 'Unified gateway to free and open-weight models including the automatic free model router.',
    models: [
      { label: 'Auto Free Router', value: 'openrouter/free' },
      { label: 'Gemma 4 31B (Free)', value: 'google/gemma-4-31b-it:free' },
      { label: 'Nemotron 3 Ultra 550B (Free)', value: 'nvidia/nemotron-3-ultra-550b-a55b:free' },
      { label: 'GLM 5.3 (Free)', value: 'z-ai/glm-5.3:free' },
    ],
  },
  nvidia: {
    id: 'nvidia',
    name: 'NVIDIA',
    apiKeyLabel: 'NVIDIA API Key',
    apiKeyPlaceholder: 'Enter your API key',
    url: 'https://build.nvidia.com/settings/api-keys',
    description: 'Accelerated NVIDIA NIM inference endpoints for Qwen, Nemotron, GLM, and Kimi models.',
    models: [
      { label: 'Qwen 4 35B A3B', value: 'qwen/qwen4-35b-a3b' },
      { label: 'Nemotron 3 Ultra 550B', value: 'nvidia/nemotron-3-ultra-550b-a55b' },
      { label: 'GLM 5.3 Flash', value: 'z-ai/glm-5.3-flash' },
      { label: 'Kimi K3.1 Pro', value: 'moonshotai/kimi-k3.1-pro' },
    ],
  },
  cloudflare: {
    id: 'cloudflare',
    name: 'Cloudflare',
    apiKeyLabel: 'Cloudflare API Token',
    apiKeyPlaceholder: 'Enter your API token',
    url: 'https://dash.cloudflare.com/profile/api-tokens',
    description: 'Serverless Workers AI inference on Cloudflare edge using your Account ID and API token.',
    requiresAccountId: true,
    models: [
      { label: 'Llama 3.3 70B Fast', value: '@cf/meta/llama-3.3-70b-instruct-fp8-fast' },
      { label: 'Llama 4 Scout 17B', value: '@cf/meta/llama-4-scout-17b-16e-instruct' },
      { label: 'Qwen3 30B A3B', value: '@cf/qwen/qwen3-30b-a3b-fp8' },
      { label: 'Llama 3.1 8B Fast', value: '@cf/meta/llama-3.1-8b-instruct-fast' },
    ],
  },
};

export const PROVIDERS_LIST: ProviderConfig[] = Object.values(PROVIDERS_CONFIG);

export const getProviderConfig = (provider: string): ProviderConfig => {
  return PROVIDERS_CONFIG[provider as ProviderId] || PROVIDERS_CONFIG[DEFAULT_PROVIDER];
};

export const getDefaultModelForProvider = (provider: string): string => {
  return getProviderConfig(provider).models[0]?.value || '';
};

export const getApiKeyStorageKey = (provider: string): string => `${provider}_api_key_encrypted`;

export const getAccountIdStorageKey = (provider: string): string => `${provider}_account_id_encrypted`;

export const getPasswordCookieName = (provider: string): string => `api_key_password_${provider}`;

export const getCookie = (name: string): string | null => {
  if (typeof document === 'undefined') return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift() || null;
  return null;
};

export const setPasswordCookie = (provider: string, password: string): void => {
  document.cookie = `${getPasswordCookieName(provider)}=${password};max-age=${7 * 24 * 60 * 60};path=/;SameSite=Lax`;
};

export const clearPasswordCookie = (provider: string): void => {
  document.cookie = `${getPasswordCookieName(provider)}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
};

export const getProviderCredentials = (provider: string) => {
  const encryptedApiKey = localStorage.getItem(getApiKeyStorageKey(provider));
  const encryptedAccountId = getProviderConfig(provider).requiresAccountId
    ? localStorage.getItem(getAccountIdStorageKey(provider))
    : null;
  const password = getCookie(getPasswordCookieName(provider));
  const needsReauth = Boolean((encryptedApiKey || encryptedAccountId) && !password);

  return {
    encryptedApiKey,
    encryptedAccountId,
    password,
    needsReauth,
  };
};

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://promptnova.onrender.com';
