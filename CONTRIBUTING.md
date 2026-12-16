# Contributing to BeatAPI/pixverse-v7-mcp

Thank you for contributing to **BeatAPI/pixverse-v7-mcp**!

1. Align all tool inputs and payloads with [PixVerse V7 API Reference](https://docs.beatapi.io/api-reference/video-api/pixverse-v7).
2. Enforce PixVerse V7's reference-driven contract (at least one of `reference_images`, `reference_videos`, or `reference_audios`; `duration` 4–60s; 7 explicit aspect ratios; `480p`/`720p`/`1080p`/`2K`).
3. Keep `Dockerfile` non-root (`USER node`) and `/health` responsive for Glama & container smoke checks.
4. Run `npm test` before opening a pull request.
