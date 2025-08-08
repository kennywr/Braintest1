import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from "recharts";
import { ChevronRight, Play, Square, RefreshCcw, History, Brain, Activity } from "lucide-react";

// ---------- Utilities ----------
const LS_KEY = "cogcheck_results_v1";

function loadResults() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveResults(results) {
  localStorage.setItem(LS_KEY, JSON.stringify(results));
}

function addResult(results, testId, scoreObj) {
  const now = new Date().toISOString();
  const next = { ...results };
  if (!next[testId]) next[testId] = [];
  next[testId].push({ when: now, ...scoreObj });
  saveResults(next);
  return next;
}

function ms(num) {
  return `${Math.round(num)} ms`;
}

function mean(xs) {
  if (!xs || xs.length === 0) return 0;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function stdev(xs) {
  const m = mean(xs);
  const v = mean(xs.map((x) => (x - m) ** 2));
  return Math.sqrt(v);
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString();
}

function useLocalResults() {
  const [results, setResults] = useState(() => loadResults());
  const resetAll = () => {
    saveResults({});
    setResults({});
  };
  const add = (testId, scoreObj) => setResults((r) => addResult(r, testId, scoreObj));
  return { results, add, resetAll };
}

// ---------- Layout ----------
function Shell({ children }) {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <Brain className="w-6 h-6" />
          <h1 className="text-xl font-semibold">Cognitive Check</h1>
          <div className="ml-auto text-sm text-gray-500">Private • Stored on your device</div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
      <footer className="max-w-5xl mx-auto px-4 pb-12 text-xs text-gray-500">
        <p>
          This tool is for personal tracking. It’s not a medical device. If you’re worried about changes,
          repeat tests at similar times daily and look for sustained trends.
        </p>
      </footer>
    </div>
  );
}

