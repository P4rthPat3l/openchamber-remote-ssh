import type { TransferAnswer, UploadRequest } from '../contract.ts';
import { post, sendPart, ServiceFailure, type Host } from './service.ts';

// Small, so that even a slow link brings one well within the minute the service waits for the next.
const PART = 2 * 1024 * 1024;

/** Starts the upload and hands its files over, in order. It goes on when the view that started it is gone. */
export async function uploadFiles(host: Host, { files, ...upload }: { id: string; folder: string; files: File[]; replace: UploadRequest['replace'] }): Promise<void> {
  const { transfer } = await post<TransferAnswer>(host, '/upload/start', { ...upload, files: files.map(({ name, size }) => ({ name, size })) });
  for (const [index, file] of files.entries()) {
    for (let offset = 0; offset < file.size; offset += PART) {
      const bytes = await file
        .slice(offset, offset + PART)
        .arrayBuffer()
        .catch(async () => {
          await post(host, '/transfer/cancel', { id: transfer });
          throw new Error(`Could not read ${file.name} on this computer. Choose the files again.`);
        });
      try {
        await sendPart(host, { transfer, file: String(index), offset: String(offset) }, new Uint8Array(bytes));
      } catch (error) {
        // Cancelled or replaced by another upload.
        if (error instanceof ServiceFailure && error.code === 'STALE') return;
        throw error;
      }
    }
  }
}
