# Security policy

## Supported versions

Security fixes apply to the latest state of the default branch (`main`) and the newest published release (if applicable).

## Report a vulnerability

**Do not** report security vulnerabilities through public GitHub issues.

Report vulnerabilities privately through either of the following channels:

1. **[GitHub Security Advisories](https://github.com/skoqaq/passless/security/advisories/new)** (preferred)
2. Email `security-notice@corp.sko.pm`

Include a description of the issue, reproduction steps, and affected versions or configurations. You receive an initial acknowledgment within 72 hours.

## Security best practices

- Never commit `KEY`, `PASSWORD`, `RECAPTCHA`, `RECAPTCHAPUB`, or populated `config.default.json` credentials.
- Generate `KEY` with high entropy (for example, `openssl rand -base64 32`) and store all secrets only in Cloudflare Worker environment settings.
- Decryption runs inside the Worker before returning data to the browser; this is not end-to-end encryption.
