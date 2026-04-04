"use client";

import confetti from "canvas-confetti";
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle,
  ChevronDown,
  Flame,
  MessageCircle,
  Send,
  Star,
  Target,
  Trophy,
  Zap
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Scenario = "daily_chat" | "cafe" | "airport" | "shopping" | "job_interview";
type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

type UiMessage = {
  role: "user" | "assistant";
  content: string;
  correction?: {
    original: string;
    fixed: string;
    explanation: string;
  };
  newWords?: string[];
  encouragement?: string;
};

type ApiChatResponse = {
  message: string;
  correction?: {
    original: string;
    fixed: string;
    explanation: string;
  };
  newWords: string[];
  encouragement?: string;
};

type XpToast = {
  id: number;
  amount: number;
};

type SelectOption = {
  value: string;
  label: string;
};

const DAILY_GOAL = 5;

const LANGUAGE_OPTIONS: SelectOption[] = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" }
];

const LEVEL_OPTIONS: SelectOption[] = [
  { value: "A1", label: "A1 - Beginner" },
  { value: "A2", label: "A2 - Elementary" },
  { value: "B1", label: "B1 - Intermediate" },
  { value: "B2", label: "B2 - Upper Intermediate" },
  { value: "C1", label: "C1 - Advanced" },
  { value: "C2", label: "C2 - Mastery" }
];

const SCENARIO_OPTIONS: SelectOption[] = [
  { value: "daily_chat", label: "Daily Chat" },
  { value: "cafe", label: "Cafe" },
  { value: "airport", label: "Airport" },
  { value: "shopping", label: "Shopping" },
  { value: "job_interview", label: "Job Interview" }
];

const WORD_PILL_GRADIENTS = [
  "from-[#7C3AED] to-[#6366F1]",
  "from-[#2563EB] to-[#3B82F6]",
  "from-[#0D9488] to-[#14B8A6]",
  "from-[#DB2777] to-[#EC4899]"
];

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayKey(): string {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().slice(0, 10);
}

