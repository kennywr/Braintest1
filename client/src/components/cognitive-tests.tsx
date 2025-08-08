import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from "recharts";
import { ChevronRight, Play, Square, RefreshCcw, History, Brain, Activity, Save } from "lucide-react";
import { ms, mean, stdev, formatDate, scoreForChart } from "@/lib/test-utils";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { loadResults, addResult, clearAllResults, clearTestResults } from "@/lib/storage";

function useTestResults() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [localResults, setLocalResults] = useState(() => loadResults());
  
  // For authenticated users, fetch from API
  const { data: apiResults = [] } = useQuery({
    queryKey: ["/api/test-results"],
    retry: false,
    enabled: isAuthenticated, // Only fetch if authenticated
  });

  const saveTestResult = useMutation({
    mutationFn: async (data: { testType: string; results: any }) => {
      if (isAuthenticated) {
        return await apiRequest("/api/test-results", "POST", data);
      } else {
        // Save to local storage for unauthenticated users
        addResult(data.testType, data.results);
        setLocalResults(loadResults());
        return data;
      }
    },
    onSuccess: () => {
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ["/api/test-results"] });
      }
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to save test result. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteTestResults = useMutation({
    mutationFn: async (testType?: string) => {
      const url = testType 
        ? `/api/test-results?testType=${testType}` 
        : "/api/test-results";
      return await apiRequest(url, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/test-results"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to delete test results. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Choose data source based on authentication
  const rawResults = isAuthenticated ? apiResults : localResults;
  
  // Group results by test type for compatibility with existing code
  const groupedResults = isAuthenticated 
    ? (Array.isArray(apiResults) ? apiResults.reduce((acc: any, result: any) => {
        if (!acc[result.testType]) acc[result.testType] = [];
        acc[result.testType].push({ when: result.createdAt, ...result.results });
        return acc;
      }, {}) : {})
    : localResults;

  const add = (testId: string, scoreObj: any) => {
    if (isAuthenticated) {
      saveTestResult.mutate({ testType: testId, results: scoreObj });
    } else {
      // For unauthenticated users, save to localStorage
      const newResults = addResult(localResults, testId, scoreObj);
      setLocalResults(newResults);
    }
  };

  const resetAll = () => {
    if (isAuthenticated) {
      deleteTestResults.mutate(undefined);
    } else {
      clearAllResults();
      setLocalResults({});
    }
  };

  const clearTest = (testId: string) => {
    if (isAuthenticated) {
      deleteTestResults.mutate(testId);
    } else {
      clearTestResults(testId);
      setLocalResults(loadResults());
    }
  };

  return { 
    results: groupedResults, 
    add, 
    resetAll, 
    clearTest,
    isLoading: isAuthenticated ? (saveTestResult.isPending || deleteTestResults.isPending) : false
  };
}

// Shell Component
function Shell({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const { resetAll } = useTestResults();
  
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <Brain className="w-6 h-6" data-testid="brain-icon" />
          <h1 className="text-xl font-semibold">Cognitive Check</h1>
          <div className="ml-auto flex items-center gap-4">
            {isAuthenticated ? (
              <>
                {user && (
                  <div className="flex items-center gap-3">
                    {(user as any).profileImageUrl && (
                      <img 
                        src={(user as any).profileImageUrl} 
                        alt="Profile" 
                        className="w-6 h-6 rounded-full" 
                        data-testid="user-avatar"
                      />
                    )}
                    <span className="text-sm text-gray-600">
                      {(user as any).firstName || (user as any).email}
                    </span>
                  </div>
                )}
                <span className="text-sm text-gray-500">Secure • Cloud stored</span>
                <button 
                  onClick={resetAll}
                  className="text-sm text-red-600 hover:text-red-700 hover:underline"
                  data-testid="button-reset-all"
                >
                  Reset All Data
                </button>
                <button
                  onClick={() => window.location.href = '/api/logout'}
                  className="text-sm text-gray-600 hover:text-gray-700 hover:underline"
                  data-testid="button-logout"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <span className="text-sm text-yellow-600 bg-yellow-50 px-2 py-1 rounded">Trial Mode • Results not saved</span>
                <button 
                  onClick={resetAll}
                  className="text-sm text-red-600 hover:text-red-700 hover:underline"
                  data-testid="button-reset-all"
                >
                  Clear Local Data
                </button>
                <button
                  onClick={() => window.location.href = '/api/login'}
                  className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                  data-testid="button-sign-in"
                >
                  Sign In to Save
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
      <footer className="max-w-5xl mx-auto px-4 pb-12 text-xs text-gray-500">
        <p>
          This tool is for personal tracking. It's not a medical device. If you're worried about changes,
          repeat tests at similar times daily and look for sustained trends.
        </p>
      </footer>
    </div>
  );
}

// Dashboard Component
function Dashboard({ results }: { results: any }) {
  const tests = [
    { id: "rt", name: "Reaction Time", icon: Activity, color: "blue" },
    { id: "nback", name: "2-Back", icon: Brain, color: "purple" },
    { id: "digit", name: "Digit Span", icon: Activity, color: "green" },
    { id: "stroop", name: "Stroop", icon: Activity, color: "orange" },
  ];

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Test Overview</h2>
        <p className="text-gray-600">Track your cognitive performance across multiple domains</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {tests.map((t) => (
          <Card key={t.id} className="rounded-2xl shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <t.icon className="w-4 h-4" />
                <h3 className="font-semibold">{t.name}</h3>
              </div>
              <Sparkline results={results[t.id]} testId={t.id} />
              <div className="mt-3 flex gap-2">
                <a href={`#run-${t.id}`} className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline" data-testid={`link-run-${t.id}`}>
                  Run test <ChevronRight className="w-4 h-4" />
                </a>
                <a href={`#history-${t.id}`} className="inline-flex items-center gap-1 text-sm text-gray-600 hover:underline" data-testid={`link-history-${t.id}`}>
                  History <History className="w-4 h-4" />
                </a>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// Sparkline Component
function Sparkline({ results, testId }: { results?: any[], testId: string }) {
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

// Reaction Time Test
function ReactionTime({ onDone }: { onDone: (result: any) => void }) {
  const [phase, setPhase] = useState<"idle" | "wait" | "go" | "result">("idle");
  const [latencies, setLatencies] = useState<number[]>([]);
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
        data-testid="reaction-target"
      >
        <span className="text-xl font-semibold">
          {phase === "wait" ? "Wait…" : "NOW! Click"}
        </span>
      </div>
    </div>
  );
}

function AntiCheatToggle({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center gap-2">
      <Switch checked={value} onCheckedChange={onChange} id="ac" data-testid="switch-anticheat" />
      <Label htmlFor="ac" className="text-xs text-gray-600">Anti-cheat (penalize early clicks)</Label>
    </div>
  );
}

// 2-Back Test
function NBack({ onDone }: { onDone: (result: any) => void }) {
  const [running, setRunning] = useState(false);
  const [seq, setSeq] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [falseAlarms, setFalseAlarms] = useState(0);
  const letters = "BCDGHKLMNPRST";

  useEffect(() => {
    let timer: NodeJS.Timeout;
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
        <div className="text-6xl font-bold tracking-wider" data-testid="nback-letter">{seq[cursor] || ""}</div>
      </div>
      <div className="flex justify-center gap-3 mt-3">
        <Button onClick={respond} className="px-6 text-base" data-testid="button-nback-match">MATCH</Button>
      </div>
    </div>
  );
}

// Digit Span Test
function DigitSpan({ onDone }: { onDone: (result: any) => void }) {
  const [phase, setPhase] = useState<"idle" | "show" | "recall" | "result">("idle");
  const [span, setSpan] = useState(4);
  const [sequence, setSequence] = useState("");
  const [input, setInput] = useState("");
  const [best, setBest] = useState(0);

  const generate = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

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
          <div className="text-4xl font-mono tracking-widest" data-testid="digit-sequence">{sequence}</div>
        ) : (
          <Input
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value.replace(/\D/g, ""))}
            className="max-w-xs text-center text-lg"
            placeholder="Type digits"
            onKeyDown={(e) => e.key === "Enter" && submit()}
            data-testid="input-digit-recall"
          />
        )}
      </div>
      <div className="mt-3">
        {phase === "recall" && (
          <Button onClick={submit} className="px-6 text-base" data-testid="button-digit-submit">Submit</Button>
        )}
      </div>
    </div>
  );
}

// Stroop Test
const COLORS = ["RED", "GREEN", "BLUE", "YELLOW"];
const CSS_COLORS = { RED: "red", GREEN: "green", BLUE: "blue", YELLOW: "#eab308" };

function Stroop({ onDone }: { onDone: (result: any) => void }) {
  const [running, setRunning] = useState(false);
  const [items, setItems] = useState<Array<{ word: string; ink: string; congruent: boolean }>>([]);
  const [cursor, setCursor] = useState(0);
  const [rt, setRt] = useState<Array<{ ms: number; correct: boolean; congruent: boolean }>>([]);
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

  const pick = (choice: string) => {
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
        <div className="text-5xl font-bold" style={{ color: CSS_COLORS[curr.ink as keyof typeof CSS_COLORS] }} data-testid="stroop-word">{curr.word}</div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-xl mx-auto mt-4">
        {COLORS.map((c) => (
          <Button key={c} onClick={() => pick(c)} className="py-6 text-base font-semibold" data-testid={`button-stroop-${c.toLowerCase()}`}>{c}</Button>
        ))}
      </div>
    </div>
  );
}

// Common UI Components
function TestShell({ title, subtitle, onPrimary, primaryIcon, children, extra }: {
  title: string;
  subtitle: string;
  onPrimary: () => void;
  primaryIcon: React.ReactNode;
  children: React.ReactNode;
  extra?: React.ReactNode;
}) {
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
          <Button onClick={onPrimary} className="inline-flex items-center gap-2" data-testid={`button-start-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            {primaryIcon}
            <span>Start</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ResultCard({ title, stats, onSave, onRetry }: {
  title: string;
  stats: Record<string, any>;
  onSave: () => void;
  onRetry: () => void;
}) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const handleSave = () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign In to Save Results",
        description: "Your results will be temporarily saved locally. Sign in to save them permanently to the cloud.",
        variant: "default",
      });
    }
    onSave();
  };

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="p-5">
        <h3 className="text-lg font-semibold mb-3">{title} — Result</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(stats).map(([k, v]) => (
            <div key={k} className="p-3 rounded-xl bg-gray-50">
              <div className="text-xs text-gray-500">{k}</div>
              <div className="text-lg font-semibold" data-testid={`stat-${k.toLowerCase().replace(/\s+/g, '-')}`}>{v}</div>
            </div>
          ))}
        </div>
        {!isAuthenticated && (
          <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm">
            <p className="text-blue-800 mb-2">
              <strong>Trial Mode:</strong> Results will be saved locally on this device only.
            </p>
            <button
              onClick={() => window.location.href = '/api/login'}
              className="text-blue-600 hover:text-blue-700 underline font-medium"
              data-testid="button-sign-in-to-save"
            >
              Sign in to save results permanently →
            </button>
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <Button onClick={handleSave} className="inline-flex items-center gap-2" data-testid="button-save-result">
            <Save className="w-4 h-4" /> {isAuthenticated ? 'Save' : 'Save Locally'}
          </Button>
          <Button variant="secondary" onClick={onRetry} className="inline-flex items-center gap-2" data-testid="button-retry-test">
            <RefreshCcw className="w-4 h-4"/> Retry
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// History View
function HistoryView({ id, name, results, onClear }: {
  id: string;
  name: string;
  results?: any[];
  onClear: () => void;
}) {
  const rows = (results || []).map((r) => ({ when: r.when, ...r }));
  const chartData = (results || []).map((r) => ({ when: formatDate(r.when), value: scoreForChart(id, r) }));
  
  return (
    <Card id={`history-${id}`} className="rounded-2xl shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center gap-2 mb-2">
          <History className="w-4 h-4" />
          <h3 className="font-semibold">{name} — History</h3>
          <div className="ml-auto">
            <Button variant="secondary" onClick={onClear} data-testid={`button-clear-${id}`}>Clear</Button>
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
                  <td className="py-1 pr-4 whitespace-nowrap" data-testid={`history-date-${i}`}>{formatDate(r.when)}</td>
                  <td className="py-1 pr-4">
                    <code className="bg-gray-100 rounded px-1" data-testid={`history-data-${i}`}>{JSON.stringify(r)}</code>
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

// Main App Component
export default function CognitiveTestApp() {
  const { results, add, clearTest, isLoading } = useTestResults();

  const onSave = (id: string) => (payload: any) => add(id, payload);
  const handleClearTest = (id: string) => () => clearTest(id);

  if (isLoading) {
    return (
      <Shell>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Processing...</p>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <Tabs defaultValue="dashboard" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-8">
          <TabsTrigger value="dashboard" data-testid="tab-dashboard">
            <Activity className="w-4 h-4 mr-2" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="tests" data-testid="tab-tests">
            <Play className="w-4 h-4 mr-2" />
            Run Tests
          </TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">
            <History className="w-4 h-4 mr-2" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <Dashboard results={results} />
        </TabsContent>

        <TabsContent value="tests" className="space-y-6">
          <div id="run-rt" className="scroll-mt-24">
            <ReactionTime onDone={onSave("rt")} />
          </div>
          <div id="run-nback" className="scroll-mt-24">
            <NBack onDone={onSave("nback")} />
          </div>
          <div id="run-digit" className="scroll-mt-24">
            <DigitSpan onDone={onSave("digit")} />
          </div>
          <div id="run-stroop" className="scroll-mt-24">
            <Stroop onDone={onSave("stroop")} />
          </div>
          
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-5 space-y-3">
              <h3 className="font-semibold">Session Tips</h3>
              <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                <li>Test at a consistent time, in a quiet room.</li>
                <li>Use the same device and screen brightness if possible.</li>
                <li>Aim for 2–3 sessions per week and watch the trend.</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">Test History</h2>
            <p className="text-gray-600">View your cognitive performance trends over time</p>
          </div>
          
          <HistoryView id="rt" name="Reaction Time" results={results.rt} onClear={handleClearTest("rt")} />
          <HistoryView id="nback" name="2-Back" results={results.nback} onClear={handleClearTest("nback")} />
          <HistoryView id="digit" name="Digit Span" results={results.digit} onClear={handleClearTest("digit")} />
          <HistoryView id="stroop" name="Stroop" results={results.stroop} onClear={handleClearTest("stroop")} />
        </TabsContent>
      </Tabs>
    </Shell>
  );
}
