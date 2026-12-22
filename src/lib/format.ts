const M = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];

export function fmtDate(d: string | number): string {
  const x = new Date(d);
  return isNaN(+x) ? '' : `${x.getDate()} ${M[x.getMonth()]} ${x.getFullYear()}`;
}
export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return `${h ? h + ':' : ''}${mm}:${String(s % 60).padStart(2, '0')}`;
}
/** Româna cere „de" de la 20 în sus: 5 minute, 20 de minute, 101 minute. */
export function minutes(n: number): string {
  if (n === 1) return 'un minut';
  const r = n % 100;
  return `${n}${n > 0 && (r === 0 || r >= 20) ? ' de' : ''} minute`;
}
