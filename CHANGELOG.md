# Changelog

## 1.0.0 — 2026-12-16

- Initial release of `@beatapi/pixverse-v7-mcp` (`io.github.BeatAPI/pixverse-v7-mcp`) supporting both `stdio` and Streamable HTTP transports (`--http` / `MCP_TRANSPORT=http`).
- Added PixVerse V7 tools (`pixverse_v7_generate_video`, `pixverse_v7_image_to_video`, `pixverse_v7_video_reference`, `pixverse_v7_get_task`, `pixverse_v7_upload_file`, `pixverse_v7_pricing_and_specs`, `pixverse_v7_estimate_billable_seconds`).
- Included non-root `Dockerfile` with `/health`, `server.json`, `glama.json`, `smithery.yaml`, and GitHub Actions workflows for CI, npm provenance publishing, and Official MCP Registry publishing.
