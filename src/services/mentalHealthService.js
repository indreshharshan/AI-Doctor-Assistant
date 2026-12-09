// src/services/mentalHealthService.js
import { supabase } from '../supabaseClient';

const MOODS_KEY = 'dr_assistant_mood_logs_v2';
const JOURNALS_KEY = 'dr_assistant_journals_v2';
const MEDITATION_KEY = 'dr_assistant_meditation_logs_v2';
const BREATHING_KEY = 'dr_assistant_breathing_logs_v2';

// Built-in Web Audio API tone generator for soothing chime & ambient ocean breath sounds
class AudioSynthesizer {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTibetanBowl(freq = 432, duration = 2.5) {
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.98, this.ctx.currentTime + duration);

      gain.gain.setValueAtTime(0.01, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.3, this.ctx.currentTime + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn('Audio tone error:', e);
    }
  }

  playBreathingChime(type = 'inhale') {
    if (type === 'inhale') {
      this.playTibetanBowl(528, 1.8); // 528 Hz Love/Healing frequency
    } else if (type === 'hold') {
      this.playTibetanBowl(432, 1.2); // 432 Hz Calm frequency
    } else {
      this.playTibetanBowl(396, 2.0); // 396 Hz Release frequency
    }
  }
}

export const audioSynth = new AudioSynthesizer();

export const MOOD_DEFINITIONS = [
  { id: 'happy', label: 'Happy', emoji: '😊', score: 5, color: 'text-emerald-500', bg: 'bg-emerald-50 border-emerald-300' },
  { id: 'calm', label: 'Calm', emoji: '😌', score: 4, color: 'text-blue-500', bg: 'bg-blue-50 border-blue-300' },
  { id: 'neutral', label: 'Neutral', emoji: '😐', score: 3, color: 'text-amber-500', bg: 'bg-amber-50 border-amber-300' },
  { id: 'sad', label: 'Sad', emoji: '😔', score: 2, color: 'text-indigo-500', bg: 'bg-indigo-50 border-indigo-300' },
  { id: 'anxious', label: 'Anxious', emoji: '😰', score: 2, color: 'text-orange-500', bg: 'bg-orange-50 border-orange-300' },
  { id: 'stressed', label: 'Stressed', emoji: '😫', score: 1, color: 'text-rose-500', bg: 'bg-rose-50 border-rose-300' }
];

export const MEDITATION_SESSIONS = [
  {
    id: "med-1",
    title: "Morning Mindfulness & Energy",
    category: "Quick Calm",
    durationSeconds: 300,
    durationMinutes: 5,
    instructor: "Tara Brach Inspired",
    image: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=400&auto=format&fit=crop&q=80",
    description: "Start your morning with grounded breathing, clarity of thought, and mindful presence.",
    guidedSteps: [
      "Find a comfortable, upright posture. Gently close your eyes or soften your gaze.",
      "Take three long, deep breaths: inhaling clarity, exhaling sleepiness.",
      "Feel the contact of your body on the seat. Anchor yourself in the present moment.",
      "Notice any thoughts without judgment, allowing them to drift like clouds across the sky.",
      "Set a kind, gentle intention for the rest of your day."
    ]
  },
  {
    id: "med-2",
    title: "Deep Stress & Tension Relief",
    category: "Stress Relief",
    durationSeconds: 600,
    durationMinutes: 10,
    instructor: "Dr. Andrew Weil Inspired",
    image: "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=400&auto=format&fit=crop&q=80",
    description: "Systematic progressive relaxation to release muscle tension, calm the nervous system, and reset cortisol.",
    guidedSteps: [
      "Allow your shoulders to drop away from your ears. Unclench your jaw and soften your forehead.",
      "Bring your awareness down into the soles of your feet. Let go of all holding.",
      "With every slow exhale, imagine releasing accumulated pressure from your chest and neck.",
      "Rest in the peaceful stillness between each breath.",
      "Gently wiggle your fingers and toes, opening your eyes refreshed."
    ]
  },
  {
    id: "med-3",
    title: "Sleep Body Scan & Serenity",
    category: "Sleep",
    durationSeconds: 900,
    durationMinutes: 15,
    instructor: "Jon Kabat-Zinn Inspired",
    image: "https://images.unsplash.com/photo-1511295742362-92c96b124e52?w=400&auto=format&fit=crop&q=80",
    description: "Gentle soothing body scan designed to drift effortlessly into restorative, deep sleep.",
    guidedSteps: [
      "Lie down comfortably in bed. Feel the soft support of your pillow and mattress.",
      "Take slow, rhythmic breaths as your eyelids grow pleasantly heavy.",
      "Scan each muscle group from head to toe, whispering mental peace to every cell.",
      "Surrender into the quiet darkness of the evening.",
      "Allow peaceful, restorative sleep to envelop your entire mind."
    ]
  },
  {
    id: "med-4",
    title: "Rapid Anxiety Reset",
    category: "Anxiety",
    durationSeconds: 180,
    durationMinutes: 3,
    instructor: "Clinical Somatic Guide",
    image: "https://images.unsplash.com/photo-1518241353330-0f7941c2d9b5?w=400&auto=format&fit=crop&q=80",
    description: "Emergency 3-minute physiological reset to stop racing thoughts and heart palpitations.",
    guidedSteps: [
      "Place one hand on your chest and one hand over your belly.",
      "Inhale deeply through your nose for 4 seconds, feeling your belly expand.",
      "Hold gently for 4 seconds without straining.",
      "Exhale slowly through pursed lips for 6 seconds as if cooling warm tea.",
      "Repeat 3 times. You are safe in this moment."
    ]
  }
];