// ---------- Dashboard ----------
function Dashboard({ results }) {
  const tests = [
    { id: "rt", name: "Reaction Time" },
    { id: "nback", name: "2-Back" },
    { id: "digit", name: "Digit Span" },
    { id: "stroop", name: "Stroop" },
  ];

  return (
    <div className="grid md:grid-cols-2 gap-4">
      {tests.map((t) => (
        <Card key={t.id} className="rounded-2xl shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4" />
              <h3 className="font-semibold">{t.name}</h3>
            </div>
            <Sparkline results={results[t.id]} testId={t.id} />
            <div className="mt-3 flex gap-2">
              <a href={`#run-${t.id}`} className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline">
                Run test <ChevronRight className="w-4 h-4" />
              </a>
              <a href={`#history-${t.id}`} className="inline-flex items-center gap-1 text-sm text-gray-600 hover:underline">
                History <History className="w-4 h-4" />
              </a>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function Sparkline({ results, testId }) {
  if (!results || results.length === 0) return <div className="text-sm text-gray-500">No data yet.</div>;
  const data = results.map((r, i) => ({ i, value: scoreForChart(testId, r) }));
  return (
    <div className="h-28">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 10, right: 10, top: 10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="i" hide />
          <YAxis domain={["auto", "auto"]} hide />
          <Tooltip formatter={(v) => [v, "Score"]} />
          <Line type="monotone" dataKey="value" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function scoreForChart(testId, r) {
  switch (testId) {
    case "rt":
      return r.meanMs;
    case "nback":
      return r.accuracy * 100;
    case "digit":
      return r.maxSpan;
    case "stroop":
      return r.score; // composite
    default:
      return 0;
  }
}

// ---------- Reaction Time ----------
function ReactionTime({ onDone }) {
  const [phase, setPhase] = useState("idle"); // idle -> wait -> go -> result
  const [latencies, setLatencies] = useState([]);
  const [trial, setTrial] = useState(0);
  const startRef = useRef(0);
  const [antiCheat, setAntiCheat] = useState(true);

  useEffect(() => {
    if (phase === "wait") {
      const delay = 800 + Math.random() * 2000;
      const id = setTimeout(() => {
        startRef.current = performance.now();
        setPhase("go");
      }, delay);
      return () => clearTimeout(id);
    }
  }, [phase]);

  const startTrial = () => {
    setPhase("wait");
  };

  const handleClick = () => {
    if (phase === "wait") {
      if (antiCheat) {
        // early click -> penalty
        setLatencies((xs) => [...xs, 1000]);
        nextTrial();
      }
      return;
    }
    if (phase === "go") {
      const t = performance.now() - startRef.current;
      setLatencies((xs) => [...xs, t]);
      nextTrial();
    }
  };

  const nextTrial = () => {
    if (trial + 1 >= 7) {
      setPhase("result");
      return;
    }
    setTrial((t) => t + 1);
    setPhase("wait");
  };

  const restart = () => {
    setPhase("idle");
    setLatencies([]);
    setTrial(0);
  };

  const meanMs = Math.round(mean(latencies));
  const sdMs = Math.round(stdev(latencies));

  if (phase === "idle")
    return (
      <TestShell
        title="Reaction Time"
        subtitle="Click as soon as the screen changes. 7 trials."
        onPrimary={startTrial}
        primaryIcon={<Play className="w-4 h-4" />}
        extra={<AntiCheatToggle value={antiCheat} onChange={setAntiCheat} />}
      >
        <p className="text-sm text-gray-600">This measures simple visual reaction time.</p>
      </TestShell>
    );

  if (phase === "result") {
    const result = { meanMs, sdMs, trials: latencies.length };
    return (
      <ResultCard
        title="Reaction Time"
        stats={{ "Mean": ms(meanMs), "SD": ms(sdMs), "Trials": latencies.length }}
        onSave={() => onDone(result)}
        onRetry={restart}
      />
    );
  }

  return (
    <div className="relative">
      <div className="mb-3 text-sm text-gray-600">Trial {trial + 1} / 7</div>
      <div
        className={`h-64 rounded-2xl flex items-center justify-center select-none cursor-pointer transition-colors ${
          phase === "wait" ? "bg-red-200" : "bg-green-300"
        }`}
        onClick={handleClick}
      >
        <span className="text-xl font-semibold">
          {phase === "wait" ? "Wait…" : "NOW! Click"}
        </span>
      </div>
    </div>
  );
}

function AntiCheatToggle({ value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <Switch checked={value} onCheckedChange={onChange} id="ac" />
      <Label htmlFor="ac" className="text-xs text-gray-600">Anti-cheat (penalize early clicks)</Label>
    </div>
  );
}

// ---------- 2-Back ----------
function NBack({ onDone }) {
  const [running, setRunning] = useState(false);
  const [seq, setSeq] = useState([]);
  const [cursor, setCursor] = useState(-1);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [falseAlarms, setFalseAlarms] = useState(0);
  const letters = "BCDGHKLMNPRST"; // avoid vowels

  useEffect(() => {
    let timer;
    if (running) {
      timer = setInterval(() => {
        setCursor((c) => c + 1);
        setSeq((s) => [...s, letters[Math.floor(Math.random() * letters.length)]]);
      }, 2000);
    }
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (cursor >= 18) setRunning(false);
  }, [cursor]);

  const isTarget = useMemo(() => {
    if (cursor < 2) return false;
    return seq[cursor] === seq[cursor - 2];
  }, [cursor, seq]);

  const respond = () => {
    if (!running) return;
    if (isTarget) setHits((x) => x + 1);
    else setFalseAlarms((x) => x + 1);
  };

  const advanceWithoutResponse = () => {
    if (cursor >= 0 && isTarget) setMisses((x) => x + 1);
  };

  useEffect(() => {
    if (!running || cursor < 0) return;
    const id = setTimeout(advanceWithoutResponse, 1800);
    return () => clearTimeout(id);
  }, [cursor, running, isTarget]);

  const start = () => {
    setRunning(true);
    setSeq([]);
    setCursor(-1);
    setHits(0);
    setMisses(0);
    setFalseAlarms(0);
  };

  if (!running && cursor >= 18) {
    const totalTargets = seq.filter((_, i) => i >= 2 && seq[i] === seq[i - 2]).length;
    const accuracy = totalTargets ? hits / totalTargets : 0;
    const result = { accuracy: Number(accuracy.toFixed(3)), hits, misses, falseAlarms, totalTargets };
    return (
      <ResultCard
        title="2-Back"
        stats={{ "Accuracy": `${Math.round(accuracy * 100)}%`, Hits: hits, Misses: misses, "False Alarms": falseAlarms }}
        onSave={() => onDone(result)}
        onRetry={start}
      />
    );
  }

  if (!running)
    return (
      <TestShell
        title="2-Back"
        subtitle="Press MATCH when the current letter matches the one 2 trials ago."
        onPrimary={start}
        primaryIcon={<Play className="w-4 h-4" />}
      >
        <p className="text-sm text-gray-600">Stream of ~20 letters, 2 s each.</p>
      </TestShell>
    );

  return (
    <div className="text-center">
      <div className="mb-3 text-sm text-gray-600">Item {cursor + 1} / 20</div>
      <div className="h-40 flex items-center justify-center">
        <div className="text-6xl font-bold tracking-wider">{seq[cursor] || ""}</div>
      </div>
      <div className="flex justify-center gap-3 mt-3">
        <Button onClick={respond} className="px-6 text-base">MATCH</Button>
      </div>
    </div>
  );
}

// ---------- Digit Span ----------
function DigitSpan({ onDone }) {
  const [phase, setPhase] = useState("idle");
  const [span, setSpan] = useState(4);
  const [sequence, setSequence] = useState("");
  const [input, setInput] = useState("");
  const [best, setBest] = useState(0);

  const generate = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

  const start = () => {
    const seq = generate(span);
    setSequence(seq);
    setInput("");
    setPhase("show");
    setTimeout(() => setPhase("recall"), Math.max(1500, span * 500));
  };

  const submit = () => {
    const correct = input === sequence;
    if (correct) {
      const nextSpan = span + 1;
      setBest((b) => Math.max(b, nextSpan - 1));
      setSpan(nextSpan);
      start();
    } else {
      setPhase("result");
    }
  };

  const restart = () => {
    setSpan(4);
    setBest(0);
    setSequence("");
    setInput("");
    setPhase("idle");
  };

  if (phase === "result") {
    const result = { maxSpan: Math.max(best, span - 1) };
    return (
      <ResultCard
        title="Digit Span"
        stats={{ "Max Span": result.maxSpan }}
        onSave={() => onDone(result)}
        onRetry={restart}
      />
    );
  }

  if (phase === "idle")
    return (
      <TestShell
        title="Digit Span"
        subtitle="Memorize digits and type them back. Increases until a mistake."
        onPrimary={start}
        primaryIcon={<Play className="w-4 h-4" />}
      >
        <p className="text-sm text-gray-600">Start at 4 digits. Forward span.</p>
      </TestShell>
    );

  return (
    <div className="text-center">
      <div className="mb-2 text-sm text-gray-600">Current span: {span}</div>
      <div className="h-24 flex items-center justify-center">
        {phase === "show" ? (
          <div className="text-4xl font-mono tracking-widest">{sequence}</div>
        ) : (
          <Input
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value.replace(/\D/g, ""))}
            className="max-w-xs text-center text-lg"
            placeholder="Type digits"
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
        )}
      </div>
      <div className="mt-3">
        {phase === "recall" && (
          <Button onClick={submit} className="px-6 text-base">Submit</Button>
        )}
      </div>
    </div>
  );
}

// ---------- Stroop ----------
const COLORS = ["RED", "GREEN", "BLUE", "YELLOW"];
const CSS_COLORS = { RED: "red", GREEN: "green", BLUE: "blue", YELLOW: "#eab308" };

function Stroop({ onDone }) {
  const [running, setRunning] = useState(false);
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(0);
  const [rt, setRt] = useState([]);
  const startRef = useRef(0);

  const genItem = () => {
    const word = COLORS[Math.floor(Math.random() * COLORS.length)];
    const ink = COLORS[Math.floor(Math.random() * COLORS.length)];
    const congruent = word === ink;
    return { word, ink, congruent };
  };

  const start = () => {
    setItems(Array.from({ length: 24 }, genItem));
    setCursor(0);
    setRt([]);
    setRunning(true);
    startRef.current = performance.now();
  };

  const pick = (choice) => {
    if (!running) return;
    const t = performance.now();
    const delta = t - startRef.current;
    startRef.current = t;
    const curr = items[cursor];
    const correct = choice === curr.ink;
    setRt((xs) => [...xs, { ms: delta, correct, congruent: curr.congruent }]);
    if (cursor + 1 >= items.length) setRunning(false);
    else setCursor((c) => c + 1);
  };

  if (!running && rt.length > 0) {
    const corrects = rt.filter((x) => x.correct).length;
    const accuracy = corrects / rt.length;
    const meanAll = mean(rt.map((x) => x.ms));
    const incon = rt.filter((x) => !x.congruent);
    const meanIncon = mean(incon.map((x) => x.ms));
    const congr = rt.filter((x) => x.congruent);
    const meanCong = mean(congr.map((x) => x.ms));
    const interference = meanIncon - meanCong;
    const score = Math.max(0, Math.round(accuracy * 100 - interference / 10));
    const result = {
      accuracy: Number(accuracy.toFixed(3)),
      meanMs: Math.round(meanAll),
      interferenceMs: Math.round(interference),
      score,
    };
    return (
      <ResultCard
        title="Stroop"
        stats={{ "Accuracy": `${Math.round(accuracy * 100)}%`, "Mean RT": ms(meanAll), "Interference": ms(interference), Score: score }}
        onSave={() => onDone(result)}
        onRetry={start}
      />
    );
  }

  if (!running)
    return (
      <TestShell
        title="Stroop"
        subtitle="Pick the INK COLOR, ignoring the word."
        onPrimary={start}
        primaryIcon={<Play className="w-4 h-4" />}
      >
        <p className="text-sm text-gray-600">Measures selective attention and inhibition.</p>
      </TestShell>
    );

  const curr = items[cursor];
  return (
    <div className="text-center">
      <div className="mb-2 text-sm text-gray-600">Item {cursor + 1} / {items.length}</div>
      <div className="h-28 flex items-center justify-center">
        <div className="text-5xl font-bold" style={{ color: CSS_COLORS[curr.ink] }}>{curr.word}</div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-xl mx-auto mt-4">
        {COLORS.map((c) => (
          <Button key={c} onClick={() => pick(c)} className="py-6 text-base font-semibold">{c}</Button>
        ))}
      </div>
    </div>
  );
}

// ---------- Common UI ----------
function TestShell({ title, subtitle, onPrimary, primaryIcon, children, extra }) {
  return (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="text-sm text-gray-600">{subtitle}</p>
          </div>
          {extra}
        </div>
        <div className="mt-4 space-y-3">{children}</div>
        <div className="mt-4">
          <Button onClick={onPrimary} className="inline-flex items-center gap-2">
            {primaryIcon}
            <span>Start</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ResultCard({ title, stats, onSave, onRetry }) {
  return (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="p-5">
        <h3 className="text-lg font-semibold mb-3">{title} — Result</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(stats).map(([k, v]) => (
            <div key={k} className="p-3 rounded-xl bg-gray-50">
              <div className="text-xs text-gray-500">{k}</div>
              <div className="text-lg font-semibold">{v}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <Button onClick={onSave} className="inline-flex items-center gap-2"><SaveIcon /> Save</Button>
          <Button variant="secondary" onClick={onRetry} className="inline-flex items-center gap-2"><RefreshCcw className="w-4 h-4"/> Retry</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SaveIcon(){
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor"><path d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-4-4Zm-5 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm3-10H5V5h10v4Z"/></svg>
}

// ---------- History + Charts ----------
function HistoryView({ id, name, results, onClear }) {
  const rows = (results || []).map((r) => ({ when: r.when, ...r }));
  const chartData = (results || []).map((r) => ({ when: formatDate(r.when), value: scoreForChart(id, r) }));
  return (
    <Card id={`history-${id}`} className="rounded-2xl shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center gap-2 mb-2">
          <History className="w-4 h-4" />
          <h3 className="font-semibold">{name} — History</h3>
          <div className="ml-auto">
            <Button variant="secondary" onClick={onClear}>Clear</Button>
          </div>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ left: 20, right: 20, top: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="when" angle={-15} textAnchor="end" height={50} interval={Math.max(0, Math.floor(chartData.length / 6))} />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="value" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="overflow-x-auto mt-4">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-1 pr-4">When</th>
                <th className="py-1 pr-4">Summary</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t">
                  <td className="py-1 pr-4 whitespace-nowrap">{formatDate(r.when)}</td>
                  <td className="py-1 pr-4">
                    <code className="bg-gray-100 rounded px-1">{JSON.stringify(r)}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- App ----------
export default function App() {
  const { results, add, resetAll } = useLocalResults();
  const [tab, setTab] = useState("home");

  const onSave = (id) => (payload) => add(id, payload);
  const clearTest = (id) => () => {
    const next = { ...results };
    next[id] = [];
    saveResults(next);
    window.location.reload();
  };

  return (
    <Shell>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Dashboard results={results} />

          {/* Runners */}
          <section id="run-rt" className="scroll-mt-24"><ReactionTime onDone={onSave("rt")} /></section>
          <section id="run-nback" className="scroll-mt-24"><NBack onDone={onSave("nback")} /></section>
          <section id="run-digit" className="scroll-mt-24"><DigitSpan onDone={onSave("digit")} /></section>
          <section id="run-stroop" className="scroll-mt-24"><Stroop onDone={onSave("stroop")} /></section>
        </div>
        <aside className="space-y-4">
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5 space-y-3">
              <h3 className="font-semibold">Session Tips</h3>
              <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                <li>Test at a consistent time, in a quiet room.</li>
                <li>Use the same device and screen brightness if possible.</li>
                <li>Aim for 2–3 sessions per week and watch the trend.</li>
              </ul>
              <div className="pt-2">
                <Button variant="secondary" onClick={resetAll}>Reset All Data</Button>
              </div>
            </CardContent>
          </Card>

          <HistoryView id="rt" name="Reaction Time" results={results.rt} onClear={clearTest("rt")} />
          <HistoryView id="nback" name="2-Back" results={results.nback} onClear={clearTest("nback")} />
          <HistoryView id="digit" name="Digit Span" results={results.digit} onClear={clearTest("digit")} />
          <HistoryView id="stroop" name="Stroop" results={results.stroop} onClear={clearTest("stroop")} />
        </aside>
      </div>
    </Shell>
  );
}
