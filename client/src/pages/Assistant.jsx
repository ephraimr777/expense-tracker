import { Bot, Send, Sparkles, Trash2, User } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import { extractErrorMessage } from "../services/api";
import { assistantService } from "../services/index";

const QUICK_PROMPTS = [
  "Summarize my finances for this month",
  "Explain my top spending patterns",
  "What is my expense forecast for next month?",
  "How can I realistically improve my savings?",
  "How much am I spending on subscriptions?",
  "Explain my Financial Health Score",
];

export default function Assistant() {
  const [messages, setMessages] = useState([]);
  const [activeEngine, setActiveEngine] = useState("analytical");
  const [llmConfigured, setLlmConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [input, setInput] = useState("");
  const endRef = useRef(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await assistantService.getHistory();
      setMessages(res.messages || []);
      setActiveEngine(res.activeEngine || "analytical");
      setLlmConfigured(Boolean(res.llmConfigured));
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load AI Financial Assistant."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (promptText) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;
    setSending(true);
    if (!promptText) setInput("");
    try {
      const res = await assistantService.sendMessage(text);
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setActiveEngine(res.engine || activeEngine);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to get assistant response."));
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await assistantService.clearHistory();
      setMessages([]);
      toast.success("Conversation cleared");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to clear history."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-indigo-600 dark:text-cyan-400" />
            AI Financial Assistant
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ask questions grounded in your real MongoDB transactions, budgets, subscriptions, and goals
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
              llmConfigured
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
            }`}
          >
            {llmConfigured
              ? `Backend AI (${activeEngine.toUpperCase()})`
              : "Real-Data Analytical Engine"}
          </span>

          {messages.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Chat
            </button>
          ) : null}
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadHistory} />

      <div className="card p-0 overflow-hidden flex flex-col h-[65vh] min-h-[440px]">
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleSend(q)}
              disabled={sending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-cyan-400 transition"
            >
              <Sparkles className="w-3 h-3 text-indigo-500" />
              {q}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {loading ? (
            <CardSkeleton count={2} />
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-cyan-400 flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Ask about your personal finances
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All answers are computed securely on the backend from your authenticated records. AI API keys never leave the server.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg._id || `${msg.role}-${msg.createdAt}-${msg.content.slice(0, 12)}`}
                  className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser ? (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                  ) : null}

                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? "bg-indigo-600 text-white rounded-br-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-xs"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>

                  {isUser ? (
                    <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about spending patterns, monthly summary, savings tips, or forecasts..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="btn px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {sending ? "Thinking..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
