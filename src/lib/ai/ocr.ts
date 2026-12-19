import { createWorker } from "tesseract.js";

export interface OcrMeterResult {
  rawText: string;
  detectedNumber: number | null;
  confidence: number;
}

/**
 * Generates a realistic high-contrast digital electricity/water meter image
 * on an HTML Canvas so users and lecturers can test real Tesseract.js OCR immediately.
 */
export function generateSampleMeterImage(readingValue: number, label = "kWh"): Promise<File> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = 520;
    canvas.height = 180;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas not available"));
      return;
    }

    // Meter housing background
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    // Header label
    ctx.fillStyle = "#475569";
    ctx.font = "bold 16px monospace";
    ctx.fillText(`DIGITAL METER (${label})`, 28, 38);

    // LCD display window (high contrast black on light green/white for high OCR accuracy)
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(28, 52, 464, 96);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 52, 464, 96);

    const padded = String(Math.round(readingValue)).padStart(5, "0");
    ctx.fillStyle = "#000000";
    ctx.font = "bold 68px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(padded, canvas.width / 2, 102);

    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Không thể tạo ảnh mẫu."));
        return;
      }
      resolve(new File([blob], `dong_ho_${label}_${padded}.png`, { type: "image/png" }));
    }, "image/png");
  });
}

/**
 * Runs real Tesseract.js OCR in the browser on an uploaded meter photo.
 */
export async function recognizeMeterFromImage(
  file: File,
  onProgress?: (pct: number) => void
): Promise<OcrMeterResult> {
  const worker = await createWorker("eng", 1, {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number" && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });

  try {
    await worker.setParameters({
      tessedit_char_whitelist: "0123456789.",
    });
    const { data } = await worker.recognize(file);
    const rawText = data.text.trim();
    const matches = rawText.match(/\d{2,6}/g);
    let detectedNumber: number | null = null;
    if (matches && matches.length > 0) {
      // Pick the longest numeric token (most likely the main counter)
      const best = matches.sort((a, b) => b.length - a.length)[0];
      detectedNumber = parseInt(best, 10);
    }
    return {
      rawText,
      detectedNumber,
      confidence: Math.round(data.confidence ?? 0),
    };
  } finally {
    await worker.terminate();
  }
}
