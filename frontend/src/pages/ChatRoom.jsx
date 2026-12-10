// src/pages/ChatRoom.jsx
import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  Send,
  Paperclip,
  Smile,
  Mic,
  MicOff,
  Phone,
  Video,
  Info,
  ArrowLeft,
  Search,
  Check,
  CheckCheck,
  Clock,
  Calendar,
  Image as ImageIcon,
  FileText,
  ShieldCheck,
  User,
  MoreVertical,
  CalendarCheck
} from "lucide-react";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer";
import { chatService } from "../services/chatService";
import { doctorService, INITIAL_DOCTORS } from "../services/doctorService";
import { getCurrentUser } from "../utils/roomUtils";
import AppointmentBookingModal from "../components/AppointmentBookingModal";

export default function ChatRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentUser = getCurrentUser();

  const [activeRoomId, setActiveRoomId] = useState(roomId || "doc-1");
  const [conversations, setConversations] = useState([]);
  const [currentDoctor, setCurrentDoctor] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [showDoctorDetails, setShowDoctorDetails] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  // Sync active room when URL param changes
  useEffect(() => {
    if (roomId) {
      setActiveRoomId(roomId);
    }
  }, [roomId]);

  // Load conversations list
  const loadConversations = async () => {
    const list = await chatService.getConversations(currentUser?.id);
    setConversations(list);
  };

  // Load active doctor & messages
  const loadActiveChat = async (rId) => {
    const doc = await doctorService.getDoctorById(rId);
    setCurrentDoctor(doc);
    const msgs = await chatService.getMessages(rId);
    setMessages(msgs);
    chatService.markAsRead(rId);
  };

  useEffect(() => {
    loadConversations();
    loadActiveChat(activeRoomId);

    // Subscribe to real-time incoming messages
    const unsubscribe = chatService.subscribe((newMsg) => {
      if (newMsg.roomId === activeRoomId) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
        chatService.markAsRead(activeRoomId);
      }
      loadConversations();
    });

    return () => unsubscribe();
  }, [activeRoomId]);

  // Auto scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Handle Speech-to-Text via Web Speech API
  const toggleSpeechRecognition = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Speech recognition is not supported in this browser. Please type your message.");
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsRecording(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setIsRecording(false);
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputText.trim()) return;

    const textToSend = inputText;
    setInputText("");

    await chatService.sendMessage({
      roomId: activeRoomId,
      senderId: currentUser?.id || "patient",
      senderName: currentUser?.user_metadata?.full_name || currentUser?.name || "Patient",
      senderType: "patient",
      text: textToSend
    });
  };

  const handleSendAttachment = (type, title) => {
    setAttachmentMenuOpen(false);
    chatService.sendMessage({
      roomId: activeRoomId,
      senderId: currentUser?.id || "patient",
      senderName: currentUser?.name || "Patient",
      senderType: "patient",
      text: `📎 Shared [${type.toUpperCase()}]: ${title}`,
      attachment: { type, title, url: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=400" }
    });
  };

  const formatMessageTime = (timestamp) => {
    if (!timestamp) return "";
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatMessageDate = (timestamp) => {
    if (!timestamp) return "";
    const d = new Date(timestamp);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return "Today";
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const filteredConversations = conversations.filter((c) =>
    c.doctor.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    c.doctor.specialization.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 font-sans">
      <Header user={currentUser} />

      <main className="flex-1 max-w-7xl w-full mx-auto p-2 sm:p-4 lg:p-6 flex flex-col">
        <div className="bg-white rounded-3xl shadow-xl border border-gray-200 flex-1 flex overflow-hidden min-h-[750px] max-h-[85vh]">
          
          {/* LEFT SIDEBAR: DOCTOR CONVERSATIONS */}
          <div
            className={`w-full md:w-80 lg:w-96 border-r border-gray-200 flex flex-col bg-white ${
              roomId && "hidden md:flex"
            }`}
          >
            {/* Sidebar Header */}
            <div className="p-4 border-b border-gray-100 bg-slate-50/70">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold text-gray-900">Doctor Messages</h2>
                <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full">
                  Real-time
                </span>
              </div>

              {/* Search Doctors */}
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search doctor or specialty..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Conversation List */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
              {filteredConversations.map((conv) => {
                const isActive = conv.roomId === activeRoomId;

                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      setActiveRoomId(conv.roomId);
                      navigate(`/chat/${conv.roomId}`);
                    }}
                    className={`p-3.5 sm:p-4 flex items-center gap-3 cursor-pointer transition-all ${
                      isActive ? "bg-blue-50/80 border-l-4 border-blue-600" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      <img
                        src={conv.doctor.image}
                        alt={conv.doctor.name}
                        className="w-12 h-12 rounded-2xl object-cover border border-gray-200"
                      />
                      {conv.isOnline && (
                        <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"></span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <h4 className="text-xs font-bold text-gray-900 truncate">{conv.doctor.name}</h4>
                        <span className="text-[10px] text-gray-400">
                          {formatMessageTime(conv.lastMessageTime)}
                        </span>
                      </div>
                      <p className="text-[11px] text-blue-600 font-medium mb-1 truncate">
                        {conv.doctor.specialization}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{conv.lastMessage}</p>
                    </div>

                    {conv.unreadCount > 0 && (
                      <span className="w-5 h-5 bg-blue-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT CHAT AREA */}
          <div className="flex-1 flex flex-col bg-slate-50/50">
            {currentDoctor ? (
              <>
                {/* Chat Top Header */}
                <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-gray-200 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => navigate("/find-doctor")}
                      className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-full"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>

                    <div className="relative cursor-pointer" onClick={() => setShowDoctorDetails(!showDoctorDetails)}>
                      <img
                        src={currentDoctor.image}
                        alt={currentDoctor.name}
                        className="w-11 h-11 rounded-2xl object-cover border border-gray-200"
                      />
                      {currentDoctor.availableNow && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full"></span>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-sm text-gray-900">{currentDoctor.name}</h3>
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                      </div>
                      <p className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        {currentDoctor.availableNow ? "Online & Ready" : "Available for Chat"} • {currentDoctor.specialization}
                      </p>
                    </div>
                  </div>

                  {/* Header Actions */}
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      onClick={() => setIsBookingOpen(true)}
                      className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-teal-600 text-white rounded-xl text-xs font-bold hover:shadow-md flex items-center gap-1.5"
                    >
                      <CalendarCheck className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Book Slot</span>
                    </button>

                    <button
                      onClick={() => navigate(`/video-setup/${currentDoctor.id}`)}
                      title="Start Video Call"
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                    >
                      <Video className="w-5 h-5" />
                    </button>

                    <button
                      onClick={() => setShowDoctorDetails(!showDoctorDetails)}
                      title="Doctor Info"
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                    >
                      <Info className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Quick Info Drawer (collapsible) */}
                {showDoctorDetails && (
                  <div className="bg-blue-50/90 border-b border-blue-100 p-4 text-xs text-gray-700 animate-in slide-in-from-top duration-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-gray-900">{currentDoctor.hospital}</span>
                        <p className="text-gray-600 mt-0.5">{currentDoctor.about}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="bg-white px-2.5 py-1 rounded-lg border border-blue-200 font-semibold text-blue-800">
                          Fee: ₹{currentDoctor.price}
                        </span>
                        <button
                          onClick={() => navigate(`/doctor/${currentDoctor.id}`)}
                          className="text-blue-600 font-bold underline hover:text-blue-800"
                        >
                          View Full Bio
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Messages Feed */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                  {/* Medical Disclaimer Pill */}
                  <div className="flex justify-center">
                    <div className="bg-amber-50 border border-amber-200/70 text-amber-800 text-[11px] px-3.5 py-1 rounded-full flex items-center gap-1.5 shadow-sm">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                      <span>Encrypted Clinical Consultation • Medical advice is decision support</span>
                    </div>
                  </div>

                  {messages.map((msg, idx) => {
                    const isPatient = msg.senderType === "patient";
                    const showDateHeader =
                      idx === 0 ||
                      formatMessageDate(messages[idx - 1].timestamp) !== formatMessageDate(msg.timestamp);

                    return (
                      <React.Fragment key={msg.id || idx}>
                        {showDateHeader && (
                          <div className="flex justify-center my-3">
                            <span className="bg-gray-200/70 text-gray-600 text-[10px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full">
                              {formatMessageDate(msg.timestamp)}
                            </span>
                          </div>
                        )}

                        <div className={`flex ${isPatient ? "justify-end" : "justify-start"}`}>
                          <div className={`flex items-end gap-2 max-w-[85%] sm:max-w-md ${isPatient ? "flex-row-reverse" : "flex-row"}`}>
                            {!isPatient && (
                              <img
                                src={currentDoctor.image}
                                alt={currentDoctor.name}
                                className="w-7 h-7 rounded-full object-cover flex-shrink-0 mb-1 border border-gray-200"
                              />
                            )}

                            <div
                              className={`p-3.5 rounded-3xl shadow-sm relative text-sm ${
                                isPatient
                                  ? "bg-gradient-to-br from-blue-600 to-teal-600 text-white rounded-br-sm"
                                  : "bg-white text-gray-800 border border-gray-200/80 rounded-bl-sm"
                              }`}
                            >
                              {!isPatient && (
                                <p className="text-[10px] font-bold text-blue-600 mb-1">
                                  {currentDoctor.name}
                                </p>
                              )}

                              <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                              {/* Attachment preview if present */}
                              {msg.attachment && (
                                <div className="mt-2 p-2 bg-black/10 rounded-xl flex items-center gap-2 text-xs">
                                  <FileText className="w-4 h-4" />
                                  <span className="truncate">{msg.attachment.title}</span>
                                </div>
                              )}

                              <div className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${isPatient ? "text-blue-100" : "text-gray-400"}`}>
                                <span>{formatMessageTime(msg.timestamp)}</span>
                                {isPatient && (
                                  <CheckCheck className="w-3.5 h-3.5 text-teal-200" />
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}

                  {/* Typing indicator */}
                  {isTyping && (
                    <div className="flex items-center gap-2 text-gray-400 text-xs">
                      <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-[10px]">
                        💬
                      </div>
                      <span>{currentDoctor.name} is typing...</span>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Symptom Chips */}
                <div className="px-4 py-1.5 bg-white border-t border-gray-100 flex gap-2 overflow-x-auto scrollbar-thin">
                  {[
                    "I have fever since yesterday",
                    "Need prescription review",
                    "Blood pressure reading: 130/85",
                    "When can we do a video consult?"
                  ].map((preset, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setInputText(preset)}
                      className="px-3 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-gray-600 text-xs rounded-full whitespace-nowrap transition-colors border border-gray-200/60"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                {/* Message Input Bar */}
                <div className="p-3 sm:p-4 bg-white border-t border-gray-200 relative">
                  {/* Attachment popup */}
                  {attachmentMenuOpen && (
                    <div className="absolute bottom-16 left-4 bg-white rounded-2xl shadow-xl border border-gray-200 p-2 flex flex-col gap-1 text-xs font-semibold z-20 animate-in fade-in zoom-in-95">
                      <button
                        onClick={() => handleSendAttachment("prescription", "Prescription_Record.pdf")}
                        className="px-3 py-2 rounded-xl hover:bg-slate-100 flex items-center gap-2 text-gray-700"
                      >
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span>Medical Prescription</span>
                      </button>
                      <button
                        onClick={() => handleSendAttachment("image", "Skin_Lesion_Photo.jpg")}
                        className="px-3 py-2 rounded-xl hover:bg-slate-100 flex items-center gap-2 text-gray-700"
                      >
                        <ImageIcon className="w-4 h-4 text-emerald-600" />
                        <span>Upload Symptom Photo</span>
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAttachmentMenuOpen(!attachmentMenuOpen)}
                      className="p-2.5 text-gray-500 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      <Paperclip className="w-5 h-5" />
                    </button>

                    <button
                      type="button"
                      onClick={toggleSpeechRecognition}
                      className={`p-2.5 rounded-xl transition-all ${
                        isRecording
                          ? "bg-rose-500 text-white animate-pulse"
                          : "text-gray-500 hover:text-blue-600 hover:bg-slate-100"
                      }`}
                      title="Voice input Speech-to-Text"
                    >
                      {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    </button>

                    <input
                      type="text"
                      placeholder={isRecording ? "Listening to your voice..." : "Type your health concern or symptoms..."}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      className="flex-1 py-3 px-4 bg-slate-50 border border-gray-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />

                    <button
                      type="submit"
                      disabled={!inputText.trim()}
                      className={`p-3 rounded-2xl text-white font-bold transition-all shadow-md ${
                        inputText.trim()
                          ? "bg-gradient-to-r from-blue-600 to-teal-600 hover:scale-105 shadow-blue-500/20"
                          : "bg-gray-300 cursor-not-allowed"
                      }`}
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center">
                <User className="w-16 h-16 mb-4 text-gray-300" />
                <h3 className="text-lg font-bold text-gray-700">Select a Doctor to Chat</h3>
                <p className="text-xs text-gray-500 max-w-sm mt-1">
                  Choose from your consultation list on the left to start encrypted, real-time messaging with your healthcare specialist.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Appointment Modal from Chat */}
      {currentDoctor && (
        <AppointmentBookingModal
          doctor={currentDoctor}
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
        />
      )}

      <Footer />
    </div>
  );
}
