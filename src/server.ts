import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { BeatApiClient, BeatApiError, type BeatApiTask, extractOutputUrl } from './client.js';
import {
  API_DOCS_URL,
  DEFAULT_MODEL,
  LIVE_PRICING_API,
  MODEL_SPECS,
  PRICING_URL,
  SERVER_NAME,
  SERVER_VERSION,
  resolveModel,
} from './config.js';

const httpsUrl = z.string().url().startsWith('https://');
const ratioEnum = z.enum(['16:9', '9:16', '1:1', '4:3', '3:4', '3:2', '2:3']).default('16:9');
const resolutionEnum = z.enum(['480p', '720p', '1080p', '2K']).default('720p');

function okJson(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

function errJson(err: unknown) {
  if (err instanceof BeatApiError) {
    return {
      isError: true,
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(
            {
              error: err.message,
              status_code: err.statusCode,
              error_code: err.errorCode,
              docs: API_DOCS_URL,
              pricing: PRICING_URL,
            },
            null,
            2,
          ),
        },
      ],
    };
  }
  return {
    isError: true,
    content: [{ type: 'text' as const, text: JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2) }],
  };
}

function summarize(task: BeatApiTask) {
  return {
    task_id: task.id,
    status: task.status,
    stage: task.stage,
    model: task.model,
    video_url: extractOutputUrl(task),
    poll_after_seconds: task.poll_after_seconds ?? 8,
    usage: task.usage,
    error: task.error ?? (task.error_message ? { code: task.error_code, message: task.error_message } : null),
  };
}

function assertHasReference(args: {
  reference_images?: string[];
  reference_videos?: string[];
  reference_audios?: string[];
}) {
  const count =
    (args.reference_images?.length ?? 0) +
    (args.reference_videos?.length ?? 0) +
    (args.reference_audios?.length ?? 0);
  if (count === 0) {
    throw new BeatApiError(
      'PixVerse V7 is reference-driven: provide at least one of reference_images (1–30), reference_videos (1–5), or reference_audios (1–5). Text-only generation is not supported.',
      400,
      'bad_request',
    );
  }
}

async function submit(client: BeatApiClient, payload: Record<string, unknown>, wait: boolean, timeout: number) {
  const created = await client.createTask(payload);
  if (!wait) {
    return okJson({
      ...summarize(created),
      next_step: `Call pixverse_v7_get_task with task_id="${created.id}".`,
    });
  }
  return okJson(summarize(await client.pollUntilDone(created.id, timeout)));
}

