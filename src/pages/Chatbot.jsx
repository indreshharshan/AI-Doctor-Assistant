import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer";
import {
  Bot,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Trash2,
  X,
  Maximize2,
  Minimize2,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  HeartPulse,
  Activity,
  ArrowRight,
  ShieldCheck,
  Stethoscope,
  Apple,
  Dumbbell,
  Building2,
  Pill,
} from "lucide-react";
import { sendGroqChatMessage } from "../services/groqChatService";

// Starter prompt suggestions
const QUICK_PROMPTS = [
  {
    icon: <Stethoscope className="w-4 h-4 text-emerald-500" />,
    label: "Check Symptoms",
    text: "Can you analyze my symptoms and guide me which test or doctor to see?",
  },
  {
    icon: <Apple className="w-4 h-4 text-green-500" />,
    label: "Custom Diet Plan",
    text: "How do I create a personalized diet plan on this platform for weight loss/muscle gain?",
  },
  {
    icon: <Building2 className="w-4 h-4 text-blue-500" />,
    label: "Find Hospitals",
    text: "Where can I find verified government hospitals and clinics near me?",
  },
  {
    icon: <Activity className="w-4 h-4 text-purple-500" />,
    label: "AI Disease Risk",
    text: "How does the AI Disease Risk Prediction work on this website?",
  },
  {
    icon: <Dumbbell className="w-4 h-4 text-orange-500" />,
    label: "AI Yoga & Fitness",
    text: "How does the real-time AI Yoga webcam pose tracking work?",
  },
  {
    icon: <Pill className="w-4 h-4 text-pink-500" />,
    label: "Find Medicines",
    text: "How can I search for medicines and find generic substitutes or pharmacies?",
  },
  {
    icon: <Sparkles className="w-4 h-4 text-yellow-500" />,
    label: "Tanglish: Fever Care",
    text: "Machi enaku fever and headache iruku, enna pannanum and entha page la check panradhu?",
  },
];

/**
 * Helper to render message content with clickable internal routes [Title](/path)
 * and formatted markdown bold/bullets.
 */
const MessageRenderer = ({ text, onNavigate }) => {
  if (!text) return null;

  // Split lines
  const lines = text.split("\n");

  const parseInline = (line, lineIdx) => {
    // Regex for markdown links [label](url)
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const parts = [];
    let lastIdx = 0;
    let match;

    while ((match = linkRegex.exec(line)) !== null) {
      // Text before link
      if (match.index > lastIdx) {
        parts.push(line.substring(lastIdx, match.index));
      }

      const label = match[1];
      const url = match[2];

      parts.push({ isLink: true, label, url });
      lastIdx = linkRegex.lastIndex;
    }

    if (lastIdx < line.length) {
      parts.push(line.substring(lastIdx));
    }

    // Render parts with bold support
    return parts.map((part, partIdx) => {
      if (typeof part === "object" && part.isLink) {
        const isInternal = part.url.startsWith("/");
        return (
          <button
            key={`link-${lineIdx}-${partIdx}`}
            onClick={() => onNavigate(part.url)}
            className="inline-flex items-center gap-1 mx-1 px-2 py-0.5 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/70 dark:text-blue-300 font-medium rounded-md text-xs border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer align-middle"
            title={`Open ${part.label}`}
          >
            <span>{part.label}</span>
            {isInternal ? (
              <ArrowRight className="w-3 h-3 text-blue-600 inline shrink-0" />
            ) : (
              <ExternalLink className="w-3 h-3 text-blue-600 inline shrink-0" />
            )}
          </button>
        );
      }

      // Handle bold **text**
      const boldSegments = part.split(/(\*\*[^*]+\*\*)/g);
      return (
        <span key={`text-${lineIdx}-${partIdx}`}>
          {boldSegments.map((seg, segIdx) => {
            if (seg.startsWith("**") && seg.endsWith("**")) {
              return (
                <strong
                  key={`bold-${segIdx}`}
                  className="font-bold text-gray-900 dark:text-gray-100"
                >
                  {seg.slice(2, -2)}
                </strong>
              );
            }
            return seg;
          })}
        </span>
      );
    });
  };

  return (
    <div className="space-y-1 text-sm leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        // Bullet point
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 ml-1 my-0.5">
              <span className="text-blue-500 font-bold leading-5">•</span>
              <div className="flex-1">{parseInline(trimmed.substring(2), idx)}</div>
            </div>
          );
        }

        // Numbered list
        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 ml-1 my-0.5">
              <span className="text-blue-600 font-semibold text-xs leading-5 min-w-[1.1rem]">
                {numMatch[1]}.
              </span>
              <div className="flex-1">{parseInline(numMatch[2], idx)}</div>
            </div>
          );
        }

        return <p key={idx} className="my-0.5">{parseInline(line, idx)}</p>;
      })}
    </div>
  );
};

