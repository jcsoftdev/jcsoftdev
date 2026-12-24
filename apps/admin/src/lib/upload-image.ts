import { type Media, uploadClient } from './api.js';
import { assertOk } from './assert-ok.js';

interface PresignedUpload {
  uploadUrl: string;
  objectKey: string;
  headers: Record<string, string>;
}

export async function uploadImage(file: File): Promise<Media> {
  const presigned = await uploadClient.presign({
    filename: file.name,
    contentType: file.type,
    sizeBytes: file.size,
  });
  await assertOk(presigned, 'Could not start the upload. Try again.');
  const { uploadUrl, objectKey, headers } = (await presigned.json()) as PresignedUpload;

  const stored = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type, ...headers },
    body: file,
  });
  if (!stored.ok) throw new Error('Upload failed. Please try again.');

  const finalized = await uploadClient.finalize({
    objectKey,
    mimeType: file.type,
    sizeBytes: file.size,
  });
  await assertOk(finalized, 'Could not finish the upload. Try again.');
  return (await finalized.json()) as unknown as Media;
}
