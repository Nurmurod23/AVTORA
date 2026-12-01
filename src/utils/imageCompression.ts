/**
 * Client-side automatic image compression using HTML5 Canvas.
 * Resizes large smartphone photos to max 1600px width/height and compresses to WebP/JPEG
 * to keep uploads fast over mobile networks in Uzbekistan.
 */
export async function compressImageFile(file: File, maxDimension = 1200, quality = 0.78): Promise<{
  dataUrl: string;
  blob: Blob;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Rasmni o'qib bo'lmadi"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Rasm formati qo'llab-quvvatlanmaydi"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas konteksti topilmadi'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const mimeType = 'image/jpeg';
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Rasmni siqishda xatolik'));
              return;
            }
            const dataUrl = canvas.toDataURL(mimeType, quality);
            resolve({ dataUrl, blob });
          },
          mimeType,
          quality
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
