"use client";

import { useRef, useState } from "react";
import { ImagePlus, RotateCcw, X } from "lucide-react";
import { Alert } from "./alert";
import { Photo } from "./media";

interface ImageUploaderProps {
  /** Name of the hidden input that carries the compressed data URL. */
  name: string;
  /** Existing image to preview when editing. */
  initialImageUrl?: string | null;
  /** Extra hidden field so the server can keep an existing image when no new file is chosen. */
  existingFieldName?: string;
  required?: boolean;
  aspect?: "product" | "portrait";
  label?: string;
  hint?: string;
  /** Alt text for the preview. */
  previewAlt?: string;
}

const MAX_INPUT_BYTES = 8 * 1024 * 1024;
const MAX_EDGE = 1000;
const JPEG_QUALITY = 0.82;

function compressImage(file: File, maxEdge: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => {
      try {
        const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
        const width = Math.max(1, Math.round(image.naturalWidth * scale));
        const height = Math.max(1, Math.round(image.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Your browser could not process that image."));
          return;
        }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
      } catch {
        reject(new Error("We couldn’t prepare that photo. Please try a different image."));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("That file doesn’t look like a readable image."));
    };
    image.src = objectUrl;
  });
}

export function ImageUploader({
  name,
  initialImageUrl = null,
  existingFieldName,
  required = false,
  aspect = "product",
  label = "Photo",
  hint = "JPG, PNG or WebP. Large photos are resized automatically in your browser.",
  previewAlt = "Selected image preview",
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(initialImageUrl);
  const [dataUrl, setDataUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file: File | undefined) {
    setError("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please choose a JPG, PNG or WebP photo.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError("That photo is larger than 8 MB. Please choose a smaller one.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setBusy(true);
    try {
      const compressed = await compressImage(file, MAX_EDGE);
      if (compressed.length > 2_200_000) {
        setError("That photo is still too large after resizing. Please choose a smaller image.");
        if (inputRef.current) inputRef.current.value = "";
        return;
      }
      setDataUrl(compressed);
      setPreview(compressed);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn’t read that photo. Please try another.");
      if (inputRef.current) inputRef.current.value = "";
    } finally {
      setBusy(false);
    }
  }

  function clearSelection() {
    setDataUrl("");
    setPreview(initialImageUrl);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  const aspectClass = aspect === "product" ? "aspect-[4/5] w-36" : "aspect-square w-36";
  const fieldId = `${name}-file`;

  return (
    <div>
      <p className="label">{label}</p>
      <input type="hidden" name={name} value={dataUrl} />
      {existingFieldName ? (
        <input type="hidden" name={existingFieldName} value={initialImageUrl ?? ""} />
      ) : null}

      <div className="mt-1 flex flex-wrap items-start gap-4">
        <div
          className={`relative shrink-0 overflow-hidden rounded-2xl border border-dashed border-ink/20 bg-parchment ${aspectClass}`}
        >
          {preview ? (
            <Photo src={preview} alt={previewAlt} width={300} height={375} className="h-full w-full object-cover" />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-center text-xs font-medium text-muted">
              <span>
                <ImagePlus size={22} aria-hidden="true" className="mx-auto mb-1.5 text-terracotta" />
                No photo yet
              </span>
            </span>
          )}
          {busy ? (
            <span className="absolute inset-0 grid place-items-center bg-ink/55 text-xs font-semibold text-cream">
              <span>
                <span
                  className="mx-auto mb-1.5 block h-4 w-4 animate-spin rounded-full border-2 border-cream border-t-transparent"
                  aria-hidden="true"
                />
                Preparing…
              </span>
            </span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <label htmlFor={fieldId} className="btn btn-soft btn-sm cursor-pointer">
              <ImagePlus size={15} aria-hidden="true" />
              {preview ? "Change Photo" : "Choose Photo"}
            </label>
            <input
              ref={inputRef}
              id={fieldId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required={required && !dataUrl && !initialImageUrl}
              disabled={busy}
              onChange={(event) => void handleFile(event.target.files?.[0])}
              className="sr-only"
            />
            {dataUrl ? (
              <button type="button" onClick={clearSelection} className="btn btn-ghost btn-sm">
                <RotateCcw size={14} aria-hidden="true" />
                Undo
              </button>
            ) : null}
            {preview && !required ? (
              <button
                type="button"
                onClick={clearSelection}
                className="btn btn-ghost btn-sm"
                aria-label={`Remove ${label.toLowerCase()}`}
              >
                <X size={14} aria-hidden="true" />
                Remove
              </button>
            ) : null}
          </div>
          <p className="text-xs leading-relaxed text-muted">{hint}</p>
          {preview ? (
            <p className="text-xs font-medium text-forest-dark">
              {dataUrl ? "New photo ready — it will upload when you save." : "Current photo will be kept unless you choose a new one."}
            </p>
          ) : null}
          {error ? (
            <div aria-live="polite">
              <Alert tone="error">{error}</Alert>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
