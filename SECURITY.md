# Security Policy

This project processes invoice PDFs and can call third-party LLM APIs.

Do not commit or upload:

- API keys or `.env` files
- Files under `backend/config/`
- Real invoices, tax IDs, personal information, or company financial data
- Logs that contain invoice paths, parsed invoice content, or API responses

When using LLM parsing, invoice content may be sent to the configured LLM
provider. Review the provider's data and privacy terms before processing
sensitive invoices.

If you find a security issue, please report it privately to the repository
maintainer instead of opening a public issue with sensitive details.
