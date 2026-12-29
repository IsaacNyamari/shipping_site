/* Vercel Functions reject request bodies over 4.5 MB, so large photos are scaled down before upload. */
const LIMIT = 4 * 1024 * 1024;
const MAX_WIDTH = 2400; // the widest size the server generates

export async function shrinkImage(file: File): Promise<File> {
  if (file.size <= LIMIT) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.9, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', quality));
    /* Browsers that cannot write WebP return PNG instead, which keeps transparency. */
    if (blob && blob.size <= LIMIT) {
      const extension = blob.type === 'image/webp' ? 'webp' : 'png';
      return new File([blob], file.name.replace(/\.[^.]*$/, '') + `.${extension}`, { type: blob.type });
    }
  }
  throw new Error('This image is too large to upload. Save a smaller copy and try again.');
}
