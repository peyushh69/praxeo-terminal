import React, { useState } from 'react';
import { X, Download, Share2, Copy, Check } from 'lucide-react';
import type { GeneratedShareImage } from '../utils/shareImage';

interface ShareImageModalProps {
  image: GeneratedShareImage | null;
  onClose: () => void;
}

export const ShareImageModal: React.FC<ShareImageModalProps> = ({ image, onClose }) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!image) return null;

  const showStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2600);
  };

  const handleDownloadJpeg = () => {
    const url = URL.createObjectURL(image.jpegBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = image.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus('JPEG downloaded');
  };

  const handleNativeShare = async () => {
    try {
      const file = new File([image.jpegBlob], image.filename, { type: 'image/jpeg' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          files: [file],
          title: image.title,
          text: image.subtitle || image.title,
        });
        showStatus('Shared JPEG photo');
        return;
      }
      // Graceful fallback when native file share is unavailable in desktop iframe
      handleDownloadJpeg();
      showStatus('High-quality JPEG saved — ready to share');
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      handleDownloadJpeg();
      showStatus('High-quality JPEG saved — ready to share');
    }
  };

  const handleCopyImage = async () => {
    try {
      const blobToCopy = image.pngBlob || image.jpegBlob;
      const mimeType = image.pngBlob ? 'image/png' : 'image/jpeg';
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ [mimeType]: blobToCopy })]);
        showStatus('Image copied to clipboard');
      } else {
        handleDownloadJpeg();
      }
    } catch {
      handleDownloadJpeg();
      showStatus('Saved JPEG (clipboard restricted)');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#111114] border border-[#27272a] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#1f1f24] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">{image.title}</h3>
            <div className="text-xs text-[#71717a] font-mono mt-0.5">
              High-Quality JPEG · {image.width} × {image.height}px
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#71717a] hover:text-white transition-colors cursor-pointer"
            aria-label="Close share preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crisp JPEG Preview */}
        <div className="p-4 sm:p-5 overflow-y-auto bg-[#09090b] flex-1 flex items-center justify-center">
          <img
            src={image.jpegDataUrl}
            alt={image.title}
            className="w-full h-auto max-h-[65vh] object-contain border border-[#232329] shadow-xl"
          />
        </div>

        {/* Action Bar */}
        <div className="px-5 py-3.5 border-t border-[#1f1f24] bg-[#111114] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#a1a1aa] min-h-[18px] flex items-center gap-1.5">
            {statusMsg ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#22c55e]" />
                <span className="text-[#f4f4f5]">{statusMsg}</span>
              </>
            ) : (
              <span className="text-[#71717a]">Ready to share on WhatsApp, X, Telegram, or save as JPEG</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyImage}
              className="px-3 py-1.5 text-xs font-medium border border-[#27272a] bg-[#09090b] text-[#d4d4d8] hover:text-white hover:border-[#3f3f46] transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Image</span>
            </button>

            <button
              onClick={handleDownloadJpeg}
              className="px-3 py-1.5 text-xs font-medium border border-[#27272a] bg-[#09090b] text-[#d4d4d8] hover:text-white hover:border-[#3f3f46] transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download JPEG</span>
            </button>

            <button
              onClick={handleNativeShare}
              className="px-4 py-1.5 text-xs font-semibold bg-[#f59e0b] hover:bg-[#fbbf24] text-black transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Photo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
