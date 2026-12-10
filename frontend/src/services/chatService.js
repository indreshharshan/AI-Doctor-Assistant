// src/services/chatService.js
import { supabase } from '../supabaseClient';
import { INITIAL_DOCTORS } from './doctorService';

const CHAT_MESSAGES_KEY = 'dr_assistant_chat_messages_v2';
const CHAT_CHANNEL_NAME = 'dr_assistant_chat_bus_v2';

// BroadcastChannel for instant real-time message sync across browser windows and tabs
let chatBroadcastChannel = null;
try {
  chatBroadcastChannel = new BroadcastChannel(CHAT_CHANNEL_NAME);
} catch (e) {
  console.warn('BroadcastChannel not supported in this browser environment', e);
}

// Initial seed conversations so users can interact immediately
const DEFAULT_INITIAL_MESSAGES = {
  "doc-1": [
    {
      id: "seed-1",
      roomId: "doc-1",
      senderId: "doc-1",
      senderName: "Dr. Michael Chen",
      senderType: "doctor",
      text: "Hello! I am Dr. Michael Chen, Senior Cardiologist. How can I help you today with your cardiovascular health or symptoms?",
      timestamp: Date.now() - 3600000 * 2,
      status: "read"
    }
  ],
  "doc-4": [
    {
      id: "seed-2",
      roomId: "doc-4",
      senderId: "doc-4",
      senderName: "Dr. Neha Sharma",
      senderType: "doctor",
      text: "Welcome! Dr. Neha here. Feel free to share any skin, hair, or allergy concerns along with photos if needed.",
      timestamp: Date.now() - 3600000 * 5,
      status: "read"
    }
  ],
  "doc-6": [
    {
      id: "seed-3",
      roomId: "doc-6",
      senderId: "doc-6",
      senderName: "Dr. Vikram Sethi",
      senderType: "doctor",
      text: "Namaste! I'm Dr. Vikram Sethi, General Physician. Tell me about your symptoms, duration, and if you have taken any medication.",
      timestamp: Date.now() - 3600000 * 24,
      status: "read"
    }
  ],
  "doc-7": [
    {
      id: "seed-4",
      roomId: "doc-7",
      senderId: "doc-7",
      senderName: "Dr. Kavita Menon",
      senderType: "doctor",
      text: "Hello. I am Dr. Kavita Menon. This is a safe and confidential space. What has been on your mind lately?",
      timestamp: Date.now() - 3600000 * 12,
      status: "read"
    }
  ]
};