function CustomSelect({
  label,
  options,
  value,
  onChange
}: {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (newValue: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const selected = options.find((item) => item.value === value);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent): void {
      if (!wrapperRef.current) {
        return;
      }
      if (!wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  return (
    <div className="rounded-xl bg-white/10 p-3 shadow-lg backdrop-blur-sm" ref={wrapperRef}>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/90">{label}</p>
      <button
        type="button"
        className="flex w-full items-center justify-between rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-left text-sm text-white transition hover:bg-white/15"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>{selected?.label}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : "rotate-0"}`} />
      </button>

      {open ? (
        <div className="mt-2 overflow-hidden rounded-xl border border-white/20 bg-indigo-900/70 shadow-xl">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              className="block w-full border-b border-white/10 px-3 py-2 text-left text-sm text-white/95 transition last:border-b-0 hover:bg-white/15"
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function Home() {
  const [targetLang, setTargetLang] = useState<"en" | "es">("en");
  const [cefrLevel, setCefrLevel] = useState<Level>("A1");
  const [scenario, setScenario] = useState<Scenario>("daily_chat");
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(1);
  const [dailyMessages, setDailyMessages] = useState(0);
  const [badges, setBadges] = useState<string[]>([]);
  const [trackedWordCount, setTrackedWordCount] = useState(0);
  const [xpToasts, setXpToasts] = useState<XpToast[]>([]);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  const nativeLang = "tr";
  const level = Math.floor(xp / 100) + 1;
  const xpProgress = xp % 100;

  useEffect(() => {
    const today = getTodayKey();
    const yesterday = getYesterdayKey();

    const savedStreak = Number(localStorage.getItem("langwire_streak") ?? "0");
    const lastActive = localStorage.getItem("langwire_last_active");
    const savedDailyDate = localStorage.getItem("langwire_daily_date");
    const savedDailyMessages = Number(localStorage.getItem("langwire_daily_messages") ?? "0");

    let nextStreak = savedStreak > 0 ? savedStreak : 1;
    if (lastActive === today) {
      nextStreak = savedStreak > 0 ? savedStreak : 1;
    } else if (lastActive === yesterday) {
      nextStreak = (savedStreak > 0 ? savedStreak : 1) + 1;
    } else if (lastActive !== null) {
      nextStreak = 1;
    }

    setStreak(nextStreak);
    localStorage.setItem("langwire_streak", String(nextStreak));
    localStorage.setItem("langwire_last_active", today);

    if (savedDailyDate === today) {
      setDailyMessages(savedDailyMessages);
    } else {
      setDailyMessages(0);
      localStorage.setItem("langwire_daily_date", today);
      localStorage.setItem("langwire_daily_messages", "0");
    }
  }, []);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) {
      return;
    }
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages, isLoading]);

  function launchConfetti(): void {
    void confetti({
      particleCount: 130,
      spread: 75,
      origin: { y: 0.63 },
      colors: ["#7C3AED", "#4F46E5", "#2563EB", "#F59E0B", "#10B981"]
    });
  }

  function showXpToast(amount: number): void {
    const toast: XpToast = { id: Date.now(), amount };
    setXpToasts((prev) => [...prev, toast]);
    window.setTimeout(() => {
      setXpToasts((prev) => prev.filter((item) => item.id !== toast.id));
    }, 2000);
  }

  function applyBadgeRules(totalWords: number, isPerfect: boolean): boolean {
    const nextBadges = [...badges];
    let unlocked = false;

    if (!nextBadges.includes("First Chat")) {
      nextBadges.push("First Chat");
      unlocked = true;
    }
    if (totalWords >= 10 && !nextBadges.includes("10 Words")) {
      nextBadges.push("10 Words");
      unlocked = true;
    }
    if (isPerfect && !nextBadges.includes("Perfect!")) {
      nextBadges.push("Perfect!");
      unlocked = true;
    }

    if (nextBadges.length !== badges.length) {
      setBadges(nextBadges);
    }

    return unlocked;
  }

  async function onSend(): Promise<void> {
    const userText = input.trim();
    if (!userText || isLoading) {
      return;
    }

    const previousLevel = level;
    const userMessage: UiMessage = { role: "user", content: userText };
    const nextHistory = [...messages, userMessage];

    setMessages(nextHistory);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: nextHistory.map((message) => ({ role: message.role, content: message.content })),
          config: {
            targetLang,
            nativeLang,
            level: cefrLevel,
            scenario
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const payload = (await response.json()) as ApiChatResponse;
      const safeNewWords = Array.isArray(payload.newWords) ? payload.newWords : [];

      const gainedXp = payload.correction ? 10 : 20;
      const nextXp = xp + gainedXp;
      const nextLevel = Math.floor(nextXp / 100) + 1;
      const nextWords = trackedWordCount + safeNewWords.length;
      const nextDailyMessages = dailyMessages + 1;
      const unlockedBadge = applyBadgeRules(nextWords, !payload.correction);

      setXp(nextXp);
      setTrackedWordCount(nextWords);
      setDailyMessages(nextDailyMessages);
      localStorage.setItem("langwire_daily_messages", String(nextDailyMessages));
      localStorage.setItem("langwire_daily_date", getTodayKey());

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: payload.message,
          correction: payload.correction,
          newWords: safeNewWords,
          encouragement: payload.encouragement
        }
      ]);

      showXpToast(gainedXp);

      if (nextLevel > previousLevel || unlockedBadge) {
        launchConfetti();
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Error: ${errorMessage}`
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="h-auto min-h-screen bg-[#F3F4F6] md:h-screen md:overflow-hidden">
      <div className="mx-auto flex h-full w-full flex-col md:flex-row">
        <aside className="relative w-full overflow-hidden bg-gradient-to-b from-[#7C3AED] via-[#4F46E5] to-[#2563EB] p-5 text-white md:h-screen md:w-[280px] md:p-6">
          <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.45)_1px,transparent_0)] [background-size:16px_16px]" />
          <div className="relative z-10">
          <div className="mb-6 flex items-center gap-3">
            <div className="relative grid h-12 w-12 place-items-center rounded-2xl bg-white/20 shadow-lg backdrop-blur-md">
              <div className="absolute h-8 w-8 rounded-full bg-white/35 blur-md" />
              <MessageCircle className="relative h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-white">LangWire</h1>
              <p className="text-xs text-white/80">AI Language Partner</p>
            </div>
          </div>

          <div className="mb-4 flex gap-2">
            <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1.5 text-sm font-semibold text-white">
              <Flame className="h-4 w-4 text-amber-300" /> {streak}
            </div>
            <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1.5 text-sm font-semibold text-white">
              <Zap className="h-4 w-4 text-yellow-300" /> {xp} XP
            </div>
          </div>

          <div className="mb-4 rounded-xl bg-white/10 p-3 shadow-lg backdrop-blur-sm">
            <div className="mb-2 flex items-center justify-between text-sm">
              <p className="inline-flex items-center gap-1 font-bold text-white">
                <Star className="h-4 w-4" /> Level {level}
              </p>
              <p className="text-white/85">{xpProgress}/100 XP</p>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/30">
              <div
                className="relative h-full rounded-full bg-white transition-all duration-700"
                style={{ width: `${xpProgress}%` }}
              >
                <div className="progress-shimmer absolute inset-0" />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <CustomSelect
              label="Language"
              options={LANGUAGE_OPTIONS}
              value={targetLang}
              onChange={(newValue) => setTargetLang(newValue as "en" | "es")}
            />
            <CustomSelect
              label="Level"
              options={LEVEL_OPTIONS}
              value={cefrLevel}
              onChange={(newValue) => setCefrLevel(newValue as Level)}
            />
            <CustomSelect
              label="Scenario"
              options={SCENARIO_OPTIONS}
              value={scenario}
              onChange={(newValue) => setScenario(newValue as Scenario)}
            />
          </div>

          <div className="mt-4 rounded-xl bg-white/10 p-3 shadow-lg backdrop-blur-sm">
            <div className="mb-2 flex items-center justify-between text-sm text-white">
              <p className="inline-flex items-center gap-1 font-bold">
                <Target className="h-4 w-4 text-amber-300" /> Daily Goal
              </p>
              <p>{dailyMessages}/{DAILY_GOAL} messages</p>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/30">
              <div
                className="daily-progress-bar relative h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FBBF24] transition-all duration-700"
                style={{ width: `${Math.min(100, (dailyMessages / DAILY_GOAL) * 100)}%` }}
              >
                <div className="progress-shimmer absolute inset-0" />
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-white/10 p-3 shadow-lg backdrop-blur-sm">
            <p className="mb-2 inline-flex items-center gap-1 text-sm font-bold text-white">
              <Trophy className="h-4 w-4 text-amber-300" /> Badges
            </p>
            <div className="flex flex-wrap gap-2">
              {badges.length === 0 ? (
                <p className="text-xs text-slate-200">No badges yet</p>
              ) : (
                badges.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    <Award className="h-3.5 w-3.5" /> {badge}
                  </span>
                ))
              )}
            </div>
          </div>
          </div>
        </aside>

        <main className="relative flex flex-1 flex-col bg-gradient-to-b from-[#F8F7FF] to-[#EFF6FF] md:h-screen">
          <div className="flex items-center justify-between bg-white px-5 py-4 shadow-md md:px-7">
            <h2 className="text-lg font-extrabold text-slate-800">Practice Conversation</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-600">
              <Flame className="h-4 w-4" /> {streak}
            </span>
          </div>

          <div ref={messagesContainerRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 md:px-7">
            {messages.length === 0 ? (
              <div className="mx-auto mt-20 max-w-md rounded-3xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] p-[1px] shadow-lg">
                <div className="rounded-3xl bg-white p-8 text-center">
                  <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-100">
                    <MessageCircle className="h-7 w-7 text-indigo-600" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-slate-800">Start your practice!</h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Send your first message and unlock XP, streak progress, and achievements.
                  </p>
                </div>
              </div>
            ) : null}

            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {message.role === "assistant" ? (
                  <div className="message-enter mr-2 mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#2563EB] text-white shadow-md">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                ) : null}

                <div
                  className={`message-enter max-w-xs rounded-2xl px-4 py-3 text-sm shadow-md md:max-w-md ${
                    message.role === "user"
                      ? "rounded-tr-sm bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white"
                      : "rounded-tl-sm border-l-2 border-indigo-100 bg-white text-slate-800"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.content}</p>

                  {message.role === "assistant" && message.correction ? (
                    <div className="mt-3 rounded-xl border border-white/60 bg-gradient-to-r from-amber-100/90 to-orange-100/90 p-3 text-amber-900 backdrop-blur-sm">
                      <p className="mb-1 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide">
                        <AlertCircle className="h-3.5 w-3.5" /> Correction
                      </p>
                      <p className="text-xs"><span className="font-semibold">Original:</span> {message.correction.original}</p>
                      <p className="text-xs"><span className="font-semibold">Fixed:</span> {message.correction.fixed}</p>
                      <p className="text-xs"><span className="font-semibold">Explanation:</span> {message.correction.explanation}</p>
                    </div>
                  ) : null}

                  {message.role === "assistant" && message.newWords && message.newWords.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {message.newWords.map((word, wordIndex) => (
                        <span
                          key={`${word}-${index}`}
                          className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r px-2.5 py-1 text-xs font-semibold text-white ${WORD_PILL_GRADIENTS[wordIndex % WORD_PILL_GRADIENTS.length]}`}
                        >
                          <BookOpen className="h-3.5 w-3.5" /> {word}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {message.role === "assistant" && !message.correction ? (
                    <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                      <CheckCircle className="h-3.5 w-3.5" /> Great job, no correction needed.
                    </p>
                  ) : null}

                  {message.role === "assistant" && message.encouragement ? (
                    <p className="mt-2 inline-flex items-center gap-1 text-xs italic text-emerald-600">
                      <CheckCircle className="h-3.5 w-3.5" /> {message.encouragement}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}

            {isLoading ? (
              <div className="flex justify-start">
                <div className="message-enter mr-2 mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#2563EB] text-white shadow-md">
                  <MessageCircle className="h-4 w-4" />
                </div>
                <div className="message-enter rounded-2xl rounded-tl-sm border-l-2 border-indigo-100 bg-white px-4 py-3 text-sm text-slate-500 shadow-md">
                  Thinking...
                </div>
              </div>
            ) : null}
          </div>

          {xpToasts.map((toast) => (
            <div
              key={toast.id}
              className="xp-toast pointer-events-none absolute bottom-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#2563EB] px-4 py-2 text-sm font-bold text-white shadow-[0_0_24px_rgba(99,102,241,0.65)]"
            >
              <Zap className="h-4 w-4" /> +{toast.amount} XP
            </div>
          ))}

          <div className="border-t border-slate-200 bg-white p-3 shadow-[0_-8px_20px_rgba(15,23,42,0.08)] md:p-4">
            <div className="flex items-end gap-2 md:gap-3">
              <div className="group flex-1 rounded-xl bg-gradient-to-r from-transparent to-transparent p-[1px] focus-within:from-[#7C3AED] focus-within:to-[#2563EB]">
                <textarea
                  className="min-h-[50px] w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 caret-slate-900 outline-none transition focus:border-transparent"
                  placeholder="Type your message..."
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void onSend();
                    }
                  }}
                  maxLength={280}
                />
              </div>

              <button
                type="button"
                className={`inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 ${input.trim().length > 0 && !isLoading ? "send-button-ready" : ""}`}
                onClick={() => void onSend()}
                disabled={isLoading || input.trim().length === 0}
              >
                <Send className="h-4 w-4" /> Send
              </button>
            </div>

            <p className="mt-1 text-right text-xs text-slate-500">{input.length}/280</p>
          </div>
        </main>
      </div>

      <style jsx>{`
        .progress-shimmer {
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
          transform: translateX(-100%);
          animation: shimmer 2.2s linear infinite;
        }

        .daily-progress-bar {
          animation: pulse-bar 2s ease-in-out infinite;
        }

        .message-enter {
          animation: message-enter 0.35s ease-out;
        }

        .xp-toast {
          animation: xp-toast-float 2s ease-out forwards;
        }

        .send-button-ready {
          animation: subtle-pulse 1.8s ease-in-out infinite;
        }

        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }

        @keyframes pulse-bar {
          0%,
          100% {
            filter: saturate(1);
          }
          50% {
            filter: saturate(1.25);
          }
        }

        @keyframes message-enter {
          0% {
            opacity: 0;
            transform: translateY(8px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes xp-toast-float {
          0% {
            opacity: 0;
            transform: translate(-50%, 12px) scale(0.95);
          }
          20% {
            opacity: 1;
            transform: translate(-50%, 0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -42px) scale(1.04);
          }
        }

        @keyframes subtle-pulse {
          0%,
          100% {
            filter: brightness(1);
          }
          50% {
            filter: brightness(1.12);
          }
        }
      `}</style>
    </div>
  );
}
