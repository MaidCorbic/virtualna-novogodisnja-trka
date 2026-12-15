const CERTIFICATE_WIDTH = 1536;
const CERTIFICATE_HEIGHT = 1024;

// The source artwork contains a few stray glyphs immediately below the
// "ZA UČEŠĆE" ribbon. Replace only that small white area by interpolating
// its clean top and bottom edge pixels, preserving the rest of the artwork.
const ARTIFACT_PATCH = Object.freeze({
  x: 680,
  y: 623,
  width: 130,
  height: 15
});

export function createCleanCertificateCanvas(sourceImage) {
  if (!sourceImage || !sourceImage.naturalWidth || !sourceImage.naturalHeight) {
    throw new Error("Predložak diplome nije učitan.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = sourceImage.naturalWidth;
  canvas.height = sourceImage.naturalHeight;

  const context = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  if (!context) throw new Error("Nije moguće pripremiti predložak diplome.");

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(sourceImage, 0, 0, canvas.width, canvas.height);

  const scaleX = canvas.width / CERTIFICATE_WIDTH;
  const scaleY = canvas.height / CERTIFICATE_HEIGHT;
  const x = Math.round(ARTIFACT_PATCH.x * scaleX);
  const y = Math.round(ARTIFACT_PATCH.y * scaleY);
  const width = Math.max(1, Math.round(ARTIFACT_PATCH.width * scaleX));
  const height = Math.max(2, Math.round(ARTIFACT_PATCH.height * scaleY));

  if (x >= 0 && y >= 0 && x + width <= canvas.width && y + height <= canvas.height) {
    const patch = context.getImageData(x, y, width, height);
    const pixels = patch.data;

    for (let column = 0; column < width; column += 1) {
      const top = column * 4;
      const bottom = ((height - 1) * width + column) * 4;

      for (let row = 0; row < height; row += 1) {
        const t = row / (height - 1);
        const offset = (row * width + column) * 4;
        for (let channel = 0; channel < 3; channel += 1) {
          pixels[offset + channel] = Math.round(
            pixels[top + channel] * (1 - t) + pixels[bottom + channel] * t
          );
        }
        pixels[offset + 3] = 255;
      }
    }

    context.putImageData(patch, x, y);
  }

  return canvas;
}

function cleanCertificateImageElement(image) {
  if (image.dataset.certificateArtifactCleaned === "true") return;

  const clean = () => {
    if (!image.isConnected || image.dataset.certificateArtifactCleaned === "true" ||
        !image.naturalWidth || !image.naturalHeight) return;

    try {
      const canvas = createCleanCertificateCanvas(image);
      const cleanedImage = canvas.toDataURL("image/png");

      // The source image is replaced asynchronously. Mark it clean only after
      // the replacement PNG has loaded so UI and browser tests never read the
      // original, uncorrected pixels during the transition.
      image.dataset.certificateArtifactCleaned = "pending";
      image.addEventListener("load", () => {
        if (image.dataset.certificateArtifactCleaned === "pending") {
          image.dataset.certificateArtifactCleaned = "true";
        }
      }, { once: true });
      image.addEventListener("error", () => {
        image.dataset.certificateArtifactCleaned = "error";
      }, { once: true });
      image.src = cleanedImage;
    } catch (error) {
      console.warn("Sitni artefakt na predlošku diplome nije uklonjen.", error);
    }
  };

  if (image.complete && image.naturalWidth > 0) clean();
  else image.addEventListener("load", clean, { once: true });
}

// Also clean every public-page preview that uses the shared diploma artwork.
document.querySelectorAll('img[src*="assets/diploma.png"]').forEach(cleanCertificateImageElement);
