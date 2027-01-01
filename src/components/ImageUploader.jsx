// src/components/admin/ImageUploader.jsx
import { useCallback, useState, useEffect } from "react";
import { useDropzone } from "react-dropzone";

export default function ImageUploader({
  onImageSelected,
  onFileRejected,
  onPaste,
  className,
  children,
}) {
  const [preview, setPreview] = useState(null);

  const onDrop = useCallback((acceptedFiles, fileRejections) => {
    const file = acceptedFiles[0];

    if (file) {
      if (!children) setPreview(URL.createObjectURL(file));
      onImageSelected(file);
    }
    if (fileRejections.length > 0) {
      onFileRejected?.(fileRejections[0].file);
    }
  }, [children, onFileRejected, onImageSelected]);

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [],
      "image/png": [],
      "image/webp": []
    },
    maxSize: 5 * 1024 * 1024, // 5MB, igual que el límite del backend
    multiple: false
  });

  // Limpiar el object URL al desmontar para evitar memory leaks
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return (
    <div>
      <div
        {...getRootProps({
          className: typeof className === "function"
            ? className({ isDragActive })
            : className,
          onPaste,
          "aria-label": "Zona para adjuntar una imagen",
        })}
        style={!className ? {
          cursor: "pointer",
          background: isDragActive ? "#f0f0f0" : "#fafafa",
          borderStyle: "dashed"
        } : undefined}
      >
        <input {...getInputProps()} />
        {children ? (
          children({ isDragActive })
        ) : preview ? (
          <img src={preview} alt="Preview" style={{ maxHeight: 150, borderRadius: 6 }} />
        ) : (
          <p className="mb-0 text-muted">
            {isDragActive
              ? "Soltá la imagen acá..."
              : "Arrastrá una imagen o hacé clic para seleccionar"}
          </p>
        )}
      </div>

      {!children && fileRejections.length > 0 && (
        <p className="text-danger small mt-2">
          Archivo inválido. Solo JPG, PNG o WEBP, máximo 5MB.
        </p>
      )}
    </div>
  );
}