export const chatService = {
  // Get all active doctor conversations for a user
  getConversations: async (userId = "current_user") => {
    try {
      const stored = localStorage.getItem(CHAT_MESSAGES_KEY);
      const allMessagesByRoom = stored ? JSON.parse(stored) : DEFAULT_INITIAL_MESSAGES;

      const conversations = INITIAL_DOCTORS.map(doc => {
        // Room ID can be doc ID or sorted combo
        const roomKeys = Object.keys(allMessagesByRoom).filter(key => 
          key === doc.id || key.includes(doc.id)
        );
        
        let messages = [];
        roomKeys.forEach(k => {
          messages = [...messages, ...(allMessagesByRoom[k] || [])];
        });

        // Fallback default message if empty
        if (messages.length === 0 && DEFAULT_INITIAL_MESSAGES[doc.id]) {
          messages = DEFAULT_INITIAL_MESSAGES[doc.id];
        }

        messages.sort((a, b) => a.timestamp - b.timestamp);
        const lastMsg = messages[messages.length - 1] || {
          text: `Start a conversation with ${doc.name}`,
          timestamp: Date.now() - 86400000,
          senderType: 'system'
        };

        const unreadCount = messages.filter(m => m.senderType === 'doctor' && m.status !== 'read').length;

        return {
          id: doc.id,
          roomId: doc.id,
          doctor: doc,
          lastMessage: lastMsg.text,
          lastMessageTime: lastMsg.timestamp,
          unreadCount,
          isOnline: doc.availableNow,
          lastSeen: doc.availableNow ? "Online" : "Active 15m ago"
        };
      });

      // Sort conversations by most recent message
      conversations.sort((a, b) => b.lastMessageTime - a.lastMessageTime);
      return conversations;
    } catch (e) {
      console.error('Failed to get conversations:', e);
      return [];
    }
  },

  // Get messages for a specific room
  getMessages: async (roomId) => {
    try {
      const stored = localStorage.getItem(CHAT_MESSAGES_KEY);
      let allMessages = stored ? JSON.parse(stored) : {};

      // If room not initialized in storage, check defaults
      if (!allMessages[roomId]) {
        if (DEFAULT_INITIAL_MESSAGES[roomId]) {
          allMessages[roomId] = DEFAULT_INITIAL_MESSAGES[roomId];
          localStorage.setItem(CHAT_MESSAGES_KEY, JSON.stringify(allMessages));
        } else {
          allMessages[roomId] = [];
        }
      }

      // Sync from Supabase messages table if exists
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('roomId', roomId)
          .order('timestamp', { ascending: true });

        if (!error && data && data.length > 0) {
          const merged = [...allMessages[roomId]];
          data.forEach(msg => {
            if (!merged.some(m => m.id === msg.id)) {
              merged.push(msg);
            }
          });
          merged.sort((a, b) => a.timestamp - b.timestamp);
          allMessages[roomId] = merged;
          localStorage.setItem(CHAT_MESSAGES_KEY, JSON.stringify(allMessages));
        }
      } catch (err) {
        // Fallback to local
      }

      return allMessages[roomId] || [];
    } catch (e) {
      console.error('Failed to load messages for room', roomId, e);
      return [];
    }
  },

  // Send message with instant local echo + broadcast + simulated doctor intelligent reply
  sendMessage: async ({ roomId, senderId, senderName, senderType = 'patient', text, attachment = null }) => {
    try {
      const messageId = `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const newMsg = {
        id: messageId,
        roomId,
        senderId: senderId || 'user',
        senderName: senderName || 'Patient',
        senderType,
        text: text.trim(),
        attachment,
        timestamp: Date.now(),
        status: 'delivered' // 'sent' | 'delivered' | 'read'
      };

      const stored = localStorage.getItem(CHAT_MESSAGES_KEY);
      const allMessages = stored ? JSON.parse(stored) : {};
      if (!allMessages[roomId]) {
        allMessages[roomId] = DEFAULT_INITIAL_MESSAGES[roomId] ? [...DEFAULT_INITIAL_MESSAGES[roomId]] : [];
      }

      allMessages[roomId].push(newMsg);
      localStorage.setItem(CHAT_MESSAGES_KEY, JSON.stringify(allMessages));

      // Attempt Supabase insert
      try {
        await supabase.from('messages').insert([newMsg]);
      } catch (e) {
        // Safe fallback
      }

      // Broadcast to other tabs
      if (chatBroadcastChannel) {
        chatBroadcastChannel.postMessage({ type: 'NEW_MESSAGE', message: newMsg });
      }
      window.dispatchEvent(new CustomEvent('newChatMessage', { detail: newMsg }));

      // If user sent a message to a doctor, trigger doctor response after a realistic delay
      if (senderType === 'patient') {
        chatService.scheduleDoctorAutoReply(roomId, text, newMsg.senderName);
      }

      return { success: true, message: newMsg };
    } catch (e) {
      console.error('Send message failed:', e);
      return { success: false, error: e.message };
    }
  },

  // Intelligent Doctor Response Simulation for rich clinical interaction
  scheduleDoctorAutoReply: (roomId, patientText, patientName) => {
    setTimeout(async () => {
      try {
        const doctor = INITIAL_DOCTORS.find(d => d.id === roomId) || INITIAL_DOCTORS[0];
        let replyText = "";

        const lower = patientText.toLowerCase();
        if (lower.includes("fever") || lower.includes("temperature")) {
          replyText = `Thank you for the update, ${patientName || 'there'}. How high has the temperature been, and are you experiencing chills or body aches? Please stay hydrated with electrolytes and take paracetamol if required.`;
        } else if (lower.includes("chest") || lower.includes("pain") || lower.includes("heart") || lower.includes("bp")) {
          replyText = `Understood. Please rest in a comfortable seated position. If you feel any tightness radiating to the left arm or shortness of breath, please dial emergency care or start an instant video call.`;
        } else if (lower.includes("skin") || lower.includes("rash") || lower.includes("itching") || lower.includes("allergy")) {
          replyText = `I have noted your skin symptoms. Avoid scratching the area or applying harsh soaps. You can upload a clear photo here using the attachment button so I can examine the lesion.`;
        } else if (lower.includes("appointment") || lower.includes("book") || lower.includes("consult")) {
          replyText = `You can easily book a direct consultation with me using the 'Book Appointment' button at the top right of this chat. I look forward to assisting you!`;
        } else if (lower.includes("diet") || lower.includes("food") || lower.includes("eat")) {
          replyText = `For optimal recovery, focus on warm fluids, fiber-rich vegetables, lean proteins, and avoid heavy oily foods for the next 48 hours.`;
        } else {
          replyText = `Thank you for sharing, ${patientName || 'patient'}. I have reviewed your message. Are you taking any current medications, or do you have any drug allergies? Let me know so I can tailor the prescription advice.`;
        }

        const replyMsg = {
          id: `doc_reply_${Date.now()}`,
          roomId,
          senderId: doctor.id,
          senderName: doctor.name,
          senderType: 'doctor',
          text: replyText,
          timestamp: Date.now(),
          status: 'read'
        };

        const stored = localStorage.getItem(CHAT_MESSAGES_KEY);
        const allMessages = stored ? JSON.parse(stored) : {};
        if (!allMessages[roomId]) allMessages[roomId] = [];
        allMessages[roomId].push(replyMsg);
        localStorage.setItem(CHAT_MESSAGES_KEY, JSON.stringify(allMessages));

        if (chatBroadcastChannel) {
          chatBroadcastChannel.postMessage({ type: 'NEW_MESSAGE', message: replyMsg });
        }
        window.dispatchEvent(new CustomEvent('newChatMessage', { detail: replyMsg }));
      } catch (err) {
        console.error('Auto reply error:', err);
      }
    }, 1800);
  },

  // Mark all messages in room as read
  markAsRead: (roomId) => {
    try {
      const stored = localStorage.getItem(CHAT_MESSAGES_KEY);
      if (!stored) return;
      const allMessages = JSON.parse(stored);
      if (allMessages[roomId]) {
        allMessages[roomId] = allMessages[roomId].map(m => ({ ...m, status: 'read' }));
        localStorage.setItem(CHAT_MESSAGES_KEY, JSON.stringify(allMessages));
        window.dispatchEvent(new CustomEvent('chatReadUpdated', { detail: { roomId } }));
      }
    } catch (e) {
      console.error(e);
    }
  },

  // Subscribe to real-time events
  subscribe: (onMessage) => {
    const handleCustom = (e) => {
      if (e.detail) onMessage(e.detail);
    };
    const handleBroadcast = (e) => {
      if (e.data?.type === 'NEW_MESSAGE') onMessage(e.data.message);
    };

    window.addEventListener('newChatMessage', handleCustom);
    if (chatBroadcastChannel) {
      chatBroadcastChannel.addEventListener('message', handleBroadcast);
    }

    return () => {
      window.removeEventListener('newChatMessage', handleCustom);
      if (chatBroadcastChannel) {
        chatBroadcastChannel.removeEventListener('message', handleBroadcast);
      }
    };
  }
};
