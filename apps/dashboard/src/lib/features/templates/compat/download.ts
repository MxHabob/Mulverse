export function saveExportedFile(
  input:
    | Blob
    | string
    | {
        data: Blob | string | Uint8Array;
        filename: string;
        mimeType?: string;
        filterName?: string;
        extensions?: string[];
      },
  filenameArg = "export.json",
  mimeTypeArg = "application/octet-stream",
): boolean {
  if (typeof document === "undefined") return false;
  const isObj =
    typeof input === "object" &&
    input !== null &&
    !(input instanceof Blob) &&
    "data" in input;
  const raw = isObj ? input.data : input;
  const filename = isObj ? input.filename : filenameArg;
  const mimeType = isObj ? (input.mimeType ?? mimeTypeArg) : mimeTypeArg;
  const blob =
    raw instanceof Blob
      ? raw
      : new Blob([raw instanceof Uint8Array ? new Uint8Array(raw) : raw], {
          type: mimeType,
        });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
