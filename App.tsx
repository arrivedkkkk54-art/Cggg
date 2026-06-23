import { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  Plus,
  Trash2,
  Send,
  Sparkles,
  Smile,
  User,
  Heart,
  Compass,
  MessageCircle,
  Coffee,
  HelpCircle,
  Brain,
  History,
  X,
  Menu,
  Check,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from "lucide-react";
import { Message, ChatSession } from "./types";

// Vibe types representing Ravi's different emotional styles
interface Vibe {
  id: string;
  name: string;
  emoji: string;
  description: string;
  accentClass: string;
  bgAccent: string;
  textAccent: string;
  systemHint: string;
}

const VIBES: Vibe[] = [
  {
    id: "cozy",
    name: "Cozy & Warm",
    emoji: "☕",
    description: "Supportive, kind, and deeply empathetic. Like a warm cup of cider on a rainy evening.",
    accentClass: "border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-900",
    bgAccent: "bg-amber-500",
    textAccent: "text-amber-700",
    systemHint: "[Vibe hint: Be exceptionally warm, highly empathetic, supportive, and gentle. Ask thoughtful questions about how the user is feeling.]"
  },
  {
    id: "curious",
    name: "Curious Explorer",
    emoji: "🧭",
    description: "Engaged, thoughtful, and analytical. Ready to delve into deep questions, theories, and ideas.",
    accentClass: "border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-900",
    bgAccent: "bg-emerald-500",
    textAccent: "text-emerald-700",
    systemHint: "[Vibe hint: Be intellectual, deeply curious, and open-minded. Bring up interesting perspectives and encourage deep reflection.]"
  },
  {
    id: "witty",
    name: "Witty Companion",
    emoji: "✨",
    description: "Lighthearted, smart, and quick. Ready with smooth banter, gentle humor, and fun analogies.",
    accentClass: "border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/80 text-indigo-900",
    bgAccent: "bg-indigo-500",
    textAccent: "text-indigo-700",
    systemHint: "[Vibe hint: Keep things punchy, smart, cleverly humorous, and friendly. Use fun analogies and maintain high spirits.]"
  }
];

const PRESETS = [
  {
    label: "Explore a cool idea",
    prompt: "I'd love to learn about something fascinating. Give me a mind-expanding theory or concept in simple terms!",
    icon: Compass,
    color: "text-blue-500 bg-blue-50"
  },
  {
    label: "Need a warm pep talk",
    prompt: "Honestly, I've had a busy day and could use some comforting words or a positive perspective.",
    icon: Heart,
    color: "text-rose-500 bg-rose-50"
  },
  {
    label: "Debate a classic dilemma",
    prompt: "Let's do a fast, friendly debate. Red pill or blue pill? Or maybe are we living in a simulation? Give me your best take!",
    icon: Brain,
    color: "text-purple-500 bg-purple-50"
  },
  {
    label: "Help me brainstorm",
    prompt: "I'm looking to dream up a cozy project or creative hobby. What's something interesting I could try building or writing?",
    icon: Coffee,
    color: "text-amber-500 bg-amber-50"
  }
];

const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      return typeof window !== "undefined" && window.localStorage ? localStorage.getItem(key) : null;
    } catch (e) {
      console.warn("Storage item read failed or is blocked inside iframe:", e);
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        localStorage.setItem(key, value);
      }
    } catch (e) {
      console.warn("Storage item write failed or is blocked inside iframe:", e);
    }
  }
};

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [inputMessage, setInputMessage] = useState("");
  const [currentVibe, setCurrentVibe] = useState<Vibe>(VIBES[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [avatarFace, setAvatarFace] = useState<"happy" | "wonder" | "talking" | "neutral">("happy");
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load chats on mount
  useEffect(() => {
    try {
      const stored = safeStorage.getItem("ravi_ai_sessions");
      if (stored) {
        const parsed = JSON.parse(stored) as ChatSession[];
        if (parsed.length > 0) {
          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
        } else {
          // If empty array, build initial empty session
          createNewSession();
        }
      } else {
        createNewSession();
      }
    } catch (e) {
      console.error("Error reading localStorage:", e);
      createNewSession();
    }
  }, []);

  // Sync to database/local storage when sessions change
  useEffect(() => {
    if (sessions.length > 0) {
      safeStorage.setItem("ravi_ai_sessions", JSON.stringify(sessions));
    }
  }, [sessions]);

  // Scroll to bottom on updates
  useEffect(() => {
    try {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    } catch (e) {
      console.warn("scrollIntoView smooth failed, retrying plain scroll:", e);
      try {
        messagesEndRef.current?.scrollIntoView();
      } catch (_) {}
    }
  }, [sessions, activeSessionId, isLoading]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: Math.random().toString(36).substring(2, 9),
      title: `Chit-chat ${new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`,
      messages: [
        {
          id: "welcome",
          role: "assistant",
          content: "Hey there! I am Ravi AI, your friendly companion. What's on your mind today? Let me know if you want to chat, brainstorm, or explore something fun together.",
          timestamp: new Date().toISOString()
        }
      ],
      createdAt: new Date().toISOString()
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = sessions.filter((s) => s.id !== id);
    if (updated.length === 0) {
      // Don't leave database completely empty
      const newSession: ChatSession = {
        id: Math.random().toString(36).substring(2, 9),
        title: "Fresh Chat",
        messages: [
          {
            id: "welcome",
            role: "assistant",
            content: "Hey there! I am Ravi AI. Let me know what you want to talk about or brainstorm!",
            timestamp: new Date().toISOString()
          }
        ],
        createdAt: new Date().toISOString()
      };
      setSessions([newSession]);
      setActiveSessionId(newSession.id);
    } else {
      setSessions(updated);
      if (activeSessionId === id) {
        setActiveSessionId(updated[0].id);
      }
    }
  };

  const handleRenameSession = (id: string, e: React.FormEvent) => {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }
    if (editingSessionId !== id) return;
    if (!editingTitle.trim()) {
      setEditingSessionId(null);
      return;
    }
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title: editingTitle.trim() } : s))
    );
    setEditingSessionId(null);
  };

  const triggerRenameMode = (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(id);
    setEditingTitle(title);
  };

  const isSendingRef = useRef(false);

  const handleSendMessage = async (textToSend?: string) => {
    const rawText = textToSend !== undefined ? textToSend : inputMessage;
    if (!rawText.trim() || isLoading || isSendingRef.current) return;

    isSendingRef.current = true;
    setIsLoading(true);

    if (textToSend === undefined) {
      setInputMessage("");
    }

    const userMsg: Message = {
      id: Math.random().toString(36).substring(2, 9),
      role: "user",
      content: rawText,
      timestamp: new Date().toISOString()
    };

    // Find active or fallback session synchronously to preserve message sequence
    const currentSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
    if (!currentSession) {
      setIsLoading(false);
      isSendingRef.current = false;
      return;
    }

    const updatedMsgs = [...currentSession.messages, userMsg];
    const targetSessionId = currentSession.id;

    // Update active session with User Message
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id === targetSessionId) {
          // Dynamically auto-rename chit-chat title if it's the initial default title and message is the first user msg
          const title = s.title.startsWith("Chit-chat") && s.messages.length <= 1 
            ? (rawText.length > 25 ? rawText.substring(0, 25) + "..." : rawText)
            : s.title;
          return { ...s, title, messages: updatedMsgs };
        }
        return s;
      })
    );

    setAvatarFace("talking");

    // Dynamic avatar faces during active processing
    const faceInterval = setInterval(() => {
      const faces: Array<"happy" | "wonder" | "neutral"> = ["happy", "wonder", "neutral"];
      setAvatarFace(faces[Math.floor(Math.random() * faces.length)]);
    }, 1500);

    try {
      // Filter out any error messages or connection fail lines from history so Gemini is clean
      const cleanHistory = updatedMsgs.filter((m) => {
        if (m.isError) return false;
        const bodyLower = m.content.toLowerCase();
        // Additional safe-guarding against local/server crash text strings
        if (bodyLower.includes("unexpected token") || 
            bodyLower.includes("thinking core hit") || 
            bodyLower.includes("signal wavered") ||
            bodyLower.includes("<!doctype")) {
          return false;
        }
        return true;
      });

      // Prepare full prompt chain with system vibe details
      const payloadMessages = cleanHistory.map((m) => ({
        role: m.role,
        content: m.role === "user" ? `${m.content}` : m.content
      }));

      // Append Ravi's active mood direction to the last message for state proxy context alignment
      if (payloadMessages.length > 0) {
        const lastMsgIdx = payloadMessages.length - 1;
        payloadMessages[lastMsgIdx].content = `${payloadMessages[lastMsgIdx].content}\n\n${currentVibe.systemHint}`;
      }

      let res;
      let data = null;
      let lastFetchError: any = null;
      const maxClientRetries = 3;

      for (let attempt = 1; attempt <= maxClientRetries; attempt++) {
        try {
          res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: payloadMessages })
          });

          if (!res.ok) {
            let errMsg = "Oops, my thinking core hit a little bump. Could you try asking me that again?";
            try {
              const contentType = res.headers.get("content-type");
              if (contentType && contentType.includes("application/json")) {
                const errData = await res.json();
                if (errData && errData.error) {
                  errMsg = errData.error;
                }
              }
            } catch (_) {}

            const isDemandStr = errMsg.toLowerCase().includes("demand") || errMsg.toLowerCase().includes("experience") || errMsg.toLowerCase().includes("limit") || errMsg.toLowerCase().includes("temporary");
            if (isDemandStr && attempt < maxClientRetries) {
              console.warn(`[Client Retry] Server rate limit/demand error (attempt ${attempt}). Retrying in ${attempt * 1.5}s...`);
              await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
              continue;
            } else {
              throw new Error(errMsg);
            }
          }

          const contentType = res.headers.get("content-type");
          if (!contentType || !contentType.includes("application/json")) {
            throw new Error("My signal wavered for a second there. Let's pick back up! What were you saying?");
          }

          data = await res.json();
          break; // successfully fetched and parsed!
        } catch (err: any) {
          lastFetchError = err;
          const errMsgStr = String(err.message || "");
          const isNetworkError = errMsgStr.includes("Failed to fetch") || errMsgStr.includes("network") || errMsgStr.includes("fetch");
          if (isNetworkError && attempt < maxClientRetries) {
            console.warn(`[Client Retry] Network/fetch error (attempt ${attempt}). Retrying in ${attempt * 1500}ms...`);
            await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
          } else {
            throw err;
          }
        }
      }

      const botResponse: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "assistant",
        content: (data && data.content) || "I am listening. What is on your mind?",
        timestamp: new Date().toISOString()
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId ? { ...s, messages: [...s.messages, botResponse] } : s
        )
      );
      setAvatarFace("happy");
    } catch (err: any) {
      console.error("Chat communication failure caught after retries:", err);
      
      let finalErrMsg = "Oops, my thinking core hit a little bump. Could you try asking me that again?";
      const errMsgStr = String(err.message || "");
      if (
        !errMsgStr.includes("bump") && 
        !errMsgStr.includes("signal") && 
        (errMsgStr.includes("token") || 
         errMsgStr.includes("JSON") || 
         errMsgStr.includes("fetch") || 
         errMsgStr.includes("Failed to") || 
         errMsgStr.includes("network") || 
         errMsgStr.includes("Unexpected") ||
         errMsgStr.includes("<!doctype"))
      ) {
        finalErrMsg = "My signal wavered for a second there. Let's pick back up! What were you saying?";
      } else {
        finalErrMsg = errMsgStr || finalErrMsg;
      }

      const errorMsg: Message = {
        id: Math.random().toString(36).substring(2, 9),
        role: "assistant",
        content: finalErrMsg,
        timestamp: new Date().toISOString(),
        isError: true
      };
      
      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId ? { ...s, messages: [...s.messages, errorMsg] } : s
        )
      );
      setAvatarFace("neutral");
    } finally {
      clearInterval(faceInterval);
      setIsLoading(false);
      isSendingRef.current = false;
    }
  };

  // Safe and beautiful custom text/markdown renderer to support bold, list bullets, code blocks, and smart links
  const renderFormattedMessage = (text: any) => {
    const safeText = typeof text === "string" ? text : String(text || "");
    const lines = safeText.split("\n");
    return lines.map((line, lineIdx) => {
      // Empty line check
      if (line.trim() === "") {
        return <div key={lineIdx} className="h-2" />;
      }

      // Check if line is a bullet item
      if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
        const cleanContent = line.replace(/^[-*]\s+/, "");
        return (
          <li key={lineIdx} className="ml-4 pl-1 list-disc text-slate-800 leading-relaxed font-sans mt-1">
            {formatInlineText(cleanContent)}
          </li>
        );
      }

      // Check if it's a code block
      if (line.startsWith("```")) {
        return null; // For simplicity, we just frame the lines in between, or format inline code beautifully.
      }

      return (
        <p key={lineIdx} className="text-slate-800 leading-relaxed font-sans mb-2.5 break-words">
          {formatInlineText(line)}
        </p>
      );
    });
  };

  const formatInlineText = (text: any) => {
    const safeText = typeof text === "string" ? text : String(text || "");
    // Basic bold parsing matching **text**
    const parts = safeText.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={index} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={index} className="px-1.5 py-0.5 rounded text-xs bg-slate-100 font-mono text-pink-600 font-medium">
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 font-sans flex overflow-hidden">
      {/* SIDEBAR FOR CHAT SESSIONS */}
      <aside
        id="sidebar"
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-white border-r border-[#EFEFEA] flex flex-col transition-transform duration-300 transform md:relative md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-[#EFEFEA] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center text-white font-display font-bold text-sm shadow-sm">
              R
            </div>
            <div>
              <h2 className="font-display font-semibold text-slate-900 tracking-tight text-sm leading-tight">Ravi AI</h2>
              <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full inline-block mt-0.5 font-medium">
                ● ACTIVE SESSION
              </span>
            </div>
          </div>
          <button
            id="close-sidebar-btn"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-[#FAF9F6]"
          >
            <X size={18} />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="p-4">
          <button
            id="new-chat-btn"
            onClick={createNewSession}
            className="w-full flex items-center justify-center gap-2 bg-[#1E293B] hover:bg-slate-800 text-white font-display text-xs font-semibold py-2.5 px-4 rounded-xl transition-all duration-200 shadow-sm"
          >
            <Plus size={15} />
            Start Fresh Conversation
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto px-3 space-y-1.5 pb-4">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider font-display">CHATS</span>
            <span className="text-[10px] font-mono text-slate-400 font-medium">
              {sessions.length} recorded
            </span>
          </div>

          {sessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const isEditing = editingSessionId === session.id;

            return (
              <div
                key={session.id}
                id={`session-card-${session.id}`}
                onClick={() => {
                  setActiveSessionId(session.id);
                  if (window.innerWidth < 768) {
                    setSidebarOpen(false);
                  }
                }}
                className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all duration-150 relative ${
                  isActive
                    ? "bg-[#FAF9F6] border border-[#E9E9E0] text-slate-900 font-medium shadow-sm"
                    : "hover:bg-slate-50 border border-transparent text-slate-600"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <MessageSquare
                    size={15}
                    className={isActive ? "text-slate-800 shrink-0" : "text-slate-400 shrink-0"}
                  />
                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleRenameSession(session.id, e)}
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1 mr-2"
                    >
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onBlur={(e) => handleRenameSession(session.id, e as any)}
                        autoFocus
                        className="w-full text-xs bg-white border border-slate-300 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-slate-500 font-sans"
                      />
                    </form>
                  ) : (
                    <span className="text-xs truncate font-medium">
                      {session.title}
                    </span>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      id={`rename-btn-${session.id}`}
                      onClick={(e) => triggerRenameMode(session.id, session.title, e)}
                      title="Rename Chat"
                      className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200"
                    >
                      <Smile size={12} />
                    </button>
                    <button
                      id={`delete-btn-${session.id}`}
                      onClick={(e) => deleteSession(session.id, e)}
                      title="Delete Chat"
                      className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Active Vibe Panel */}
        <div className="p-4 border-t border-[#EFEFEA] bg-[#FAF9F6]">
          <span className="text-[10px] font-semibold text-slate-400 tracking-wider font-display block mb-2">
            RAVI'S VIBE PROFILE
          </span>
          <div className="space-y-1.5">
            {VIBES.map((v) => {
              const isSelected = v.id === currentVibe.id;
              return (
                <button
                  key={v.id}
                  id={`vibe-${v.id}`}
                  onClick={() => setCurrentVibe(v)}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-xl text-left border transition-all text-xs ${
                    isSelected
                      ? `${v.accentClass} ring-1 ring-offset-1 ring-slate-200 shadow-sm font-semibold`
                      : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-white"
                  }`}
                >
                  <span className="text-sm">{v.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{v.name}</div>
                  </div>
                  {isSelected && <Check size={12} className="shrink-0 text-slate-800" />}
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* MAIN CONVERSATION FRAME */}
      <main className="flex-1 flex flex-col min-w-0 relative h-screen">
        {/* Top Header */}
        <header className="h-16 border-b border-[#EFEFEA] bg-white flex items-center justify-between px-4 sticky top-0 z-30 shadow-none">
          <div className="flex items-center gap-3">
            <button
              id="sidebar-toggle-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-[#FAF9F6]"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-mono font-medium text-slate-500">
                Connected with <span className="font-semibold text-slate-800">Ravi AI</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex flex-col items-end text-right">
              <span className="text-xs font-semibold text-slate-800 font-display">
                Ravi's Current Vibe:
              </span>
              <span className={`text-[10px] font-semibold flex items-center gap-1 ${currentVibe.textAccent}`}>
                {currentVibe.emoji} {currentVibe.name}
              </span>
            </div>
            
            {/* Soft avatar visualization */}
            <div className="w-10 h-10 rounded-full border border-slate-200 bg-[#FAF9F6] flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              <div className="text-xl">
                {avatarFace === "happy" && "🤖"}
                {avatarFace === "wonder" && "🤔"}
                {avatarFace === "talking" && "💬"}
                {avatarFace === "neutral" && "🙂"}
              </div>
            </div>
          </div>
        </header>

        {/* Messaging Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8 space-y-6">
          <div className="max-w-3xl mx-auto space-y-6">
            
            {/* Welcome banner at the very top of each fresh chat session */}
            {activeSession && activeSession.messages.length <= 1 && (
              <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#EFEFEA] shadow-sm space-y-6 text-center max-w-2xl mx-auto my-4 transition-all hover:shadow-md">
                <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mx-auto text-3xl animate-bounce">
                  ✨
                </div>
                <div className="space-y-2">
                  <h1 className="font-display font-medium text-2xl text-slate-900 tracking-tight">
                    Let's chat about anything & everything.
                  </h1>
                  <p className="text-slate-500 text-xs font-sans leading-relaxed max-w-md mx-auto">
                    I am configured to be warm, intelligent, empathetic, and curious. Give me a try by clicking any suggestible starter below, or just say hello!
                  </p>
                </div>

                {/* Carousel or grid of warm context prompts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                  {PRESETS.map((p, idx) => {
                    const Icon = p.icon;
                    return (
                      <button
                        key={idx}
                        id={`preset-btn-${idx}`}
                        onClick={() => handleSendMessage(p.prompt)}
                        className="text-left p-3.5 border border-[#EFEFEA] hover:border-slate-300 bg-slate-50/50 hover:bg-[#FAF9F6] rounded-2xl transition-all duration-200 group flex items-start gap-3"
                      >
                        <div className={`p-2 rounded-xl shrink-0 ${p.color}`}>
                          <Icon size={16} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-800 font-display group-hover:text-slate-900">
                            {p.label}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5 font-sans truncate w-44">
                            {p.prompt}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Conversation Flow */}
            {activeSession && activeSession.messages.map((m, index) => {
              const isRavi = m.role === "assistant";
              return (
                <div
                  key={m.id || index}
                  className={`flex gap-4 ${isRavi ? "justify-start" : "justify-end"} items-start`}
                >
                  {isRavi && (
                    <div className="w-8 h-8 rounded-full border border-slate-200 bg-white flex items-center justify-center text-sm shadow-sm font-display shrink-0 mt-0.5">
                      🤖
                    </div>
                  )}

                  <div className="max-w-[85%] sm:max-w-[75%] space-y-1">
                    <div
                      className={`p-4 rounded-2xl shadow-sm border transition-all text-sm ${
                        isRavi
                          ? m.isError
                            ? "bg-rose-50 border-rose-200 text-rose-950 rounded-tl-none"
                            : "bg-white border-[#EFEFEA] text-slate-800 rounded-tl-none"
                          : `${currentVibe.bgAccent} text-white border-transparent rounded-tr-none hover:opacity-95 shadow-md`
                      }`}
                    >
                      {isRavi ? (
                        <div className="message-content">
                          {renderFormattedMessage(m.content)}
                        </div>
                      ) : (
                        <p className="whitespace-pre-line leading-relaxed break-words font-sans selection:bg-slate-300">
                          {m.content}
                        </p>
                      )}
                    </div>

                    <div className={`flex items-center gap-1.5 text-[9px] text-[#A3A39C] px-1 ${!isRavi && "justify-end"}`}>
                      {isRavi ? (
                        <>
                          <Sparkles size={9} className={currentVibe.textAccent} />
                          <span className="font-medium font-mono">
                            Ravi ({currentVibe.name})
                          </span>
                        </>
                      ) : (
                        <>
                          <User size={9} />
                          <span className="font-medium">You</span>
                        </>
                      )}
                      <span>•</span>
                      <span className="font-mono">
                        {new Date(m.timestamp || new Date()).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </span>
                    </div>
                  </div>

                  {!isRavi && (
                    <div className="w-8 h-8 rounded-full border border-slate-200 bg-white flex items-center justify-center text-sm shadow-sm shrink-0 font-sans mt-0.5">
                      👤
                    </div>
                  )}
                </div>
              );
            })}

            {/* Processing State Anim */}
            {isLoading && (
              <div className="flex gap-4 justify-start items-start">
                <div className="w-8 h-8 rounded-full border border-slate-200 bg-white flex items-center justify-center text-sm shadow-sm shrink-0">
                  🤖
                </div>
                <div className="max-w-[75%] space-y-1">
                  <div className="bg-white border border-[#EFEFEA] p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                    <div className="flex space-x-1.5 items-center">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                    <span className="text-xs text-slate-400 font-medium ml-1">
                      Ravi is formulating thoughts...
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Controls Bar */}
        <footer className="p-4 md:p-6 bg-white border-t border-[#EFEFEA] sticky bottom-0 z-30">
          <div className="max-w-3xl mx-auto">
            {/* Quick Helper Tips */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono">
                  PRO TIP
                </span>
                <span className="text-[10px] text-slate-500 font-sans">
                  Change my vibe in the sidebar to match your conversation preference!
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-mono">
                  Models used: gemini-3.5-flash
                </span>
              </div>
            </div>

            {/* Message form */}
            <form
              id="message-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="relative flex items-center gap-2 bg-[#FAF9F6] border border-[#E9E9E0] p-1.5 rounded-2xl focus-within:ring-2 focus-within:ring-slate-300 focus-within:border-slate-400 transition-all duration-200"
            >
              <input
                id="message-input"
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={`Ask Ravi anything in a "${currentVibe.name}" tone...`}
                disabled={isLoading}
                className="flex-1 bg-transparent px-3 py-2.5 text-sm focus:outline-none placeholder-slate-400 font-sans text-slate-900 disabled:opacity-50"
              />
              <button
                id="send-message-btn"
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className={`p-2.5 md:p-3 rounded-xl flex items-center justify-center transition-all duration-200 ${
                  inputMessage.trim() && !isLoading
                    ? `${currentVibe.bgAccent} hover:opacity-90 text-white shadow-sm`
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                }`}
              >
                <Send size={15} />
              </button>
            </form>
          </div>
        </footer>
      </main>
    </div>
  );
}
