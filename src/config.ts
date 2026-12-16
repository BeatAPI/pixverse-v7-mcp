export const SERVER_NAME = 'beatapi-pixverse-v7-mcp';
export const SERVER_VERSION = '1.0.0';
export const DEFAULT_BASE_URL = 'https://api.beatapi.io';
export const DEFAULT_MODEL = 'pixverse-v7';
export const MODEL_ENDPOINT = '/v1/videos/tasks';
export const API_DOCS_URL = 'https://docs.beatapi.io/api-reference/video-api/pixverse-v7';
export const API_DOCS_ZH_URL = 'https://docs.beatapi.io/zh/api-reference/video-api/pixverse-v7';
export const PRICING_URL = 'https://beatapi.io/pricing';
export const LIVE_PRICING_API = 'https://api.beatapi.io/v1/pricing';
export const API_KEYS_URL = 'https://beatapi.io/dashboard/apikeys';
export const HOSTED_MCP_URL = 'https://beatapi.io/mcp';

export const MODEL_SPECS = {
  displayName: 'PixVerse V7',
  status: 'live',
  defaultModel: DEFAULT_MODEL,
  endpoint: 'POST /v1/videos/tasks',
  pollEndpoint: 'GET /v1/tasks/{task_id}',
  uploadEndpoint: 'POST /v1/files',
  resolutions: ['480p', '720p', '1080p', '2K'],
  defaultResolution: '720p',
  aspectRatios: ['16:9', '9:16', '1:1', '4:3', '3:4', '3:2', '2:3'],
  defaultAspectRatio: '16:9',
  duration: {
    min: 4,
    max: 60,
    default: 5,
    note: 'Whole seconds (4–60). Must be at least the combined duration of any reference_videos.',
  },
  references: {
    requiredAtLeastOne: true,
    textOnlySupported: false,
    firstLastFrameImagesFieldSupported: false,
    reference_images: { min: 1, max: 30, billedExtraSeconds: false },
    reference_videos: {
      min: 1,
      max: 5,
      formats: ['MP4', 'MOV'],
      maxCombinedSeconds: 60,
      mustNotExceedDuration: true,
      billedExtraSeconds: true,
      rounding: 'Combined reference video seconds are summed once and rounded up to a whole second.',
    },
    reference_audios: { min: 1, max: 5, audioAloneAllowed: true, billedExtraSeconds: false },
  },
  audio: {
    field: 'generate_audio',
    default: true,
    sameRateWithOrWithoutAudio: true,
  },
  billingFormula: 'billable_seconds = duration + ceil(sum(reference_video_seconds))',
  pricingSummary:
    '5% off official list — see live per-second rates on docs & beatapi.io/pricing (or GET https://api.beatapi.io/v1/pricing). Reference images, reference audio, aspect ratio, and synced audio add no extra seconds. Failed or moderated tasks are 100% automatically refunded.',
  apiDocsUrl: API_DOCS_URL,
  apiDocsZhUrl: API_DOCS_ZH_URL,
  pricingUrl: PRICING_URL,
  livePricingApi: LIVE_PRICING_API,
  apiKeysUrl: API_KEYS_URL,
  hostedMcpUrl: HOSTED_MCP_URL,
} as const;

export function resolveBaseUrl(override?: string): string {
  return (override ?? process.env.BEATAPI_BASE_URL ?? DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
}

export function resolveApiKey(override?: string): string | undefined {
  const val = (override ?? process.env.BEATAPI_API_KEY ?? '').trim();
  return val.length > 0 ? val : undefined;
}

export function resolveModel(explicit?: string): string {
  const val = (explicit ?? process.env.BEATAPI_MODEL ?? DEFAULT_MODEL).trim();
  return val.length > 0 ? val : DEFAULT_MODEL;
}
