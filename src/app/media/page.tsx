"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import MaterialIcon from "@/components/ui/MaterialIcon";
import { upload } from "@vercel/blob/client";
import { projects } from "@/lib/data";
import {
  buildMediaPathname,
  type MediaAsset,
  type MediaCategory,
} from "@/lib/media-utils";

const DIRECT_UPLOAD_LIMIT_BYTES = 4 * 1024 * 1024; // Use Vercel Blob client upload above 4 MB

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function MediaVaultPage() {
  const [apiKey, setApiKey] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | MediaCategory>("all");
  const [uploadCategory, setUploadCategory] = useState<"auto" | MediaCategory>("auto");
  const [projectSlug, setProjectSlug] = useState<string>(projects[0]?.slug || "general");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [configured, setConfigured] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const loadAssets = useCallback(async (filter: "all" | MediaCategory) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/media?category=${filter}&graceful=1&limit=100`
      );
      const data = (await res.json()) as {
        configured?: boolean;
        items?: MediaAsset[];
        error?: string;
      };
      setConfigured(data.configured !== false);
      setItems(data.items ?? []);
    } catch {
      setErrorMessage("Could not load media catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = window.sessionStorage.getItem("skillnest_media_key");
    if (saved) setApiKey(saved);
  }, []);

  useEffect(() => {
    loadAssets(categoryFilter);
  }, [categoryFilter, loadAssets]);

  const handleApiKeyChange = (val: string) => {
    setApiKey(val);
    window.sessionStorage.setItem("skillnest_media_key", val);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!selectedFile) {
      setErrorMessage("Select a photo, screen recording, or file first.");
      return;
    }
    if (!apiKey.trim()) {
      setErrorMessage("Enter your MEDIA_API_KEY from .env.local.");
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      if (selectedFile.size <= DIRECT_UPLOAD_LIMIT_BYTES) {
        const form = new FormData();
        form.append("file", selectedFile);
        form.append("category", uploadCategory);
        form.append("projectSlug", projectSlug);

        const res = await fetch("/api/media", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey.trim()}` },
          body: form,
        });
        const data = (await res.json()) as { item?: MediaAsset; error?: string };
        if (!res.ok) {
          throw new Error(data.error || "Upload failed.");
        }
        setProgress(100);
        setStatusMessage(`Uploaded ${data.item?.filename ?? selectedFile.name}`);
      } else {
        const pathname = buildMediaPathname({
          filename: selectedFile.name,
          category: uploadCategory,
          contentType: selectedFile.type,
          projectSlug,
        });
        const blob = await upload(pathname, selectedFile, {
          access: "public",
          handleUploadUrl: "/api/media/client-upload",
          multipart: true,
          headers: { Authorization: `Bearer ${apiKey.trim()}` },
          onUploadProgress: ({ percentage }) => {
            setProgress(Math.round(percentage));
          },
        });
        setStatusMessage(`Uploaded HD file via client stream: ${blob.pathname}`);
      }

      setSelectedFile(null);
      await loadAssets(categoryFilter);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (url: string) => {
    setErrorMessage(null);
    if (!apiKey.trim()) {
      setErrorMessage("Enter MEDIA_API_KEY before deleting files.");
      return;
    }
    try {
      const res = await fetch("/api/media", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Delete failed.");
      setItems((prev) => prev.filter((item) => item.url !== url));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <main className="min-h-screen bg-surface py-12 px-4 sm:px-6 lg:px-12 text-on-surface">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-[0.22em] text-tertiary font-label uppercase">
              Vercel Blob API
            </span>
            <h1 className="text-2xl sm:text-3xl font-headline font-bold mt-1">
              SKILLNEST Flexible Media Vault
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
              Upload photos, screen recordings (.mp4/.webm), or arbitrary files directly to Vercel Blob CDN.
            </p>
          </div>
          <Link
            href="/#projects"
            className="neu-raised px-4 py-2.5 rounded-xl bg-surface text-xs sm:text-sm font-semibold text-tertiary hover:scale-[1.02] transition-transform inline-flex items-center gap-1.5"
          >
            <MaterialIcon name="arrow_back" className="text-base" />
            <span>Back to Portfolio</span>
          </Link>
        </div>

        {!configured && (
          <div className="neu-inset p-4 rounded-2xl bg-surface text-xs sm:text-sm text-on-surface-variant">
            <strong className="text-tertiary">Vercel Blob token required:</strong>{" "}
            Add <code className="font-mono">BLOB_READ_WRITE_TOKEN</code> inside{" "}
            <code className="font-mono">.env.local</code> (and Vercel Project Environment Variables) to enable live storage.
          </div>
        )}

        {/* Upload Card */}
        <form
          onSubmit={handleUpload}
          className="neu-raised p-5 sm:p-7 rounded-3xl bg-surface space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
                MEDIA_API_KEY
              </label>
              <input
                type="password"
                suppressHydrationWarning
                value={apiKey}
                onChange={(e) => handleApiKeyChange(e.target.value)}
                placeholder="Enter MEDIA_API_KEY"
                className="w-full h-11 px-3.5 rounded-xl bg-surface shadow-inner text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-tertiary"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
                Project Slot
              </label>
              <select
                suppressHydrationWarning
                value={projectSlug}
                onChange={(e) => setProjectSlug(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-surface shadow-inner text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-tertiary"
              >
                {projects.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.title} ({p.slug})
                  </option>
                ))}
                <option value="general">General / Unassigned</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
                Category Mode
              </label>
              <select
                suppressHydrationWarning
                value={uploadCategory}
                onChange={(e) =>
                  setUploadCategory(e.target.value as "auto" | MediaCategory)
                }
                className="w-full h-11 px-3.5 rounded-xl bg-surface shadow-inner text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-tertiary"
              >
                <option value="auto">Auto-detect (Recommended)</option>
                <option value="video">Video / Screen Recording</option>
                <option value="image">Photo / Screenshot</option>
                <option value="file">Document / Any File</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <input
              type="file"
              suppressHydrationWarning
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="flex-1 text-xs sm:text-sm file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-surface-container file:text-tertiary file:font-semibold hover:file:bg-tertiary-fixed cursor-pointer"
            />
            <button
              type="submit"
              suppressHydrationWarning
              disabled={uploading}
              className="neu-raised-fab px-6 py-3 rounded-xl bg-tertiary text-on-tertiary text-xs sm:text-sm font-semibold hover:bg-tertiary-container hover:text-on-tertiary-container transition-all cursor-pointer disabled:opacity-60"
            >
              {uploading ? `Uploading (${progress}%)` : "Upload to Vercel Blob"}
            </button>
          </div>

          {statusMessage && (
            <p className="text-xs text-emerald-600 font-medium">{statusMessage}</p>
          )}
          {errorMessage && (
            <p className="text-xs text-error font-medium">{errorMessage}</p>
          )}
        </form>

        {/* Filter Bar + Stored Assets */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-full neu-raised bg-surface">
              {(["all", "video", "image", "file"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  suppressHydrationWarning
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-all cursor-pointer ${
                    categoryFilter === cat
                      ? "neu-inset text-tertiary font-semibold"
                      : "text-on-surface-variant hover:text-tertiary"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <span className="text-xs font-mono text-on-surface-variant">
              {loading ? "Loading..." : `${items.length} assets stored`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {items.map((item) => (
              <div
                key={item.pathname}
                className="neu-raised p-4 rounded-2xl bg-surface flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-surface-container text-tertiary font-semibold">
                      {item.category} {item.projectSlug ? `• ${item.projectSlug}` : ""}
                    </span>
                    <span className="text-[11px] font-mono text-on-surface-variant">
                      {formatBytes(item.size)}
                    </span>
                  </div>

                  {item.category === "video" && (
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      src={item.url}
                      className="w-full aspect-video rounded-xl bg-on-surface object-contain"
                    />
                  )}
                  {item.category === "image" && (
                    <img
                      alt={item.filename}
                      src={item.url}
                      className="w-full h-40 rounded-xl object-cover bg-surface-container"
                    />
                  )}

                  <p className="text-xs font-mono text-on-surface truncate">
                    {item.pathname}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    suppressHydrationWarning
                    onClick={() => handleCopy(item.url)}
                    className="flex-1 neu-raised py-2 px-3 rounded-xl bg-surface text-xs font-semibold text-tertiary hover:scale-[1.02] transition-transform cursor-pointer"
                  >
                    {copiedUrl === item.url ? "Copied CDN URL!" : "Copy CDN URL"}
                  </button>
                  <button
                    type="button"
                    suppressHydrationWarning
                    onClick={() => handleDelete(item.url)}
                    className="neu-raised p-2 rounded-xl bg-surface text-error hover:scale-105 transition-transform cursor-pointer"
                    title="Delete blob"
                  >
                    <MaterialIcon name="delete" className="text-base" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
