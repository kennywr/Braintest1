const LS_KEY = "cogcheck_results_v1";

export interface TestResult {
  when: string;
  [key: string]: any;
}

export interface TestResults {
  [testId: string]: TestResult[];
}

export function loadResults(): TestResults {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveResults(results: TestResults): void {
  localStorage.setItem(LS_KEY, JSON.stringify(results));
}

export function addResult(results: TestResults, testId: string, scoreObj: any): TestResults {
  const now = new Date().toISOString();
  const next = { ...results };
  if (!next[testId]) next[testId] = [];
  next[testId].push({ when: now, ...scoreObj });
  saveResults(next);
  return next;
}

export function clearTestResults(testId: string): void {
  const results = loadResults();
  results[testId] = [];
  saveResults(results);
}

export function clearAllResults(): void {
  saveResults({});
}
