import { RiUpload2Line } from '@remixicon/react';
import { useRef } from 'react';
import { Button, IconButton } from './kit.tsx';

type Props = { testId: string; onFiles: (files: File[]) => void; disabledReason?: string; hasText?: boolean };

/** Opens the system's file picker. */
export function UploadButton({ testId, onFiles, disabledReason, hasText }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const pick = () => input.current?.click();
  return (
    <>
      {hasText ? (
        <span title={disabledReason}>
          <Button testId={testId} label="Upload files" disabled={disabledReason !== undefined} onClick={pick} />
        </span>
      ) : (
        <IconButton testId={testId} label="Upload files" title={disabledReason} disabled={disabledReason !== undefined} onClick={pick}>
          <RiUpload2Line />
        </IconButton>
      )}
      <input
        ref={input}
        type="file"
        multiple
        hidden
        data-testid={`${testId}-input`}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Or choosing the same files again would change nothing.
          event.target.value = '';
          onFiles(files);
        }}
      />
    </>
  );
}
