'use client';

import { useState, useCallback } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import { Button } from '@/components/ui/button';
import { Check, X, RotateCcw } from 'lucide-react';

interface ImageCropperProps {
  imageSrc: string;
  onCropDone: (croppedBlob: Blob) => void;
  onCancel: () => void;
}

async function getCroppedImg(imageSrc: string, crop: Area): Promise<Blob> {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  await new Promise<void>((resolve) => {
    image.onload = () => resolve();
    image.src = imageSrc;
  });

  const canvas = document.createElement('canvas');
  const MAX_SIZE = 1080;
  const scale = Math.min(1, MAX_SIZE / Math.max(crop.width, crop.height));
  const outputWidth = Math.round(crop.width * scale);
  const outputHeight = Math.round(crop.height * scale);
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const ctx = canvas.getContext('2d')!;

  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    outputWidth,
    outputHeight
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.9);
  });
}

export function ImageCropper({ imageSrc, onCropDone, onCancel }: ImageCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const onCropComplete = useCallback((_: Area, croppedAreaPixels: Area) => {
    setCroppedArea(croppedAreaPixels);
  }, []);

  const handleConfirm = async () => {
    if (!croppedArea) return;
    setIsSaving(true);
    try {
      const blob = await getCroppedImg(imageSrc, croppedArea);
      onCropDone(blob);
    } catch {
      onCancel();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex flex-col">
      {/* Crop area */}
      <div className="relative flex-1">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          rotation={rotation}
          aspect={1}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onRotationChange={setRotation}
          onCropComplete={onCropComplete}
        />
      </div>

      {/* Controls */}
      <div className="bg-black/90 px-6 py-4 space-y-3">
        {/* Zoom slider */}
        <div className="flex items-center gap-3">
          <span className="text-white/60 text-xs w-8">확대</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-pink-500"
          />
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onCancel} className="text-white hover:text-white hover:bg-white/10">
            <X className="w-4 h-4 mr-1" />
            취소
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setRotation((r) => (r + 270) % 360)}
            className="text-white hover:text-white hover:bg-white/10"
          >
            <RotateCcw className="w-4 h-4 mr-1" />
            회전
          </Button>

          <Button size="sm" onClick={handleConfirm} disabled={isSaving} className="bg-pink-500 hover:bg-pink-600">
            <Check className="w-4 h-4 mr-1" />
            {isSaving ? '처리 중...' : '완료'}
          </Button>
        </div>
      </div>
    </div>
  );
}
