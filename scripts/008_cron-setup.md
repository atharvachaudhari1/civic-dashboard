# Background Classification Cron

This project exposes a secure endpoint to classify uncategorized reports:

- Endpoint: `POST /api/cron/classify`
- Auth: provide `Authorization: Bearer $CRON_SECRET` (set `CRON_SECRET` in Project Settings)

What it does:
- Fetches up to 50 recent reports where `category` is NULL
- remove Deep Infra reference; document free providers: uses heuristics, and if an AI key is present (XAI_API_KEY or GROQ_API_KEY), it may use the AI SDK fallback
- Updates `reports.category` with the predicted label

To automate:
- Configure a Vercel Cron job to call `/api/cron/classify` every 5 minutes
- Add a request header: `Authorization: Bearer $CRON_SECRET`
