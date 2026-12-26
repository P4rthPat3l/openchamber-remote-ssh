/** A path below a folder on the server. */
export const joinPath = (folder: string, name: string) => `${folder === '/' ? '' : folder}/${name}`;

/** The folder above a path, kept as typed when it is `~` or at the root. */
export function parentPath(path: string): string {
  const trimmed = path.replace(/\/+$/, '');
  const cut = trimmed.lastIndexOf('/');
  if (cut > 0) return trimmed.slice(0, cut);
  return path.startsWith('/') || path === '~' ? '/' : '~';
}
