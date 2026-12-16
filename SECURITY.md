# Security Policy

## Protecting Your BeatAPI API Key

- Never hardcode `BEATAPI_API_KEY` inside MCP configs committed to git or container images.
- Pass `BEATAPI_API_KEY` via environment variables (stdio) or `Authorization: Bearer <key>` (HTTP).
- Rotate compromised keys immediately at [beatapi.io/dashboard/apikeys](https://beatapi.io/dashboard/apikeys).

## Reporting a Vulnerability

If you discover a security vulnerability in **BeatAPI/pixverse-v7-mcp**, please email **security@beatapi.io** with reproduction steps rather than opening a public issue. We acknowledge reports within 48 hours.
