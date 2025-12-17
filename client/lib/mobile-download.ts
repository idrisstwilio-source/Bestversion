/**
 * Mobile-optimized download utility
 * Handles different download mechanisms for iOS, Android, and desktop
 */

export async function downloadFile(
  blob: Blob,
  filename: string,
): Promise<void> {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);

  if (isIOS) {
    // iOS: Use Share API if available, otherwise fallback
    await downloadFileIOS(blob, filename);
  } else if (isAndroid) {
    // Android: Standard download works well
    downloadFileStandard(blob, filename);
  } else {
    // Desktop: Standard download
    downloadFileStandard(blob, filename);
  }
}

/**
 * iOS-specific download handling
 */
async function downloadFileIOS(blob: Blob, filename: string): Promise<void> {
  // Try to use Share API first (iOS 13+)
  if (navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: blob.type });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Télécharger",
          text: `Télécharger ${filename}`,
        });
        return;
      }
    } catch (error) {
      console.log("Share API failed, falling back to standard download");
    }
  }

  // Fallback for iOS: Create a download link
  downloadFileStandard(blob, filename);
}

/**
 * Standard download mechanism (works on most platforms)
 */
function downloadFileStandard(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);

  // Create a temporary link element
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;

  // For iOS Safari, we need to append to body and use click()
  document.body.appendChild(link);

  try {
    link.click();
  } catch (error) {
    // Fallback: Use window.open for iOS
    window.open(url, "_blank");
  }

  // Cleanup
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Get the appropriate MIME type for the blob
 */
export function getMimeType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase();

  const mimeTypes: Record<string, string> = {
    zip: "application/zip",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    pdf: "application/pdf",
    txt: "text/plain",
    json: "application/json",
    csv: "text/csv",
  };

  return mimeTypes[ext || ""] || "application/octet-stream";
}

/**
 * Check if the device can download files
 */
export function canDownload(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof URL !== "undefined" &&
    typeof Blob !== "undefined"
  );
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}