const Chatbot = ({ isFloating = false, forceFullPage = false }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Determine if running as a standalone page or floating drawer
  const isChatbotRoute = location.pathname === "/chatbot";
  const shouldRenderFullPage = forceFullPage || (isChatbotRoute && !isFloating);

  const [messages, setMessages] = useState([
    {
      id: "welcome-1",
      sender: "bot",
      text:
        "Hello! 👋 I'm **Gramin Care AI Doctor**.\n\n" +
        "How can I help you today? Ask me about any symptoms, health queries, or platform features.\n\n" +
        "*(Feel free to chat in English, தமிழ், or Tanglish!)*",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [speakingId, setSpeakingId] = useState(null);

  // Speech Recognition states
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const recognitionRef = useRef(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Speech synthesis stop on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      if (SpeechRecognition) {
        setSpeechSupported(true);
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = "en-IN"; // Supports Indian English / accent well

        recognitionRef.current.onresult = (event) => {
          let transcript = "";
          for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          setVoiceTranscript(transcript);

          if (event.results[event.results.length - 1].isFinal) {
            setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
            setVoiceTranscript("");
          }
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current.onerror = (event) => {
          console.warn("Speech recognition warning:", event.error);
          setIsListening(false);
        };
      }
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (_) {}
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current || !speechSupported) return;

    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
      setIsListening(false);
    } else {
      setVoiceTranscript("");
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.warn("Could not start speech recognition:", err);
      }
    }
  };

  // Text to Speech
  const toggleSpeech = (id, text) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();

    // Clean markdown symbols for cleaner speech
    const cleanText = text
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/[#*_~`]/g, "");

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  // Copy to clipboard
  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Clear messages
  const handleClearChat = () => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: "bot",
        text:
          "Chat cleared! ✨ How can I help you right now?\n\n" +
          "Ask any symptom, health query, or feel free to use English, தமிழ், or Tanglish.",
      },
    ]);
  };

  // Handle Send Message
  const handleSendMessage = async (customText = null) => {
    const textToSend = typeof customText === "string" ? customText : input;
    if (!textToSend || !textToSend.trim() || loading) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: textToSend.trim(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      // Build conversation history for Groq
      const historyForGroq = newMessages
        .filter((m) => m.sender === "user" || m.sender === "bot")
        .map((m) => ({
          role: m.sender === "user" ? "user" : "assistant",
          content: m.text,
        }));

      // Send to Groq AI
      const botReplyText = await sendGroqChatMessage(historyForGroq);

      const botMessage = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: botReplyText,
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      console.error("Chat error:", err);
      const errorMessage = {
        id: `err-${Date.now()}`,
        sender: "bot",
        text:
          "⚠️ I had trouble connecting to the AI service. " +
          (err?.message ? `(${err.message})` : "") +
          "\n\nIn the meantime, you can explore:\n" +
          "- 🩺 [AI Symptom Form](/type-input)\n" +
          "- 🏥 [Find Nearby Hospitals](/clinics)\n" +
          "- 🥗 [Diet Plan Generator](/DietGeneration)\n" +
          "- 👨‍⚕️ [Find Verified Doctors](/find-doctor)",
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleLinkNavigation = (path) => {
    if (path.startsWith("http")) {
      window.open(path, "_blank", "noopener,noreferrer");
    } else {
      navigate(path);
      // If in floating drawer, we keep it ready or closed
    }
  };

  // ==========================================
  // RENDER: FULL PAGE VIEW (/chatbot)
  // ==========================================
  if (shouldRenderFullPage) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
        <Header />

        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-6 flex flex-col">
          {/* Top Title Bar */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-md">
                <Bot className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Gramin Care AI Doctor Assistant
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Groq Ultra-Fast AI
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500">
                  Comprehensive platform intelligence • English, தமிழ் & Tanglish
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                onClick={handleClearChat}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-slate-200"
                title="Reset conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Chat
              </button>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200"
              >
                Back to Home
              </Link>
            </div>
          </div>

          {/* Chat Container Layout */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[550px]">
            {/* Quick Actions & Navigation Sidebar */}
            <div className="hidden lg:flex flex-col gap-4 bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm pb-2 border-b border-slate-100">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                <span>Quick Prompts</span>
              </div>
              <div className="space-y-2 overflow-y-auto max-h-[460px] pr-1">
                {QUICK_PROMPTS.map((qp, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(qp.text)}
                    disabled={loading}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-100 hover:border-blue-300 hover:bg-blue-50/60 transition-all text-xs group"
                  >
                    <div className="flex items-center gap-2 font-medium text-slate-800 group-hover:text-blue-700">
                      {qp.icon}
                      <span>{qp.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                      {qp.text}
                    </p>
                  </button>
                ))}
              </div>

              {/* Verified Health Badge */}
              <div className="mt-auto p-3 bg-slate-50 rounded-xl border border-slate-200/60 text-xs text-slate-500 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  For medical emergencies, always call emergency services (108 / 112) or visit the nearest clinic.
                </span>
              </div>
            </div>

            {/* Main Chat Area */}
            <div className="lg:col-span-3 flex flex-col bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
              {/* Messages viewport */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 max-h-[580px]">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${
                      msg.sender === "user" ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    {/* Avatar */}
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        msg.sender === "user"
                          ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                          : "bg-gradient-to-tr from-emerald-500 to-teal-600 text-white shadow-sm"
                      }`}
                    >
                      {msg.sender === "user" ? (
                        <span className="text-xs font-bold">You</span>
                      ) : (
                        <Bot className="w-4 h-4" />
                      )}
                    </div>

                    {/* Bubble */}
                    <div
                      className={`relative max-w-[85%] sm:max-w-[78%] px-4 py-3 rounded-2xl shadow-xs transition-all ${
                        msg.sender === "user"
                          ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-tr-none"
                          : "bg-slate-50 text-slate-800 border border-slate-200/80 rounded-tl-none"
                      }`}
                    >
                      <MessageRenderer
                        text={msg.text}
                        onNavigate={handleLinkNavigation}
                      />

                      {/* Bot Message Controls (Copy / Speech) */}
                      {msg.sender === "bot" && (
                        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-200/60 text-slate-400">
                          <button
                            onClick={() => handleCopy(msg.id, msg.text)}
                            className="p-1 hover:text-slate-600 hover:bg-slate-200/50 rounded transition-colors text-xs flex items-center gap-1"
                            title="Copy message"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-[10px] text-emerald-600">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span className="text-[10px]">Copy</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={() => toggleSpeech(msg.id, msg.text)}
                            className="p-1 hover:text-slate-600 hover:bg-slate-200/50 rounded transition-colors text-xs flex items-center gap-1"
                            title={speakingId === msg.id ? "Stop voice" : "Read aloud"}
                          >
                            {speakingId === msg.id ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                                <span className="text-[10px] text-red-500">Stop</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                <span className="text-[10px]">Listen</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* Loading indicator */}
                {loading && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 animate-spin" />
                    </div>
                    <div className="bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-2 text-xs text-slate-500 shadow-xs">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce"></div>
                        <div
                          className="w-2 h-2 rounded-full bg-purple-600 animate-bounce"
                          style={{ animationDelay: "0.15s" }}
                        ></div>
                        <div
                          className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce"
                          style={{ animationDelay: "0.3s" }}
                        ></div>
                      </div>
                      <span>Analyzing with Groq AI...</span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Speech recognition live status */}
              {(isListening || voiceTranscript) && (
                <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-4 py-2 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
                    <span>Listening to your voice...</span>
                    {voiceTranscript && (
                      <span className="bg-white/20 px-2 py-0.5 rounded font-mono">
                        "{voiceTranscript}"
                      </span>
                    )}
                  </div>
                  <button
                    onClick={toggleListening}
                    className="px-2 py-0.5 bg-white/20 hover:bg-white/30 rounded text-[11px]"
                  >
                    Done
                  </button>
                </div>
              )}

              {/* Mobile Quick Prompts Carousel */}
              <div className="lg:hidden px-4 py-2 bg-slate-50 border-t border-slate-100 flex gap-2 overflow-x-auto no-scrollbar">
                {QUICK_PROMPTS.slice(0, 4).map((qp, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(qp.text)}
                    className="shrink-0 px-2.5 py-1 bg-white border border-slate-200 rounded-full text-xs text-slate-700 hover:bg-blue-50 hover:border-blue-300 flex items-center gap-1.5"
                  >
                    {qp.icon}
                    <span>{qp.label}</span>
                  </button>
                ))}
              </div>

              {/* Input box */}
              <div className="p-3 sm:p-4 bg-white border-t border-slate-200/80">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-2"
                >
                  {/* Voice input button */}
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={toggleListening}
                      className={`p-3 rounded-xl transition-all shadow-xs ${
                        isListening
                          ? "bg-red-500 text-white animate-pulse"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                      title={isListening ? "Stop listening" : "Speak to chatbot"}
                    >
                      {isListening ? (
                        <MicOff className="w-5 h-5" />
                      ) : (
                        <Mic className="w-5 h-5" />
                      )}
                    </button>
                  )}

                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type symptoms, health questions or 'Machi fever ku enna pannanum?'..."
                    className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all"
                    disabled={loading}
                  />

                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="px-5 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md flex items-center gap-1.5"
                  >
                    <span>Send</span>
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  // ==========================================
  // RENDER: FLOATING WIDGET VIEW (Global)
  // ==========================================

  // If on the /chatbot route and this is the floating instance, don't show duplicate launcher
  if (isChatbotRoute) {
    return null;
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 w-14 h-14 sm:w-16 sm:h-16 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 transform hover:scale-105 z-50 ${
          isOpen
            ? "bg-slate-800 text-white rotate-90"
            : "bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white"
        }`}
        style={{
          boxShadow: "0 10px 30px -5px rgba(79, 70, 229, 0.5)",
        }}
        aria-label="Open AI Doctor Assistant Chat"
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <div className="relative">
            <Bot className="w-7 h-7 sm:w-8 sm:h-8" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full border-2 border-white animate-pulse" />
          </div>
        )}
      </button>

      {/* Floating Chat Drawer */}
      {isOpen && (
        <div
          className={`fixed bottom-24 right-4 sm:right-6 z-50 flex flex-col bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden transition-all duration-300 ${
            isExpanded
              ? "w-[94vw] sm:w-[600px] h-[82vh]"
              : "w-[92vw] sm:w-[390px] h-[540px]"
          }`}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white p-3.5 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-xs">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm">Gramin Care AI</h3>
                  <span className="text-[10px] font-semibold bg-emerald-500/30 text-emerald-200 px-1.5 py-0.2 rounded">
                    Groq
                  </span>
                </div>
                <p className="text-[11px] text-blue-100">AI Health Guide • Multi-lingual</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleClearChat}
                className="p-1.5 hover:bg-white/20 rounded-lg text-white/80 hover:text-white transition-colors"
                title="Clear conversation"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 hover:bg-white/20 rounded-lg text-white/80 hover:text-white transition-colors"
                title={isExpanded ? "Collapse" : "Expand"}
              >
                {isExpanded ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>

              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/20 rounded-lg text-white/80 hover:text-white transition-colors"
                title="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Prompts Chips Bar */}
          <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 flex gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_PROMPTS.map((qp, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(qp.text)}
                className="shrink-0 px-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 transition-colors flex items-center gap-1 shadow-2xs"
              >
                {qp.icon}
                <span>{qp.label}</span>
              </button>
            ))}
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/50 dark:bg-slate-900/50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-2 ${
                  msg.sender === "user" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold ${
                    msg.sender === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-emerald-500 text-white"
                  }`}
                >
                  {msg.sender === "user" ? "U" : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm shadow-2xs ${
                    msg.sender === "user"
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-tr-none"
                      : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 rounded-tl-none"
                  }`}
                >
                  <MessageRenderer
                    text={msg.text}
                    onNavigate={handleLinkNavigation}
                  />

                  {msg.sender === "bot" && (
                    <div className="flex items-center gap-2 mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-700 text-slate-400">
                      <button
                        onClick={() => handleCopy(msg.id, msg.text)}
                        className="hover:text-slate-600 dark:hover:text-slate-200 text-[10px] flex items-center gap-1"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span className="text-emerald-500">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => toggleSpeech(msg.id, msg.text)}
                        className="hover:text-slate-600 dark:hover:text-slate-200 text-[10px] flex items-center gap-1"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <VolumeX className="w-3 h-3 text-red-500 animate-pulse" />
                            <span className="text-red-500">Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-400 p-2">
                <Bot className="w-4 h-4 text-emerald-500 animate-spin" />
                <span>AI is thinking...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Voice Input Indicator */}
          {(isListening || voiceTranscript) && (
            <div className="bg-emerald-500 text-white px-3 py-1.5 text-xs flex items-center justify-between">
              <span className="animate-pulse">Listening... {voiceTranscript}</span>
              <button
                onClick={toggleListening}
                className="underline text-[10px]"
              >
                Done
              </button>
            </div>
          )}

          {/* Input Box */}
          <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-1.5"
            >
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`p-2 rounded-xl transition-colors ${
                    isListening
                      ? "bg-red-500 text-white animate-pulse"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                  title="Voice input"
                >
                  <Mic className="w-4 h-4" />
                </button>
              )}

              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about symptoms, diet, hospitals..."
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                disabled={loading}
              />

              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl disabled:opacity-40 transition-opacity"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Chatbot;