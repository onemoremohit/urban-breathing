"use client";

import React, { useEffect, useState } from "react";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface Message {
  role: "user" | "assistant";
  text: string;
  aiEnhanced?: boolean;
  modelUsed?: string;
}

const SUGGESTED_EN = [
  "Is it okay for my child to play outside today?",
  "When should I open my windows?",
  "How can I protect my elderly parents?",
  "Which commute alternative would suit my routine?",
  "Do I actually need an air purifier?",
  "What should I do if I cannot afford an air purifier?",
  "Can you create a low-cost clean-air routine for my family?",
];

const SUGGESTED_HI = [
  "क्या आज मेरे बच्चे का बाहर खेलना ठीक है?",
  "मुझे घर की खिड़कियाँ कब खोलनी चाहिए?",
  "मैं अपने बुजुर्ग माता-पिता की सुरक्षा कैसे करूँ?",
  "अगर मैं एयर प्यूरीफायर नहीं खरीद सकता तो क्या करूँ?",
  "मेरे परिवार के लिए कम खर्च वाली स्वच्छ-हवा दिनचर्या बनाएं।",
];

export function AssistantView() {
  const {
    profile,
    airQuality,
    language,
    t,
    pendingAssistantQuestion,
    setPendingAssistantQuestion,
  } = useApp();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || !airQuality || loading) return;

    const userMsg: Message = { role: "user", text: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          profile,
          airQuality,
          language,
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        answer: string;
        aiEnhanced: boolean;
        modelUsed?: string;
      };
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer,
          aiEnhanced: data.aiEnhanced,
          modelUsed: data.modelUsed,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Unable to reach the assistant endpoint right now. Please use the deterministic Daily Plan and Indoor Air tabs, which remain fully functional.",
          aiEnhanced: false,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (pendingAssistantQuestion && airQuality) {
      const q = pendingAssistantQuestion;
      setPendingAssistantQuestion(null);
      void sendQuestion(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAssistantQuestion, airQuality]);

  const chips = language === "hi" ? SUGGESTED_HI : SUGGESTED_EN;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Bot className="h-6 w-6 text-teal-700" />
          {t.assistant.title}
        </h1>
        <p className="text-sm text-slate-600">{t.assistant.subtitle}</p>
      </div>

      {/* Context strip */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-xs text-sky-950 flex flex-wrap items-center gap-3">
        <span>
          <strong>Active Context:</strong> {profile.location.city}
        </span>
        <span>•</span>
        <span>{profile.members.length} household member(s)</span>
        <span>•</span>
        <span>
          {airQuality?.observation.dataType === "observation"
            ? `${airQuality.observation.source}: ${airQuality.observation.category}`
            : "Forecast mode (station observation unavailable)"}
        </span>
      </div>

      {/* Suggested Question Chips */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold text-slate-700">{t.assistant.suggestedLabel}</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {chips.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendQuestion(q)}
              disabled={loading || !airQuality}
              className="rounded-full border border-teal-200 bg-teal-50/60 px-3 py-1.5 text-xs font-medium text-teal-900 hover:bg-teal-100 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Log */}
      <div
        aria-live="polite"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 min-h-[280px]"
      >
        {messages.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Select any question above or type your own question below to get personalized guidance for{" "}
            <strong>{profile.location.city}</strong>.
          </div>
        ) : (
          messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                  m.role === "user"
                    ? "bg-teal-600 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-800"
                }`}
              >
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold opacity-80">
                  {m.role === "user" ? (
                    <>
                      <User className="h-3 w-3" /> You
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3 w-3 text-teal-700" />
                      UrbanBreathing AI{" "}
                      {m.aiEnhanced
                        ? m.modelUsed
                          ? `(Gemini • ${m.modelUsed})`
                          : "(Gemini)"
                        : "(Deterministic Fallback)"}
                    </>
                  )}
                </div>
                {m.text}
              </div>
            </div>
          ))
        )}

        {loading && (
          <p className="text-xs text-slate-500 animate-pulse">
            Analyzing your household routine and air data...
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="flex gap-2 border-t border-slate-100 pt-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.assistant.placeholder}
            aria-label="Ask UrbanBreathing AI a question"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim() || !airQuality}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{t.assistant.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
