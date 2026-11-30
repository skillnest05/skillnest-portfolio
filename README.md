# SKILLNEST — Developer Portfolio

Full-stack developer portfolio for **Dheeraj Tolani** built with Next.js 16 (App Router), React 19, TypeScript, and Tailwind CSS v4.

## Key Features

- **Interactive 3D Hero Showcase:** Interactive particle-mesh topology with cursor attraction, drag-to-orbit inertia, and shockwave pulse feedback.
- **Project Carousel & Live Demo Video Streaming:** 3D carousel displaying live deployed projects backed by Vercel Blob screenshots and on-demand HD walkthrough recordings via `/api/media`.
- **Flexible Media Storage API:** Authenticated upload (`POST /api/media`), large direct browser uploads (`POST /api/media/client-upload`), query/filter listing (`GET /api/media`), metadata inspection (`GET /api/media/item`), deletion (`DELETE /api/media`), and OpenAPI 3.1 schema (`GET /api/media/openapi.json`).
- **Contact Form (`POST /api/contact`):** Zod validation, honeypot spam protection, origin validation, rate limiting, and HTML-escaped email delivery via Resend.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Required Environment Variables

| Variable | Purpose |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob storage token for screenshots and demo recordings |
| `MEDIA_API_KEY` | Bearer / `x-api-key` secret protecting media uploads and deletions |
| `RESEND_API_KEY` | Resend API key for contact form email delivery |
| `CONTACT_TO_EMAIL` | Destination email address for contact inquiries |
