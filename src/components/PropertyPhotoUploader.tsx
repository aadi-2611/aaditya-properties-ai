import { ChangeEvent, useEffect, useId, useRef } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';

export interface SelectedPhotoItem {
  id: string;
  file: File;
  previewUrl: string;
}

interface PropertyPhotoUploaderProps {
  photos: SelectedPhotoItem[];
  onChangePhotos: (next: SelectedPhotoItem[]) => void;
  onError: (message: string) => void;
  isUploading: boolean;
  disabled?: boolean;
  maxPhotos?: number;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function PropertyPhotoUploader({
  photos,
  onChangePhotos,
  onError,
  isUploading,
  disabled = false,
  maxPhotos = 8,
}: PropertyPhotoUploaderProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photosRef = useRef<SelectedPhotoItem[]>(photos);
  photosRef.current = photos;

  useEffect(() => {
    return () => {
      photosRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    onError('');
    const incoming = Array.from(fileList);
    const nextItems: SelectedPhotoItem[] = [...photos];

    for (const file of incoming) {
      if (nextItems.length >= maxPhotos) {
        onError(`You can upload up to ${maxPhotos} photos per property.`);
        break;
      }
      if (!file.type.startsWith('image/')) {
        onError(`"${file.name}" is not a valid image file.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        onError(`"${file.name}" is larger than 10 MB. Please pick a smaller photo.`);
        continue;
      }

      nextItems.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    onChangePhotos(nextItems);
    e.target.value = '';
  };

  const handleRemovePhoto = (id: string) => {
    const target = photos.find((p) => p.id === id);
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChangePhotos(photos.filter((p) => p.id !== id));
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700">
          Property Photos (Gallery Upload)
        </label>
        <span className="text-[11px] text-slate-500 tabular-nums">
          {photos.length}/{maxPhotos} selected
        </span>
      </div>

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/*"
        multiple
        disabled={disabled || isUploading}
        onChange={handleFileChange}
        className="sr-only"
      />

      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <p className="font-semibold text-[#0F172A]">
              Upload photos directly from your phone or computer
            </p>
            <p className="text-slate-500 mt-0.5">
              JPG, PNG, or WEBP up to 10 MB each. First photo becomes the cover image.
            </p>
          </div>

          <button
            type="button"
            disabled={disabled || isUploading || photos.length >= maxPhotos}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-55 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
            <span>Choose Photos from Gallery</span>
          </button>
        </div>

        {/* Uploading Spinner State */}
        {isUploading && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex items-center gap-2.5 p-3 rounded-lg bg-[#0F172A]/5 border border-[#0F172A]/15 text-xs font-semibold text-[#0F172A]"
          >
            <Loader2 className="w-4 h-4 text-[#D97706] animate-spin shrink-0" />
            <span>Uploading photos...</span>
          </div>
        )}

        {/* Live Image Thumbnail Previews */}
        {photos.length > 0 && (
          <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 gap-3">
            {photos.map((photo, index) => (
              <div
                key={photo.id}
                className="relative group aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100"
              >
                <img
                  src={photo.previewUrl}
                  alt={`Property preview ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                {index === 0 && (
                  <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#0F172A]/85 text-[10px] font-semibold text-white">
                    Cover
                  </span>
                )}
                {!isUploading && (
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(photo.id)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#0F172A]/80 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