export const BREATHING_EXERCISES = [
  {
    id: "box",
    title: "Box Breathing (4-4-4-4)",
    subtitle: "Navy SEAL focus and stress control technique",
    phases: [
      { name: "Inhale", duration: 4, instruction: "Breathe in deeply through the nose", type: "inhale" },
      { name: "Hold", duration: 4, instruction: "Hold breath gently with relaxed lungs", type: "hold" },
      { name: "Exhale", duration: 4, instruction: "Smoothly exhale through the mouth", type: "exhale" },
      { name: "Hold", duration: 4, instruction: "Rest in stillness before next breath", type: "hold" }
    ],
    cycleDuration: 16,
    benefits: "Lowers heart rate, sharpens cognitive focus, neutralizes fight-or-flight response."
  },
  {
    id: "relax",
    title: "4-7-8 Relaxing Breath",
    subtitle: "Natural nervous system tranquilizer",
    phases: [
      { name: "Inhale", duration: 4, instruction: "Inhale quietly through nose", type: "inhale" },
      { name: "Hold", duration: 7, instruction: "Hold breath softly", type: "hold" },
      { name: "Exhale", duration: 8, instruction: "Exhale completely with whoosh sound", type: "exhale" }
    ],
    cycleDuration: 19,
    benefits: "Induces deep calmness, promotes rapid sleep onset, reduces acute anxiety."
  },
  {
    id: "resonance",
    title: "Coherent Resonance (5-5)",
    subtitle: "Heart Rate Variability (HRV) optimization",
    phases: [
      { name: "Inhale", duration: 5, instruction: "Smooth continuous nasal inhalation", type: "inhale" },
      { name: "Exhale", duration: 5, instruction: "Smooth continuous relaxed exhalation", type: "exhale" }
    ],
    cycleDuration: 10,
    benefits: "Balances sympathetic and parasympathetic systems, regulates blood pressure."
  }
];

// Seed initial mood history so charts and stats look rich immediately
const SEED_MOODS = [
  { id: "m-1", mood: "Happy", emoji: "😊", score: 5, note: "Went for a refreshing morning walk and completed project milestones.", factors: ["Fitness", "Work"], timestamp: Date.now() - 86400000 * 4 },
  { id: "m-2", mood: "Calm", emoji: "😌", score: 4, note: "Meditated for 10 minutes and had green tea.", factors: ["Health", "Sleep"], timestamp: Date.now() - 86400000 * 3 },
  { id: "m-3", mood: "Neutral", emoji: "😐", score: 3, note: "Routine day at work. Slightly tired in the evening.", factors: ["Work"], timestamp: Date.now() - 86400000 * 2 },
  { id: "m-4", mood: "Calm", emoji: "😌", score: 4, note: "Good conversation with family and early bedtime.", factors: ["Relationships", "Sleep"], timestamp: Date.now() - 86400000 * 1 },
  { id: "m-5", mood: "Happy", emoji: "😊", score: 5, note: "Feeling energetic, optimistic, and healthy today!", factors: ["Health", "Fitness"], timestamp: Date.now() - 1000 * 3600 * 2 }
];

const SEED_JOURNALS = [
  {
    id: "j-1",
    title: "Finding Balance in Daily Routine",
    content: "Today I prioritized taking short screen breaks and practicing mindful breathing. It dramatically reduced afternoon brain fog. Grateful for clear thoughts and good health.",
    mood: "Calm",
    tags: ["Mindfulness", "Productivity", "Gratitude"],
    timestamp: Date.now() - 86400000 * 2
  },
  {
    id: "j-2",
    title: "Morning Reflections & Energy",
    content: "Woke up early with the sunrise. Noticed that limiting screen time 1 hour before sleep helps me wake up without tiredness. Ready for positive actions today.",
    mood: "Happy",
    tags: ["Sleep Health", "Habits"],
    timestamp: Date.now() - 86400000 * 1
  }
];

