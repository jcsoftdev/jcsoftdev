import { Dropzone, type DropzoneRejection } from '@jcsoftdev/ui/forms/dropzone';
import { Field } from '@jcsoftdev/ui/forms/field';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import type { Media } from '../lib/api.js';
import { uploadImage } from '../lib/upload-image.js';

const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp,image/avif';
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

const REJECTION_COPY: Record<DropzoneRejection['reason'], string> = {
  type: 'File type not allowed. Use JPEG, PNG, WebP, or AVIF.',
  size: 'File is too large. Maximum size is 5 MB.',
};

interface ImageUploadWidgetProps {
  hasImage?: boolean;
  onSuccess: (media: Media) => void;
}

function describe(uploading: boolean, hasImage: boolean): string {
  if (uploading) return 'Uploading…';
  return hasImage ? 'Drop a new image to replace it' : 'Drop an image here';
}

export function ImageUploadWidget({ hasImage = false, onSuccess }: ImageUploadWidgetProps) {
  const [rejection, setRejection] = useState<string | null>(null);
  const upload = useMutation({
    mutationFn: uploadImage,
    onSuccess: (media) => onSuccess(media),
  });

  return (
    <Field
      id="hero-image-input"
      label="Hero image"
      error={rejection ?? upload.error?.message ?? null}
      optional
    >
      <Dropzone
        mode="field"
        multiple={false}
        accept={ACCEPTED_TYPES}
        maxSizeBytes={MAX_SIZE_BYTES}
        title={describe(upload.isPending, hasImage)}
        hint={
          upload.data ? 'Image uploaded. Save to use it.' : 'JPEG, PNG, WebP or AVIF, up to 5 MB'
        }
        browseLabel="Choose a file"
        disabled={upload.isPending}
        onFiles={([image]) => {
          setRejection(null);
          if (image) upload.mutate(image);
        }}
        onReject={([rejected]) => setRejection(rejected ? REJECTION_COPY[rejected.reason] : null)}
      />
    </Field>
  );
}
