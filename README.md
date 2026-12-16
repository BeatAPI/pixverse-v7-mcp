<p align="center">
  <a href="https://docs.beatapi.io/api-reference/video-api/pixverse-v7">
    <img src="assets/banner.svg" alt="PixVerse V7 API MCP Server by BeatAPI" width="100%" />
  </a>
</p>

# PixVerse V7 API MCP Server — `@beatapi/pixverse-v7-mcp`

[![CI](https://github.com/BeatAPI/pixverse-v7-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/BeatAPI/pixverse-v7-mcp/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@beatapi/pixverse-v7-mcp?style=flat-square&color=f97316)](https://www.npmjs.com/package/@beatapi/pixverse-v7-mcp)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.BeatAPI%2Fpixverse--v7--mcp-38bdf8?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.BeatAPI/pixverse-v7-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

**[PixVerse V7 API Reference](https://docs.beatapi.io/api-reference/video-api/pixverse-v7) ([中文文档](https://docs.beatapi.io/zh/api-reference/video-api/pixverse-v7)) · [Hosted MCP](https://beatapi.io/mcp) · [Live Pricing](https://beatapi.io/pricing) · [Get API Key](https://beatapi.io/dashboard/apikeys) · [API Starter Kit](https://github.com/BeatAPI/pixverse-v7-api) · [ComfyUI Nodes](https://github.com/BeatAPI/pixverse-v7-comfyui) · [n8n Node](https://github.com/BeatAPI/n8n-nodes-pixverse-v7)**

**PixVerse V7 API** official Model Context Protocol (MCP) server by BeatAPI (`@beatapi/pixverse-v7-mcp` · `io.github.BeatAPI/pixverse-v7-mcp`) for Claude Desktop, Cursor, Windsurf, Claude Code, and any MCP-compatible AI agent.

- **Reference-Driven Multimodal Generation (`pixverse-v7`):** Create **4–60 second** videos with synchronized sound (`generate_audio: true`) at **`480p`**, **`720p`**, **`1080p`**, or **`2K`** across **7 aspect ratios** (`16:9`, `9:16`, `1:1`, `4:3`, `3:4`, `3:2`, `2:3`).
- **Up to 30 Images + 5 Videos + 5 Audio Clips:** Every request requires at least one reference (`reference_images`, `reference_videos`, or `reference_audios`). No text-only video and no first/last frame `images` field.
- **5% Off Official List Pricing:** See live per-second rates on [docs.beatapi.io/api-reference/video-api/pixverse-v7](https://docs.beatapi.io/api-reference/video-api/pixverse-v7) & [beatapi.io/pricing](https://beatapi.io/pricing). Billed seconds equal `duration + ceil(sum(reference_video_seconds))`; reference images, reference audio, and synced soundtrack add no extra seconds. Failed tasks are **100% automatically refunded**.

## Option 1 — Zero-Install Hosted MCP (Recommended)

Connect directly to BeatAPI's hosted Streamable HTTP MCP endpoint at [`https://beatapi.io/mcp`](https://beatapi.io/mcp) with your Bearer key from [beatapi.io/dashboard/apikeys](https://beatapi.io/dashboard/apikeys):

```json
{
  "mcpServers": {
    "beatapi": {
      "url": "https://beatapi.io/mcp",
      "headers": {
        "Authorization": "Bearer sk-your-beatapi-key"
      }
    }
  }
}
```

## Option 2 — Local stdio via `npx` (Claude Desktop / Cursor / Windsurf)

```json
{
  "mcpServers": {
    "pixverse-v7": {
      "command": "npx",
      "args": ["-y", "@beatapi/pixverse-v7-mcp"],
      "env": {
        "BEATAPI_API_KEY": "sk-your-beatapi-key"
      }
    }
  }
}
```

## Option 3 — Self-Hosted Docker / Streamable HTTP

```bash
docker build -t beatapi-pixverse-v7-mcp .
docker run -d -p 8000:8000 -e MCP_TRANSPORT=http beatapi-pixverse-v7-mcp
curl http://127.0.0.1:8000/health
```

Pass `Authorization: Bearer <BEATAPI_API_KEY>` (or `x-api-key`) on `POST http://127.0.0.1:8000/mcp`.

## Included MCP Tools & Resources

| Tool / Resource | Requires API Key | Description |
| --- | :---: | --- |
| `pixverse_v7_generate_video` | Yes | Full reference-driven generator (`reference_images` 1–30, `reference_videos` 1–5, `reference_audios` 1–5; at least one required). |
| `pixverse_v7_image_to_video` | Yes | Generate a 4–60s video from 1–30 `reference_images` and optional `reference_audios`. |
| `pixverse_v7_video_reference` | Yes | Transfer camera work and motion from 1–5 MP4/MOV `reference_videos` (plus optional images/audio). |
| `pixverse_v7_get_task` | Yes | Check BeatAPI task status or poll until terminal MP4 URL & usage receipt. |
| `pixverse_v7_upload_file` | Yes (stdio) | Upload a local PNG/JPEG/WebP, MP4/MOV, or MP3/WAV/AAC/M4A file via `POST /v1/files`. |
| `pixverse_v7_pricing_and_specs` | **No** | Inspect full PixVerse V7 contract rules, limits, billing formula, and live pricing links. |
| `pixverse_v7_estimate_billable_seconds` | **No** | Compute `duration + ceil(sum(reference_video_seconds))` offline with optional live custom rate. |
| `pixverse-v7://specs` (Resource) | **No** | Machine-readable JSON contract for PixVerse V7 on BeatAPI. |

## Related BeatAPI Projects

- **PixVerse V7 API Reference:** [docs.beatapi.io/api-reference/video-api/pixverse-v7](https://docs.beatapi.io/api-reference/video-api/pixverse-v7) · [中文文档](https://docs.beatapi.io/zh/api-reference/video-api/pixverse-v7)
- **Live Pricing:** [beatapi.io/pricing](https://beatapi.io/pricing) · **Hosted MCP:** [beatapi.io/mcp](https://beatapi.io/mcp)
- **API Starter Kit (Python / Node / TS / cURL):** [BeatAPI/pixverse-v7-api](https://github.com/BeatAPI/pixverse-v7-api)
- **ComfyUI Custom Nodes:** [BeatAPI/pixverse-v7-comfyui](https://github.com/BeatAPI/pixverse-v7-comfyui)
- **n8n Community Node:** [BeatAPI/n8n-nodes-pixverse-v7](https://github.com/BeatAPI/n8n-nodes-pixverse-v7)

## License

MIT — see [LICENSE](LICENSE).
