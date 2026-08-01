/**
 * Image Compression Utility
 * Compresses images client-side to base64 data URLs.
 * - Resizes to max 1024px (maintains aspect ratio)
 * - Converts to JPEG at 0.7 quality
 * - White background for transparent PNGs
 */

export async function fileToCompressedDataUrl(
  file: File,
  maxSize: number = 1024,
  quality: number = 0.7
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error(`${file.name} is not an image`));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Calculate new dimensions (maintain aspect ratio)
        let { width, height } = img;
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        // Create canvas
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          reject(new Error("Canvas context not available"));
          return;
        }

        // White background (for transparent PNGs)
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);

        // Draw image
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to JPEG
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${file.name}`));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

/**
 * Get approximate size of a base64 data URL in KB
 */
export function getBase64Size(dataUrl: string): number {
  if (!dataUrl) return 0;
  // Remove header: "data:image/jpeg;base64,"
  const base64 = dataUrl.split(",")[1] || "";
  const bytes = (base64.length * 3) / 4;
  return Math.round(bytes / 1024);
}
