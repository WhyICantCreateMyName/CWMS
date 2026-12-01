"use client";

import { useState } from "react";

interface ImageUploadProps {
  id: string;
  onFileChange: (file: File | null) => void;
  src?: string | null;
  placehodler?: string;
  disabled?: boolean;
  className?: string;
}

export default function ({ id, onFileChange, src, placehodler, className, disabled = false }: ImageUploadProps) {
  const [image, setImage] = useState<string | null>(src || null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const file = e.target.files?.[0];
    if (file) {
      const imageUrl = URL.createObjectURL(file);
      setImage(imageUrl);
      onFileChange(file);
    } else {
      setImage(null);
      onFileChange(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    if (disabled) return;
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      const imageUrl = URL.createObjectURL(file);
      setImage(imageUrl);
      onFileChange(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    if (disabled) return;
    e.preventDefault();
  };

  return (
    <label
      className={`h-36 border-2 border-gray-300 rounded-lg flex items-center justify-center overflow-hidden relative ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
        } ${image ? 'w-fit' : 'w-48 border-dashed'} max-w-xs ${className}`}
      htmlFor={disabled ? undefined : id}
      onDrop={disabled ? undefined : handleDrop}
      onDragOver={disabled ? undefined : handleDragOver}
    >
      {!image && (
        <div className="text-center" id={`placeholderText-${id}`}>
          <p className="text-gray-500 text-sm" title={placehodler || "Kéo thả hoặc nhấp để chọn"}>
            {placehodler || "Kéo thả hoặc nhấp để chọn"}
          </p>
        </div>
      )}
      {image && (
        <img
          id={`previewImage-${id}`}
          className="w-auto h-full object-contain"
          src={image}
          alt="Selected Image"
        />
      )}
      <input
        type="file"
        accept="image/*"
        className="hidden"
        id={id}
        onChange={handleFileChange}
        disabled={disabled}
      />
    </label>
  );
}