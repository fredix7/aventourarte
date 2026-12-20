export function guideShareUrl(path: string, baseUri: string): string {
  if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path)) return '';
  try {
    const url = new URL(`guia/${path}/`, baseUri);
    return /^https?:$/.test(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}
