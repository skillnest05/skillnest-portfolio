export const MEDIA_OPENAPI_SPEC = {
  openapi: "3.1.0",
  info: {
    title: "SKILLNEST Flexible Media Storage API",
    version: "1.0.0",
    description:
      "Vercel Blob-backed REST API for uploading, classifying, querying, inspecting, and deleting project screen recordings (videos), photos/screenshots (images), and arbitrary files without bloating the Next.js bundle or hurting SEO.",
  },
  servers: [
    {
      url: "http://localhost:3000",
      description: "Local Next.js development server",
    },
    {
      url: "https://skillnest-beige.vercel.app",
      description: "Production Vercel deployment",
    },
  ],
  tags: [
    { name: "Media", description: "Upload, list, and delete photos, videos, and files" },
    { name: "Metadata", description: "Inspect individual Vercel Blob object metadata" },
    { name: "Client Upload", description: "Direct-to-Blob upload token handshake for large videos (>4.5 MB)" },
    { name: "Contract", description: "OpenAPI contract discovery" },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "Set MEDIA_API_KEY in Authorization: Bearer <token>",
      },
      ApiKeyAuth: {
        type: "apiKey",
        in: "header",
        name: "x-api-key",
        description: "Alternative header passing MEDIA_API_KEY directly",
      },
    },
    schemas: {
      MediaAsset: {
        type: "object",
        required: [
          "url",
          "downloadUrl",
          "pathname",
          "filename",
          "category",
          "size",
          "uploadedAt",
        ],
        properties: {
          url: { type: "string", format: "uri" },
          downloadUrl: { type: "string", format: "uri" },
          pathname: { type: "string", example: "media/video/nexusdesk/walkthrough.mp4" },
          filename: { type: "string", example: "walkthrough.mp4" },
          category: { type: "string", enum: ["image", "video", "file"] },
          projectSlug: { type: ["string", "null"], example: "nexusdesk" },
          contentType: { type: ["string", "null"], example: "video/mp4" },
          size: { type: "integer", example: 4281920 },
          uploadedAt: { type: "string", format: "date-time" },
          cacheControl: { type: "string" },
        },
      },
      ErrorResponse: {
        type: "object",
        required: ["error"],
        properties: {
          error: { type: "string" },
        },
      },
    },
  },
  paths: {
    "/api/media": {
      get: {
        tags: ["Media"],
        summary: "List media assets stored in Vercel Blob",
        parameters: [
          {
            name: "category",
            in: "query",
            required: false,
            schema: { type: "string", enum: ["all", "image", "video", "file"], default: "all" },
          },
          {
            name: "projectSlug",
            in: "query",
            required: false,
            schema: { type: "string" },
            description: "Filter assets scoped to a portfolio project (e.g., nexusdesk, mahasetu, apix)",
          },
          {
            name: "search",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
          {
            name: "limit",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1, maximum: 100, default: 50 },
          },
          {
            name: "cursor",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Paginated media assets",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean" },
                    count: { type: "integer" },
                    hasMore: { type: "boolean" },
                    cursor: { type: ["string", "null"] },
                    items: {
                      type: "array",
                      items: { $ref: "#/components/schemas/MediaAsset" },
                    },
                  },
                },
              },
            },
          },
          "503": {
            description: "Vercel Blob token not configured",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
          },
        },
      },
      post: {
        tags: ["Media"],
        summary: "Upload a photo, video recording, or arbitrary file to Vercel Blob",
        security: [{ BearerAuth: [] }, { ApiKeyAuth: [] }],
        parameters: [
          {
            name: "filename",
            in: "query",
            required: false,
            schema: { type: "string" },
            description: "Required when uploading raw binary body instead of multipart/form-data",
          },
          {
            name: "category",
            in: "query",
            required: false,
            schema: { type: "string", enum: ["auto", "image", "video", "file"], default: "auto" },
          },
          {
            name: "projectSlug",
            in: "query",
            required: false,
            schema: { type: "string", default: "general" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["file"],
                properties: {
                  file: { type: "string", format: "binary" },
                  category: { type: "string", enum: ["auto", "image", "video", "file"] },
                  projectSlug: { type: "string" },
                  filename: { type: "string" },
                  addRandomSuffix: { type: "string", enum: ["true", "false"] },
                },
              },
            },
            "application/octet-stream": {
              schema: { type: "string", format: "binary" },
            },
          },
        },
        responses: {
          "201": {
            description: "Uploaded to Vercel Blob CDN",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean" },
                    item: { $ref: "#/components/schemas/MediaAsset" },
                  },
                },
              },
            },
          },
          "400": { description: "Missing file or filename" },
          "401": { description: "Invalid or missing API key" },
          "503": { description: "Missing BLOB_READ_WRITE_TOKEN or MEDIA_API_KEY" },
        },
      },
      delete: {
        tags: ["Media"],
        summary: "Delete one or multiple blobs by URL or pathname",
        security: [{ BearerAuth: [] }, { ApiKeyAuth: [] }],
        parameters: [
          {
            name: "url",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  url: { type: "string" },
                  urls: { type: "array", items: { type: "string" } },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Deleted successfully" },
          "400": { description: "No URL or pathname supplied" },
          "401": { description: "Invalid or missing API key" },
        },
      },
    },
    "/api/media/item": {
      get: {
        tags: ["Metadata"],
        summary: "Inspect metadata of a single stored photo, video, or file",
        parameters: [
          {
            name: "url",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
          {
            name: "pathname",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Blob metadata",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean" },
                    item: { $ref: "#/components/schemas/MediaAsset" },
                  },
                },
              },
            },
          },
          "400": { description: "Missing url or pathname query parameter" },
          "404": { description: "Blob not found" },
        },
      },
    },
    "/api/media/client-upload": {
      post: {
        tags: ["Client Upload"],
        summary:
          "Vercel Blob direct client-upload token handshake (bypasses 4.5 MB serverless limit for large HD screen recordings)",
        security: [{ BearerAuth: [] }, { ApiKeyAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["type", "payload"],
                properties: {
                  type: { type: "string", enum: ["blob.generate-client-token", "blob.upload-completed"] },
                  payload: { type: "object" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Client upload token issued or upload completion acknowledged" },
          "401": { description: "Unauthorized token request" },
        },
      },
    },
    "/api/media/openapi.json": {
      get: {
        tags: ["Contract"],
        summary: "Retrieve the OpenAPI 3.1 JSON schema for the SKILLNEST Media API",
        responses: {
          "200": { description: "OpenAPI 3.1 JSON document" },
        },
      },
    },
  },
} as const;
