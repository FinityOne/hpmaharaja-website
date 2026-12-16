import {
  IMAGE_QUALITY,
  MAX_IMAGE_EDGE,
  type ReceiptImage,
} from "@/lib/receipts";

/**
 * Turns a picked file into an attachment the draft can carry.
 *
 * Browser-only, on purpose. The file is read with `FileReader`, drawn once
 * into a canvas no larger than `MAX_IMAGE_EDGE` on its longest edge, and read
 * back out as a JPEG data URL. Nothing is uploaded and no object URL is kept:
 * an `ObjectURL` would be a pointer into this one page's memory, which dies on
 * reload and cannot be serialised into the saved draft, whereas a data URL is
 * the image itself and survives both.
 *
 * The downscale is what makes attachments practical without storage behind
 * them. A 12-megapixel photo is ~4MB of base64; the same photo at 1600px is
 * usually a couple of hundred kilobytes, still far more detail than 180mm of
 * printed paper resolves.
 *
 * Transparency is flattened onto white rather than preserved — the attachment
 * is printed on a white sheet, and JPEG is a large saving over PNG for the
 * scans and photographs this tool actually receives.
 */
export async function readImageFile(file: File): Promise<ReceiptImage> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`${file.name} is not an image this browser can open`));
    el.src = dataUrl;
  });

  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  /* No 2D context is a real possibility on a locked-down or memory-starved
     browser. The full-size original is still a valid attachment — it just
     costs more storage — so fall back to it rather than losing the file. */
  if (!ctx) {
    return { id: newId(), src: dataUrl, caption: "", name: file.name };
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  return {
    id: newId(),
    src: canvas.toDataURL("image/jpeg", IMAGE_QUALITY),
    caption: "",
    name: file.name,
  };
}

function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}