export function createMcpServer(options?: { apiKey?: string; baseUrl?: string; localUploads?: boolean }): McpServer {
  const client = new BeatApiClient(options);
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  server.resource('pixverse-v7-specs', 'pixverse-v7://specs', async (uri) => ({
    contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(MODEL_SPECS, null, 2) }],
  }));

  const common = {
    model: z
      .string()
      .optional()
      .describe('BeatAPI model ID (defaults to pixverse-v7).'),
    duration: z
      .number()
      .int()
      .min(4)
      .max(60)
      .default(5)
      .describe('Output video duration in whole seconds (4–60; default 5). Must be >= total reference_videos duration.'),
    aspect_ratio: ratioEnum.describe('Output aspect ratio: 16:9, 9:16, 1:1, 4:3, 3:4, 3:2, or 2:3 (default 16:9; no auto/adaptive).'),
    resolution: resolutionEnum.describe('Output resolution: 480p, 720p, 1080p, or 2K (default 720p).'),
    generate_audio: z
      .boolean()
      .default(true)
      .describe('Generate synced soundtrack (true by default; same rate either way).'),
    callback_url: httpsUrl.optional().describe('Optional public HTTPS URL for signed webhook notifications (<= 2048 chars).'),
    wait_until_done: z.boolean().default(false).describe('Poll until the task succeeds or fails before returning.'),
    timeout_seconds: z.number().int().min(15).max(1800).default(900).describe('Max wait time when wait_until_done=true.'),
  };

  server.tool(
    'pixverse_v7_generate_video',
    'Generate a 4–60s PixVerse V7 video (480p–2K) with synced audio via BeatAPI from reference_images (1–30), reference_videos (1–5), and/or reference_audios (1–5). At least one reference is required.',
    {
      prompt: z.string().min(1).max(5000).describe('Scene, action, camera, style, and sound prompt explaining how to use each reference (1–5000 chars).'),
      reference_images: z
        .array(httpsUrl)
        .min(1)
        .max(30)
        .optional()
        .describe('1–30 public HTTPS reference image URLs (free; upload local files via pixverse_v7_upload_file).'),
      reference_videos: z
        .array(httpsUrl)
        .min(1)
        .max(5)
        .optional()
        .describe('1–5 public HTTPS MP4/MOV reference video URLs (total <= duration and <= 60s; seconds are billed).'),
      reference_audios: z
        .array(httpsUrl)
        .min(1)
        .max(5)
        .optional()
        .describe('1–5 public HTTPS reference audio URLs (free; audio alone is valid).'),
      ...common,
    },
    async (args) => {
      try {
        assertHasReference(args);
        const payload: Record<string, unknown> = {
          model: resolveModel(args.model),
          prompt: args.prompt,
          duration: args.duration,
          aspect_ratio: args.aspect_ratio,
          resolution: args.resolution,
          generate_audio: args.generate_audio,
          ...(args.reference_images ? { reference_images: args.reference_images } : {}),
          ...(args.reference_videos ? { reference_videos: args.reference_videos } : {}),
          ...(args.reference_audios ? { reference_audios: args.reference_audios } : {}),
          ...(args.callback_url ? { callback_url: args.callback_url } : {}),
        };
        return await submit(client, payload, args.wait_until_done, args.timeout_seconds);
      } catch (e) {
        return errJson(e);
      }
    },
  );

  server.tool(
    'pixverse_v7_image_to_video',
    'Generate a 4–60s PixVerse V7 video guided by 1–30 reference images (and optional reference audio clips) via BeatAPI.',
    {
      prompt: z.string().min(1).max(5000).describe('Scene, motion, camera, and sound prompt (1–5000 chars).'),
      reference_images: z
        .array(httpsUrl)
        .min(1)
        .max(30)
        .describe('1–30 public HTTPS reference image URLs (upload local files via pixverse_v7_upload_file).'),
      reference_audios: z
        .array(httpsUrl)
        .min(1)
        .max(5)
        .optional()
        .describe('Optional 1–5 public HTTPS reference audio URLs.'),
      ...common,
    },
    async (args) => {
      try {
        const payload: Record<string, unknown> = {
          model: resolveModel(args.model),
          prompt: args.prompt,
          reference_images: args.reference_images,
          duration: args.duration,
          aspect_ratio: args.aspect_ratio,
          resolution: args.resolution,
          generate_audio: args.generate_audio,
          ...(args.reference_audios ? { reference_audios: args.reference_audios } : {}),
          ...(args.callback_url ? { callback_url: args.callback_url } : {}),
        };
        return await submit(client, payload, args.wait_until_done, args.timeout_seconds);
      } catch (e) {
        return errJson(e);
      }
    },
  );

  server.tool(
    'pixverse_v7_video_reference',
    'Generate a 4–60s PixVerse V7 video transferring camera work, motion, or pacing from 1–5 MP4/MOV reference videos (plus optional reference images/audios).',
    {
      prompt: z.string().min(1).max(5000).describe('How to adapt the reference video motion/camera into the new scene (1–5000 chars).'),
      reference_videos: z
        .array(httpsUrl)
        .min(1)
        .max(5)
        .describe('1–5 public HTTPS MP4/MOV reference video URLs (combined length must be <= duration and <= 60s).'),
      reference_images: z.array(httpsUrl).min(1).max(30).optional().describe('Optional 1–30 reference image URLs.'),
      reference_audios: z.array(httpsUrl).min(1).max(5).optional().describe('Optional 1–5 reference audio URLs.'),
      ...common,
    },
    async (args) => {
      try {
        const payload: Record<string, unknown> = {
          model: resolveModel(args.model),
          prompt: args.prompt,
          reference_videos: args.reference_videos,
          duration: args.duration,
          aspect_ratio: args.aspect_ratio,
          resolution: args.resolution,
          generate_audio: args.generate_audio,
          ...(args.reference_images ? { reference_images: args.reference_images } : {}),
          ...(args.reference_audios ? { reference_audios: args.reference_audios } : {}),
          ...(args.callback_url ? { callback_url: args.callback_url } : {}),
        };
        return await submit(client, payload, args.wait_until_done, args.timeout_seconds);
      } catch (e) {
        return errJson(e);
      }
    },
  );

  server.tool(
    'pixverse_v7_get_task',
    'Check BeatAPI task status and retrieve the final MP4 URL and usage receipt by task_id (optional wait_until_done polling).',
    {
      task_id: z.string().min(1).describe('BeatAPI task ID returned when the task was created.'),
      wait_until_done: z.boolean().default(false),
      timeout_seconds: z.number().int().min(15).max(1800).default(900),
    },
    async (args) => {
      try {
        const task = args.wait_until_done
          ? await client.pollUntilDone(args.task_id, args.timeout_seconds)
          : await client.getTask(args.task_id);
        return okJson(summarize(task));
      } catch (e) {
        return errJson(e);
      }
    },
  );

  if (options?.localUploads !== false) {
    server.tool(
      'pixverse_v7_upload_file',
      'Upload a local PNG/JPEG/WebP image, MP4/MOV video, or MP3/WAV/AAC/M4A audio file to BeatAPI POST /v1/files and receive a public HTTPS URL.',
      { file_path: z.string().min(1).describe('Absolute or relative path to the local media file.') },
      async (args) => {
        try {
          return okJson(await client.uploadFile(args.file_path));
        } catch (e) {
          return errJson(e);
        }
      },
    );
  }

  server.tool(
    'pixverse_v7_pricing_and_specs',
    'Inspect PixVerse V7 API (pixverse-v7) contract rules, reference limits, billing formula, and live pricing links (5% off official list). Works without an API key.',
    {},
    async () => okJson(MODEL_SPECS),
  );

  server.tool(
    'pixverse_v7_estimate_billable_seconds',
    'Calculate exact PixVerse V7 billable seconds (duration + ceil(sum(reference_video_seconds))) offline with no API key, and optionally multiply by a custom live per-second rate.',
    {
      duration: z.number().int().min(4).max(60).default(5).describe('Output duration in whole seconds (4–60; default 5).'),
      resolution: resolutionEnum.describe('Output resolution: 480p, 720p, 1080p, or 2K (default 720p).'),
      reference_video_seconds: z
        .array(z.number().positive())
        .max(5)
        .default([])
        .describe('Optional durations (in seconds) of up to 5 reference videos; combined total must be <= duration and <= 60s.'),
      rate_per_second_usd: z
        .number()
        .positive()
        .optional()
        .describe('Optional custom per-second USD rate fetched from GET https://api.beatapi.io/v1/pricing or https://beatapi.io/pricing.'),
    },
    async (args) => {
      try {
        const rawRef = args.reference_video_seconds.reduce((acc, v) => acc + v, 0);
        if (rawRef > 60) {
          throw new BeatApiError(`Reference videos total ${rawRef}s, exceeding the 60s limit.`, 400, 'bad_request');
        }
        if (rawRef > args.duration) {
          throw new BeatApiError(
            `Reference videos total ${rawRef}s, longer than the requested ${args.duration}s duration.`,
            400,
            'bad_request',
          );
        }
        const refBilled = rawRef > 0 ? Math.ceil(rawRef) : 0;
        const billableSeconds = args.duration + refBilled;
        return okJson({
          model: DEFAULT_MODEL,
          resolution: args.resolution,
          output_seconds: args.duration,
          reference_video_raw_seconds: Number(rawRef.toFixed(3)),
          reference_video_billed_seconds: refBilled,
          billable_seconds: billableSeconds,
          ...(args.rate_per_second_usd !== undefined
            ? {
                custom_rate_per_second_usd: args.rate_per_second_usd,
                estimated_total_usd: Number((billableSeconds * args.rate_per_second_usd).toFixed(6)),
              }
            : {}),
          pricing_note: '5% off official list — see live pricing on docs & beatapi.io/pricing',
          live_pricing_url: PRICING_URL,
          live_pricing_api: LIVE_PRICING_API,
          docs_url: API_DOCS_URL,
        });
      } catch (e) {
        return errJson(e);
      }
    },
  );

  return server;
}
