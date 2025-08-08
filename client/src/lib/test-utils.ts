export function ms(num: number): string {
  return `${Math.round(num)} ms`;
}

export function mean(xs: number[]): number {
  if (!xs || xs.length === 0) return 0;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function stdev(xs: number[]): number {
  const m = mean(xs);
  const v = mean(xs.map((x) => (x - m) ** 2));
  return Math.sqrt(v);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString();
}

export function scoreForChart(testId: string, r: any): number {
  switch (testId) {
    case "rt":
      return r.meanMs;
    case "nback":
      return r.accuracy * 100;
    case "digit":
      return r.maxSpan;
    case "stroop":
      return r.score;
    default:
      return 0;
  }
}
