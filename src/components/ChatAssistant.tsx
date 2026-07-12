import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Bot, User, Trash2 } from "lucide-react";

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
}

interface ChatAssistantProps {
  parkhausId: string;
  parkhausName: string;
  hideBorder?: boolean;
}

export default function ChatAssistant({ parkhausId, parkhausName, hideBorder }: ChatAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      sender: "bot",
      text: `Grüezi! Ich bin Ihr KI-Prognose-Assistent für das Parkhaus **${parkhausName}**. Fragen Sie mich alles über die aktuelle Belegung, Trends oder Prognosen für die nächsten Stunden!`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggested questions based on Swiss parking context
  const suggestionChips = [
    "Habe ich heute Abend freie Plätze?",
    "Wann ist am Samstag am meisten los?",
    "Wie wird das Wetter die Belegung beeinflussen?",
  ];

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: textToSend,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/ask-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          parkhaus_id: parkhausId,
        }),
      });

      if (!response.ok) {
        throw new Error("Chat response error");
      }

      const data = await response.json();
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: data.reply,
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("AI Chat failed:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: "Entschuldigung, ich konnte die Daten nicht verarbeiten. Bitte versuchen Sie es später noch einmal.",
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: Date.now().toString(),
        sender: "bot",
        text: `Chat zurückgesetzt. Wie kann ich Ihnen bezüglich des Parkhauses **${parkhausName}** helfen?`,
      },
    ]);
  };

  return (
    <div className={hideBorder ? "flex flex-col h-[520px]" : "bg-white border border-slate-100 rounded-3xl p-5 md:p-6 shadow-xs flex flex-col h-[520px]"}>
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Sparkles size={20} className="animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">KI-Prognose Assistent</h2>
            <p className="text-[10px] text-emerald-600 font-medium flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-ping"></span>
              Live-Grounding aktiv
            </p>
          </div>
        </div>
        <button
          onClick={clearChat}
          className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-colors"
          title="Verlauf löschen"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Message History */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 text-xs">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start space-x-2 max-w-[85%] ${
              msg.sender === "user" ? "ml-auto flex-row-reverse space-x-reverse" : "mr-auto"
            }`}
          >
            <div
              className={`p-2 rounded-lg flex items-center justify-center ${
                msg.sender === "user" ? "bg-slate-100 text-slate-600" : "bg-indigo-50 text-indigo-600"
              }`}
            >
              {msg.sender === "user" ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div
              className={`p-3 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                msg.sender === "user"
                  ? "bg-indigo-600 text-white rounded-tr-xs"
                  : "bg-slate-50 text-slate-800 rounded-tl-xs"
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-start space-x-2 mr-auto max-w-[85%]">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
              <Bot size={14} />
            </div>
            <div className="bg-slate-50 p-3 rounded-2xl rounded-tl-xs flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce delay-0"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce delay-150"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce delay-300"></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {suggestionChips.map((chip) => (
          <button
            key={chip}
            onClick={() => handleSend(chip)}
            disabled={loading}
            className="px-2.5 py-1.5 border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/50 text-slate-500 hover:text-indigo-600 text-[10px] font-medium rounded-full transition-all text-left truncate max-w-full cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Chat Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="flex items-center space-x-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Fragen Sie etwas..."
          disabled={loading}
          className="flex-1 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-transparent focus:border-indigo-100 outline-hidden px-4 py-3 rounded-xl text-xs text-slate-700 transition-all placeholder-slate-400"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl disabled:bg-slate-200 disabled:text-slate-400 transition-all cursor-pointer shadow-xs"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