export const mentalHealthService = {
  // Mood Tracker
  getMoodLogs: async () => {
    try {
      const stored = localStorage.getItem(MOODS_KEY);
      let logs = stored ? JSON.parse(stored) : SEED_MOODS;
      if (!stored) {
        localStorage.setItem(MOODS_KEY, JSON.stringify(SEED_MOODS));
      }
      return logs.sort((a, b) => b.timestamp - a.timestamp);
    } catch (e) {
      return SEED_MOODS;
    }
  },

  logMood: async ({ mood, note = "", factors = [] }) => {
    try {
      const def = MOOD_DEFINITIONS.find(m => m.label.toLowerCase() === mood.toLowerCase()) || MOOD_DEFINITIONS[0];
      const newEntry = {
        id: `mood_${Date.now()}`,
        mood: def.label,
        emoji: def.emoji,
        score: def.score,
        note,
        factors,
        timestamp: Date.now(),
        dateStr: new Date().toISOString().split('T')[0]
      };

      const logs = await mentalHealthService.getMoodLogs();
      const updated = [newEntry, ...logs];
      localStorage.setItem(MOODS_KEY, JSON.stringify(updated));

      try {
        await supabase.from('mood_logs').insert([newEntry]);
      } catch (e) {}

      window.dispatchEvent(new CustomEvent('moodUpdated', { detail: newEntry }));
      return { success: true, entry: newEntry };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  deleteMoodLog: async (id) => {
    try {
      const logs = await mentalHealthService.getMoodLogs();
      const updated = logs.filter(l => l.id !== id);
      localStorage.setItem(MOODS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('moodUpdated'));
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  // Journal
  getJournalEntries: async () => {
    try {
      const stored = localStorage.getItem(JOURNALS_KEY);
      let journals = stored ? JSON.parse(stored) : SEED_JOURNALS;
      if (!stored) {
        localStorage.setItem(JOURNALS_KEY, JSON.stringify(SEED_JOURNALS));
      }
      return journals.sort((a, b) => b.timestamp - a.timestamp);
    } catch (e) {
      return SEED_JOURNALS;
    }
  },

  saveJournalEntry: async ({ id, title, content, mood = "Calm", tags = [] }) => {
    try {
      const journals = await mentalHealthService.getJournalEntries();
      let updated;
      let target;

      if (id) {
        // Edit existing
        updated = journals.map(j => {
          if (j.id === id) {
            target = { ...j, title, content, mood, tags, updatedAt: Date.now() };
            return target;
          }
          return j;
        });
      } else {
        // Create new
        target = {
          id: `journal_${Date.now()}`,
          title: title.trim() || 'Untitled Reflection',
          content: content.trim(),
          mood,
          tags: tags.length > 0 ? tags : ['General'],
          timestamp: Date.now()
        };
        updated = [target, ...journals];
      }

      localStorage.setItem(JOURNALS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('journalUpdated', { detail: target }));
      return { success: true, entry: target };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  deleteJournalEntry: async (id) => {
    try {
      const journals = await mentalHealthService.getJournalEntries();
      const updated = journals.filter(j => j.id !== id);
      localStorage.setItem(JOURNALS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('journalUpdated'));
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  // Meditation & Breathing Session Logs
  logMeditationSession: async (session) => {
    try {
      const stored = localStorage.getItem(MEDITATION_KEY);
      const list = stored ? JSON.parse(stored) : [];
      const entry = {
        id: `med_${Date.now()}`,
        ...session,
        timestamp: Date.now()
      };
      list.push(entry);
      localStorage.setItem(MEDITATION_KEY, JSON.stringify(list));
      window.dispatchEvent(new CustomEvent('meditationUpdated', { detail: entry }));
      return { success: true, entry };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  getMeditationStats: async () => {
    try {
      const stored = localStorage.getItem(MEDITATION_KEY);
      const list = stored ? JSON.parse(stored) : [];
      const totalMinutes = list.reduce((acc, curr) => acc + (curr.durationMinutes || Math.round((curr.durationSeconds || 0) / 60)), 0);
      return {
        totalSessions: list.length,
        totalMinutes: totalMinutes || 25, // default starter credit
        recent: list.slice(-5)
      };
    } catch (e) {
      return { totalSessions: 3, totalMinutes: 25, recent: [] };
    }
  }
};
