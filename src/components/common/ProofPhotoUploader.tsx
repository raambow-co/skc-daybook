import React, { useRef, useState } from 'react';
import { Camera, Upload, X, CheckCircle2, Loader2 } from 'lucide-react';
import { compressImageFile } from '@/utils/imageCompress';

interface ProofPhotoUploaderProps {
  value: string | undefined;
  onChange: (dataUrl: string | undefined) => void;
  label?: string;
}

export const ProofPhotoUploader: React.FC<ProofPhotoUploaderProps> = ({
  value,
  onChange,
  label = 'Proof Photo / Bill / Cash Photo (Optional)',
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setIsProcessing(true);
    try {
      const compressed = await compressImageFile(file);
      onChange(compressed);
    } catch {
      setError('Could not process image. Please try another photo.');
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-slate-800">{label}</label>
        {value && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
            <CheckCircle2 className="h-3 w-3" />
            Photo Attached
          </span>
        )}
      </div>

      {/* Hidden inputs: rear camera capture & gallery picker */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2">
          <img
            src={value}
            alt="Transaction proof preview"
            className="h-14 w-14 rounded-lg object-cover border border-slate-200 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-800 truncate">
              Proof image ready
            </p>
            <p className="text-[10px] text-slate-500">
              Saved with this transaction for Admin verification
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" />
            <span>Remove</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/70 hover:bg-blue-100/80 px-3 py-2.5 text-xs font-bold text-blue-900 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isProcessing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4 text-blue-700" />
            )}
            <span>Take Photo</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => galleryInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-white hover:bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Upload className="h-4 w-4 text-slate-600" />
            <span>Upload File</span>
          </button>
        </div>
      )}

      {error && (
        <p className="text-[11px] font-semibold text-rose-600">{error}</p>
      )}
    </div>
  );
};
