# Security and deployment

The included runtime is a loopback development/personal-workstation server. Authentication uses salted PBKDF2 password hashes, hashed session tokens in SQLite, HttpOnly SameSite cookies, origin checks, CSRF tokens and bounded JSON bodies. Cookies are Secure when served over HTTPS. Data mutations are owner-scoped, versioned and idempotent. Authentication requests are rate limited.

The local SQLite file and exported backups are not encrypted by this app. Store them on an appropriately protected device. Review the product's documented data retention and redaction behavior before importing sensitive files.

The source also bundles a fetch-handler worker around a D1-compatible database interface, but hosted deployment has not been provisioned or tested. A public service needs a real HTTPS deployment, secrets/session lifecycle review, backups, retention and account deletion policy, operator contact, email verification/password recovery as appropriate, durable rate limiting, observability and deployment-specific testing. This release includes no claim of production hosting or external security audit.

Report a suspected issue privately to the repository owner through the repository's configured security channel. Do not attach real user data or credentials to a public issue. No contact address is invented by this template.
