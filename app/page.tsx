"use client";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Clock,
  Flame,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";

type TimerMode = "focus" | "shortBreak" | "longBreak";

interface FocusSession {
  id: string;
  taskName: string;
  mode: TimerMode;
  durationMinutes: number;
  dateKey: string;
  timeLabel: string;

}

const MODE_CONFIG: Record<
  TimerMode,
  { label: string; minutes: number; accent: string; badge: string }
> = {
  focus: {
    label: "Focus Session",
    minutes: 25,
    accent: "bg-gray-900 text-white hover:bg-gray-800",
    badge: "bg-emerald-100 text-emerald-800",
  },
  shortBreak: {
    label: "Short Break",
    minutes: 5,
    accent: "bg-sky-600 text-white hover:bg-sky-700",
    badge: "bg-sky-100 text-sky-800",
  },
  longBreak: {
    label: "Long Break",
    minutes: 15,
    accent: "bg-indigo-600 text-white hover:bg-indigo-700",
    badge: "bg-indigo-100 text-indigo-800",
  },
};

const STORAGE_KEY = "focusflow_sessions_v1";

function buildSession(    // it creates a record of a session
  taskName: string,
  mode: TimerMode,
  durationMinutes: number
): FocusSession {
  const now = new Date(); // it gets the current date and time from user's device
  return {
    id: crypto.randomUUID(), // it generates a unique id
    taskName:
      taskName.trim() ||
      (mode === "focus" ? "Untitled Focus Block" : MODE_CONFIG[mode].label),
    mode,
    durationMinutes,
    dateKey: now.toDateString(),
    timeLabel: now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export default function FocusFlowPage() {
  const [mode, setMode] = useState<TimerMode>("focus");
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG.focus.minutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [taskName, setTaskName] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [isHydrated, setIsHydrated] = useState(false); //whether saved data is loaded
  const [todayKey, setTodayKey] = useState(""); //today's date

  const audioCtxRef = useRef<AudioContext | null>(null);

  //1. Loading saved sessions
  useEffect(() => {       
    setTodayKey(new Date().toDateString());  
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setSessions(JSON.parse(raw));
      }
    } catch {
      
    } finally {
      setIsHydrated(true);
    }
  }, []);

  //2.Saving session (runs whenever sessions changes)
  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  }, [sessions, isHydrated]);

  const playChime = () => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      // Audio blocked by browser autoplay policy
    }
  };

  //3.Running the timer
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {   //setInterval()->execuets a particular task repeatedly after specified time interval
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsRunning(false);
          playChime();

          const completedSession = buildSession(
            taskName,
            mode,
            MODE_CONFIG[mode].minutes
          );
          setSessions((old) => [completedSession, ...old]);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, mode, taskName, soundEnabled]);

  const handleModeChange = (nextMode: TimerMode) => {
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft(MODE_CONFIG[nextMode].minutes * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
  };

  const handleLogEarly = () => {
    setIsRunning(false);
    const elapsedSeconds = MODE_CONFIG[mode].minutes * 60 - secondsLeft;
    const loggedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

    const completedSession = buildSession(taskName, mode, loggedMinutes);
    setSessions((old) => [completedSession, ...old]);
    setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleClearAll = () => {
    setSessions([]);
  };

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(
    seconds
  ).padStart(2, "0")}`;

  const totalSeconds = MODE_CONFIG[mode].minutes * 60;
  const progressPercent = Math.min(
    100,
    Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100)
  );

  const todaysFocusSessions = todayKey
    ? sessions.filter((s) => s.mode === "focus" && s.dateKey === todayKey)
    : [];
  const totalFocusMinutesToday = todaysFocusSessions.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 text-gray-900 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              FocusFlow
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Structured Pomodoro focus timer with daily session analytics.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 shadow-sm transition hover:bg-gray-100"
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {soundEnabled ? "Chime On" : "Muted"}
          </button>
        </header>

        <section className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <Flame size={14} className="text-amber-500" />
              Focus Sessions Today
            </div>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {todaysFocusSessions.length}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <Clock size={14} className="text-emerald-600" />
              Minutes Focused Today
            </div>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {totalFocusMinutesToday} min
            </p>
          </div>

          <div className="col-span-2 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:col-span-1">
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <CheckCircle2 size={14} className="text-indigo-600" />
              Total Logged Blocks
            </div>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {sessions.length}
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap justify-center gap-2">
            {(Object.keys(MODE_CONFIG) as TimerMode[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleModeChange(key)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  mode === key
                    ? "bg-gray-900 text-white shadow-sm"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {MODE_CONFIG[key].label} ({MODE_CONFIG[key].minutes}m)
              </button>
            ))}
          </div>

          <div className="mx-auto mt-6 max-w-md">
            <label className="block text-center text-xs font-medium text-gray-500">
              What are you working on?
            </label>
            <input
              type="text"
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              placeholder="e.g., DSA Array Problems, Interview Prep, Chemistry Notes..."
              className="mt-1.5 w-full rounded-xl border border-gray-300 px-4 py-2.5 text-center text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
            />
          </div>

          <div className="my-8 text-center">
            <div className="font-mono text-6xl font-bold tracking-tight text-gray-900 sm:text-7xl">
              {formattedTime}
            </div>
            <p className="mt-2 text-xs font-medium uppercase tracking-wider text-gray-400">
              {isRunning ? "Session in progress" : "Ready"}
            </p>

            <div className="mx-auto mt-5 h-2 max-w-md overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full bg-gray-900 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setIsRunning((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold shadow-sm transition ${MODE_CONFIG[mode].accent}`}
            >
              {isRunning ? <Pause size={16} /> : <Play size={16} />}
              {isRunning ? "Pause" : "Start"}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
            >
              <RotateCcw size={16} />
              Reset
            </button>

            {secondsLeft < totalSeconds && (
              <button
                type="button"
                onClick={handleLogEarly}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 transition hover:bg-emerald-100"
              >
                <CheckCircle2 size={16} />
                Finish &amp; Log
              </button>
            )}
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">
              Completed Sessions ({sessions.length})
            </h2>

            {sessions.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                Clear History
              </button>
            )}
          </div>

          {sessions.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
              No completed sessions yet. Start a focus timer above to log your first block!
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-100">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          MODE_CONFIG[session.mode].badge
                        }`}
                      >
                        {MODE_CONFIG[session.mode].label}
                      </span>
                      <span className="text-xs font-medium text-gray-500">
                        {session.durationMinutes} min
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-gray-900">
                      {session.taskName}
                    </p>
                    <p className="text-xs text-gray-400">{session.timeLabel}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteSession(session.id)}
                    aria-label="Delete session"
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}