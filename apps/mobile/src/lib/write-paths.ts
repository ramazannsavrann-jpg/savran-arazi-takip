const WRITE = [
  /^\/plans\/(new|pick-field)$/,
  /^\/plans\/[^/]+\/edit$/,
  /^\/farmers\/(new|[^/]+\/edit)$/,
  /^\/fields\/(new|[^/]+\/(edit|season|locate))$/,
  /^\/catalog\/new$/,
];

/** Kayıt yazan bayi ekranı mı (abonelik gerekir). */
export const isWritePath = (path: string) => WRITE.some((r) => r.test(path));

/** Abonelikten sonra dönülecek adres: ekranın kendi parametreleriyle ("id" yolun içinde zaten var). */
export function returnPath(path: string, params: Record<string, string | string[] | undefined>): string {
  const q = Object.entries(params)
    .filter((e): e is [string, string] => typeof e[1] === 'string' && e[0] !== 'id')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return q ? `${path}?${q}` : path;
}
