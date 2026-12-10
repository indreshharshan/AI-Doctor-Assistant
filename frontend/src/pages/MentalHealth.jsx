// src/pages/MentalHealth.jsx
import React, { useState, useEffect, useRef } from "react";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer";
import FitnessDoctorSuggestion from "../components/FitnessDoctorSuggestion";
import {
  Heart,
  Smile,
  Activity,
  Wind,
  BookOpen,
  Headphones,
  Calendar,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  PhoneCall,
  ShieldAlert,
  Users,
  ChevronRight,
  TrendingUp,
  Volume2,
  VolumeX,
  Clock
} from "lucide-react";
import {
  mentalHealthService,
  MOOD_DEFINITIONS,
  MEDITATION_SESSIONS,
  BREATHING_EXERCISES,
  audioSynth
} from "../services/mentalHealthService";
import { getCurrentUser } from "../utils/roomUtils";

export default function MentalHealth() {
  const currentUser = getCurrentUser();
  const [activeSection, setActiveSection] = useState("dashboard"); // 'dashboard' | 'mood' | 'meditation' | 'breathing' | 'journal' | 'community'

  // Mood Tracker State
  const [selectedMood, setSelectedMood] = useState("Happy");
  const [moodNote, setMoodNote] = useState("");
  const [selectedFactors, setSelectedFactors] = useState([]);
  const [moodLogs, setMoodLogs] = useState([]);
  const [moodSaveSuccess, setMoodSaveSuccess] = useState(false);

  // Journal State
  const [journals, setJournals] = useState([]);
  const [journalTitle, setJournalTitle] = useState("");
  const [journalContent, setJournalContent] = useState("");
  const [journalMood, setJournalMood] = useState("Calm");
  const [journalTags, setJournalTags] = useState("Mindfulness");
  const [isJournalFormOpen, setIsJournalFormOpen] = useState(false);

  // Meditation Player State
  const [activeMeditation, setActiveMeditation] = useState(MEDITATION_SESSIONS[0]);
  const [meditationPlaying, setMeditationPlaying] = useState(false);
  const [meditationSecondsLeft, setMeditationSecondsLeft] = useState(MEDITATION_SESSIONS[0].durationSeconds);
  const [meditationCompleted, setMeditationCompleted] = useState(false);
  const [meditationStats, setMeditationStats] = useState({ totalSessions: 0, totalMinutes: 0 });

  // Breathing Exercise State
  const [activeBreathing, setActiveBreathing] = useState(BREATHING_EXERCISES[0]);
  const [breathingActive, setBreathingActive] = useState(false);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState(BREATHING_EXERCISES[0].phases[0].duration);
  const [completedCycles, setCompletedCycles] = useState(0);

  // Load Data
  const loadAllData = async () => {
    const moods = await mentalHealthService.getMoodLogs();
    setMoodLogs(moods);

    const entries = await mentalHealthService.getJournalEntries();
    setJournals(entries);

    const stats = await mentalHealthService.getMeditationStats();
    setMeditationStats(stats);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // --- MEDITATION TIMER EFFECT ---
  useEffect(() => {
    let timer = null;
    if (meditationPlaying && meditationSecondsLeft > 0) {
      timer = setInterval(() => {
        setMeditationSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setMeditationPlaying(false);
            setMeditationCompleted(true);
            audioSynth.playTibetanBowl(528, 3.5);
            mentalHealthService.logMeditationSession({
              title: activeMeditation.title,
              durationMinutes: activeMeditation.durationMinutes
            }).then(() => loadAllData());
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [meditationPlaying, meditationSecondsLeft, activeMeditation]);

  const handleSelectMeditation = (session) => {
    setActiveMeditation(session);
    setMeditationPlaying(false);
    setMeditationSecondsLeft(session.durationSeconds);
    setMeditationCompleted(false);
  };

  const handleToggleMeditation = () => {
    if (!meditationPlaying) {
      audioSynth.playTibetanBowl(432, 2.0);
    }
    setMeditationPlaying(!meditationPlaying);
  };

  const handleResetMeditation = () => {
    setMeditationPlaying(false);
    setMeditationSecondsLeft(activeMeditation.durationSeconds);
    setMeditationCompleted(false);
  };

  // --- BREATHING EXERCISE EFFECT ---
  useEffect(() => {
    let timer = null;
    if (breathingActive) {
      timer = setInterval(() => {
        setPhaseSecondsLeft((prev) => {
          if (prev <= 1) {
            // Next Phase
            const nextIndex = (currentPhaseIndex + 1) % activeBreathing.phases.length;
            if (nextIndex === 0) {
              setCompletedCycles((c) => c + 1);
            }
            setCurrentPhaseIndex(nextIndex);
            const nextPhase = activeBreathing.phases[nextIndex];
            audioSynth.playBreathingChime(nextPhase.type);
            return nextPhase.duration;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [breathingActive, currentPhaseIndex, activeBreathing]);

  const handleToggleBreathing = () => {
    if (!breathingActive) {
      audioSynth.playBreathingChime(activeBreathing.phases[currentPhaseIndex].type);
    }
    setBreathingActive(!breathingActive);
  };

  const handleResetBreathing = () => {
    setBreathingActive(false);
    setCurrentPhaseIndex(0);
    setPhaseSecondsLeft(activeBreathing.phases[0].duration);
    setCompletedCycles(0);
  };

  // --- MOOD LOGGING ---
  const handleSaveMood = async () => {
    const res = await mentalHealthService.logMood({
      mood: selectedMood,
      note: moodNote,
      factors: selectedFactors
    });
    if (res.success) {
      setMoodSaveSuccess(true);
      setMoodNote("");
      setSelectedFactors([]);
      loadAllData();
      setTimeout(() => setMoodSaveSuccess(false), 3500);
    }
  };

  const toggleFactor = (factor) => {
    setSelectedFactors((prev) =>
      prev.includes(factor) ? prev.filter((f) => f !== factor) : [...prev, factor]
    );
  };

  // --- JOURNAL SAVE ---
  const handleSaveJournal = async (e) => {
    e.preventDefault();
    if (!journalTitle.trim() || !journalContent.trim()) return;

    const res = await mentalHealthService.saveJournalEntry({
      title: journalTitle,
      content: journalContent,
      mood: journalMood,
      tags: journalTags.split(",").map((t) => t.trim()).filter(Boolean)
    });

    if (res.success) {
      setJournalTitle("");
      setJournalContent("");
      setIsJournalFormOpen(false);
      loadAllData();
    }
  };

  const handleDeleteJournal = async (id) => {
    if (window.confirm("Delete this journal entry?")) {
      await mentalHealthService.deleteJournalEntry(id);
      loadAllData();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-gray-800">
      <Header user={currentUser} />

      {/* Hero Header */}
      <div className="bg-gradient-to-r from-teal-700 via-indigo-800 to-purple-800 text-white py-10 px-4 sm:px-6 lg:px-8 shadow-lg">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold backdrop-blur-sm mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Evidence-Based Mental Wellness Suite
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Mind & Emotional Wellness Hub
            </h1>
            <p className="mt-2 text-teal-100 text-sm sm:text-base max-w-2xl leading-relaxed">
              Track your daily mood, practice guided mindfulness, calm your nervous system with interactive breathing, and journal your personal growth.
            </p>
          </div>

          {/* Crisis Hotline Card */}
          <div className="bg-rose-950/40 border border-rose-400/40 rounded-2xl p-4 text-xs text-rose-100 backdrop-blur-md max-w-sm">
            <div className="flex items-center gap-2 font-bold text-rose-300 mb-1">
              <PhoneCall className="w-4 h-4 text-rose-400" />
              <span>24/7 Free Crisis Support Helpline</span>
            </div>
            <p className="text-[11px] opacity-90 leading-snug">
              If you or someone you know is in crisis, call the National Mental Health Tele-MANAS helpline at <strong className="text-white underline">1800-891-4416</strong> or <strong className="text-white underline">14416</strong>.
            </p>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="max-w-7xl mx-auto flex gap-2 overflow-x-auto pt-8 scrollbar-thin">
          {[
            { id: "dashboard", label: "Dashboard & Overview", icon: Activity },
            { id: "mood", label: "Daily Mood Tracker", icon: Smile },
            { id: "meditation", label: "Guided Meditation", icon: Headphones },
            { id: "breathing", label: "Breathing Exercises", icon: Wind },
            { id: "journal", label: "Wellness Journal", icon: BookOpen }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 ${
                  isActive
                    ? "bg-white text-teal-800 shadow-lg scale-105"
                    : "bg-white/10 hover:bg-white/20 text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Fitness & Wellness Doctor Suggestion */}
        <FitnessDoctorSuggestion subtitle="Looking for certified mental wellness advice, somatic recovery, or holistic stress therapy? Consult Dr. Marcus Rodrigues." />

        {/* TAB 1: OVERVIEW DASHBOARD */}
        {activeSection === "dashboard" && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* Quick Mood Log Strip */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-200">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">How are you feeling right now?</h2>
                  <p className="text-xs text-gray-500">Log your emotional state to track longitudinal mood patterns.</p>
                </div>
                {moodSaveSuccess && (
                  <span className="text-xs font-semibold px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-200 animate-in fade-in">
                    ✓ Mood recorded for today!
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {MOOD_DEFINITIONS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      setSelectedMood(m.label);
                      setActiveSection("mood");
                    }}
                    className={`p-3 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-200 ${
                      selectedMood === m.label
                        ? "bg-teal-50 border-teal-500 ring-2 ring-teal-200 scale-105"
                        : "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700"
                    }`}
                  >
                    <span className="text-3xl">{m.emoji}</span>
                    <span className="text-xs font-semibold">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Feature Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Guided Meditation Card */}
              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Headphones className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">Guided Meditation</h3>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Interactive timer with soothing singing bowl chimes for stress relief, morning energy, and peaceful sleep.
                  </p>
                  <div className="mt-4 flex items-center gap-3 text-xs text-indigo-700 font-semibold">
                    <span>{meditationStats.totalMinutes} min completed</span>
                    <span>•</span>
                    <span>4 audio sessions</span>
                  </div>
                </div>

                <button
                  onClick={() => setActiveSection("meditation")}
                  className="mt-6 w-full py-2.5 bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Session</span>
                </button>
              </div>

              {/* Breathing Guide Card */}
              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Wind className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">Breathing Exercises</h3>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Navy SEAL Box Breathing & 4-7-8 relaxing breath with real-time visual pacing and frequency chimes.
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-xs text-teal-700 font-semibold">
                    <span>3 scientific techniques</span>
                  </div>
                </div>

                <button
                  onClick={() => setActiveSection("breathing")}
                  className="mt-6 w-full py-2.5 bg-teal-50 hover:bg-teal-600 hover:text-white text-teal-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>Begin Breathing</span>
                </button>
              </div>

              {/* Wellness Journal Card */}
              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">Mental Wellness Journal</h3>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Write reflections, gratitude points, and track cognitive thoughts in a private, encrypted notebook.
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-xs text-purple-700 font-semibold">
                    <span>{journals.length} Saved Entries</span>
                  </div>
                </div>

                <button
                  onClick={() => setActiveSection("journal")}
                  className="mt-6 w-full py-2.5 bg-purple-50 hover:bg-purple-600 hover:text-white text-purple-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Write Journal</span>
                </button>
              </div>
            </div>

            {/* Recent Mood History Snapshot */}
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-teal-600" />
                  Recent Mood Logs & Reflections
                </h3>
                <button
                  onClick={() => setActiveSection("mood")}
                  className="text-xs font-bold text-teal-600 hover:underline"
                >
                  View Full History →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {moodLogs.slice(0, 3).map((log) => (
                  <div key={log.id} className="p-4 rounded-2xl bg-slate-50 border border-gray-100 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-2xl">{log.emoji}</span>
                        <span className="text-[10px] text-gray-400 font-medium">
                          {new Date(log.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-gray-800">{log.mood}</h4>
                      {log.note && <p className="text-xs text-gray-600 mt-1 line-clamp-2">{log.note}</p>}
                    </div>

                    {log.factors && log.factors.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {log.factors.map((f, i) => (
                          <span key={i} className="text-[9px] bg-white border border-gray-200 px-1.5 py-0.5 rounded text-gray-600 font-medium">
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MOOD TRACKER */}
        {activeSection === "mood" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Daily Mood Check-in</h2>
              <p className="text-xs text-gray-500 mb-6">Select your primary mood and any contributing lifestyle factors.</p>

              {/* Mood Selectors */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-6">
                {MOOD_DEFINITIONS.map((m) => {
                  const isSelected = selectedMood === m.label;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setSelectedMood(m.label)}
                      className={`p-4 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all ${
                        isSelected
                          ? "bg-teal-50 border-teal-500 ring-2 ring-teal-300 shadow-md scale-105"
                          : "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700"
                      }`}
                    >
                      <span className="text-4xl">{m.emoji}</span>
                      <span className="text-xs font-bold">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Contributing Factors */}
              <div className="mb-6">
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  What factors are influencing your mood today?
                </label>
                <div className="flex flex-wrap gap-2">
                  {["Work / Career", "Sleep Quality", "Exercise / Fitness", "Family / Relationships", "Nutrition / Diet", "Health / Symptoms", "Weather", "Mindfulness"].map((factor) => {
                    const isSelected = selectedFactors.includes(factor);
                    return (
                      <button
                        key={factor}
                        type="button"
                        onClick={() => toggleFactor(factor)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                          isSelected
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                        }`}
                      >
                        {factor}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Note */}
              <div className="mb-6">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Optional Reflection Note
                </label>
                <textarea
                  rows={3}
                  value={moodNote}
                  onChange={(e) => setMoodNote(e.target.value)}
                  placeholder="What's going well or causing stress today? Write a few sentences..."
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                ></textarea>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                {moodSaveSuccess ? (
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Mood logged successfully!
                  </span>
                ) : (
                  <span></span>
                )}

                <button
                  onClick={handleSaveMood}
                  className="px-6 py-2.5 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-700 hover:to-indigo-700 text-white rounded-xl text-sm font-bold shadow-md shadow-teal-500/20"
                >
                  Save Mood Log
                </button>
              </div>
            </div>

            {/* Mood History List */}
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <h3 className="text-base font-bold text-gray-900 mb-4">Your Mood Timeline</h3>
              <div className="space-y-3">
                {moodLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-start justify-between gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-3xl">{log.emoji}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-gray-900">{log.mood}</h4>
                          <span className="text-xs text-gray-400">
                            {new Date(log.timestamp).toLocaleDateString("en-US", {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </span>
                        </div>
                        {log.note && <p className="text-xs text-gray-700 mt-1">{log.note}</p>}
                        {log.factors && log.factors.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {log.factors.map((f, i) => (
                              <span
                                key={i}
                                className="text-[10px] bg-white border border-gray-200 px-2 py-0.5 rounded-md text-gray-600"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => mentalHealthService.deleteMoodLog(log.id).then(() => loadAllData())}
                      className="p-2 text-gray-400 hover:text-rose-600 rounded-lg"
                      title="Delete entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: GUIDED MEDITATION */}
        {activeSection === "meditation" && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* Active Meditation Player */}
            <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-2xl relative overflow-hidden">
              <div className="max-w-2xl mx-auto text-center space-y-6">
                <span className="px-3 py-1 bg-white/10 rounded-full text-xs font-semibold backdrop-blur-sm text-indigo-200">
                  {activeMeditation.category} • {activeMeditation.instructor}
                </span>

                <h2 className="text-2xl sm:text-3xl font-bold">{activeMeditation.title}</h2>
                <p className="text-xs sm:text-sm text-indigo-100 max-w-lg mx-auto opacity-90">
                  {activeMeditation.description}
                </p>

                {/* Animated Pulsing Timer Circle */}
                <div className="py-6 flex justify-center">
                  <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-full border-4 border-indigo-500/30 flex items-center justify-center">
                    <div
                      className={`absolute inset-0 rounded-full border-4 border-teal-400 border-t-transparent transition-transform duration-1000 ${
                        meditationPlaying ? "animate-spin" : ""
                      }`}
                    ></div>

                    <div className="text-center">
                      <span className="text-4xl sm:text-5xl font-mono font-extrabold tracking-wider">
                        {Math.floor(meditationSecondsLeft / 60)}:
                        {String(meditationSecondsLeft % 60).padStart(2, "0")}
                      </span>
                      <span className="block text-[11px] text-indigo-200 uppercase tracking-widest mt-1">
                        {meditationCompleted ? "Session Complete!" : meditationPlaying ? "Breathing in peace" : "Ready"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Player Controls */}
                <div className="flex items-center justify-center gap-4 pt-2">
                  <button
                    onClick={handleResetMeditation}
                    className="p-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
                    title="Reset Session"
                  >
                    <RotateCcw className="w-5 h-5" />
                  </button>

                  <button
                    onClick={handleToggleMeditation}
                    className="p-5 rounded-full bg-gradient-to-r from-teal-400 to-indigo-500 text-slate-900 font-extrabold hover:scale-105 shadow-xl transition-all"
                  >
                    {meditationPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 ml-1" />}
                  </button>

                  <button
                    onClick={() => audioSynth.playTibetanBowl(432, 2.5)}
                    className="p-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
                    title="Play Tibetan Singing Bowl Chime"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </div>

                {/* Step Guide */}
                <div className="bg-white/5 rounded-2xl p-4 text-xs text-indigo-200 border border-white/10 text-left space-y-1.5">
                  <h4 className="font-bold text-white mb-1">Meditation Step Guidance:</h4>
                  {activeMeditation.guidedSteps?.map((step, idx) => (
                    <p key={idx}>• {step}</p>
                  ))}
                </div>
              </div>
            </div>

            {/* Meditation Library */}
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <h3 className="text-base font-bold text-gray-900 mb-4">Meditation Session Library</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {MEDITATION_SESSIONS.map((session) => (
                  <div
                    key={session.id}
                    onClick={() => handleSelectMeditation(session)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-4 ${
                      activeMeditation.id === session.id
                        ? "bg-indigo-50/80 border-indigo-500 shadow-md"
                        : "bg-gray-50 hover:bg-slate-100 border-gray-200"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={session.image}
                        alt={session.title}
                        className="w-14 h-14 rounded-xl object-cover"
                      />
                      <div>
                        <span className="text-[10px] font-bold uppercase text-indigo-600 tracking-wider">
                          {session.category} • {session.durationMinutes} Mins
                        </span>
                        <h4 className="text-sm font-bold text-gray-900 mt-0.5">{session.title}</h4>
                        <p className="text-xs text-gray-500 line-clamp-1">{session.description}</p>
                      </div>
                    </div>

                    <button
                      className={`p-2.5 rounded-xl ${
                        activeMeditation.id === session.id
                          ? "bg-indigo-600 text-white"
                          : "bg-white border border-gray-200 text-gray-600"
                      }`}
                    >
                      <Play className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: BREATHING EXERCISES */}
        {activeSection === "breathing" && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* Active Breathing Guide */}
            <div className="bg-gradient-to-br from-teal-900 via-slate-900 to-emerald-950 rounded-3xl p-6 sm:p-10 text-white shadow-2xl text-center">
              <div className="max-w-xl mx-auto space-y-6">
                <span className="px-3.5 py-1 bg-teal-500/20 text-teal-300 rounded-full text-xs font-semibold border border-teal-500/30">
                  {activeBreathing.subtitle}
                </span>

                <h2 className="text-2xl sm:text-3xl font-bold">{activeBreathing.title}</h2>
                <p className="text-xs text-teal-100 opacity-90">{activeBreathing.benefits}</p>

                {/* Dynamic Breathing Ring Animation */}
                <div className="py-8 flex justify-center items-center">
                  <div
                    className={`relative w-56 h-56 sm:w-64 sm:h-64 rounded-full border-4 flex items-center justify-center transition-all duration-1000 ${
                      activeBreathing.phases[currentPhaseIndex]?.type === "inhale"
                        ? "scale-110 border-teal-400 bg-teal-500/20 shadow-[0_0_50px_rgba(45,212,191,0.3)]"
                        : activeBreathing.phases[currentPhaseIndex]?.type === "hold"
                        ? "scale-105 border-indigo-400 bg-indigo-500/20 shadow-[0_0_40px_rgba(129,140,248,0.3)]"
                        : "scale-90 border-rose-400 bg-rose-500/20 shadow-[0_0_30px_rgba(251,113,133,0.2)]"
                    }`}
                  >
                    <div className="text-center space-y-1">
                      <span className="text-xs uppercase font-bold tracking-widest text-teal-200">
                        {activeBreathing.phases[currentPhaseIndex]?.name}
                      </span>
                      <span className="text-5xl font-mono font-extrabold block">
                        {phaseSecondsLeft}s
                      </span>
                      <span className="text-[11px] text-teal-100 block max-w-[150px] mx-auto opacity-80">
                        {activeBreathing.phases[currentPhaseIndex]?.instruction}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Breathing Controls */}
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={handleResetBreathing}
                    className="p-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
                    title="Reset Exercise"
                  >
                    <RotateCcw className="w-5 h-5" />
                  </button>

                  <button
                    onClick={handleToggleBreathing}
                    className="px-8 py-4 rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-900 font-extrabold hover:scale-105 shadow-xl transition-all text-sm flex items-center gap-2"
                  >
                    {breathingActive ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                    <span>{breathingActive ? "Pause Exercise" : "Start Guided Breathing"}</span>
                  </button>
                </div>

                <div className="text-xs text-teal-300 font-medium pt-2">
                  Completed Cycles: <strong className="text-white text-sm">{completedCycles}</strong>
                </div>
              </div>
            </div>

            {/* Breathing Techniques Selection */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {BREATHING_EXERCISES.map((tech) => (
                <div
                  key={tech.id}
                  onClick={() => {
                    setActiveBreathing(tech);
                    setBreathingActive(false);
                    setCurrentPhaseIndex(0);
                    setPhaseSecondsLeft(tech.phases[0].duration);
                  }}
                  className={`p-5 rounded-3xl border cursor-pointer transition-all ${
                    activeBreathing.id === tech.id
                      ? "bg-teal-50/80 border-teal-500 shadow-md ring-2 ring-teal-200"
                      : "bg-white hover:bg-gray-50 border-gray-200"
                  }`}
                >
                  <h4 className="font-bold text-sm text-gray-900 mb-1">{tech.title}</h4>
                  <p className="text-xs text-gray-500 mb-3">{tech.subtitle}</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {tech.phases.map((p, i) => (
                      <span key={i} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                        {p.name}: {p.duration}s
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: WELLNESS JOURNAL */}
        {activeSection === "journal" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Personal Reflection Journal</h2>
                <p className="text-xs text-gray-500">Record thoughts, gratitude, and emotional insights safely.</p>
              </div>
              <button
                onClick={() => setIsJournalFormOpen(!isJournalFormOpen)}
                className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-purple-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>New Reflection</span>
              </button>
            </div>

            {/* New Journal Form */}
            {isJournalFormOpen && (
              <form onSubmit={handleSaveJournal} className="bg-white rounded-3xl p-6 border border-purple-200 shadow-lg space-y-4 animate-in slide-in-from-top duration-200">
                <h3 className="font-bold text-sm text-gray-900">Write New Journal Entry</h3>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={journalTitle}
                    onChange={(e) => setJournalTitle(e.target.value)}
                    placeholder="e.g. Peaceful morning walk, overcoming a work challenge..."
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Mood Associated</label>
                    <select
                      value={journalMood}
                      onChange={(e) => setJournalMood(e.target.value)}
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {MOOD_DEFINITIONS.map((m) => (
                        <option key={m.id} value={m.label}>
                          {m.emoji} {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Tags (comma separated)</label>
                    <input
                      type="text"
                      value={journalTags}
                      onChange={(e) => setJournalTags(e.target.value)}
                      placeholder="Gratitude, Health, Growth"
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Journal Content</label>
                  <textarea
                    rows={4}
                    required
                    value={journalContent}
                    onChange={(e) => setJournalContent(e.target.value)}
                    placeholder="Express your thoughts freely..."
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  ></textarea>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsJournalFormOpen(false)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md"
                  >
                    Save Entry
                  </button>
                </div>
              </form>
            )}

            {/* Journal Entries List */}
            {journals.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-200">
                <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800">No Journal Entries Yet</h3>
                <p className="text-xs text-gray-500 mt-1">Start by writing your first reflection above.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {journals.map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full">
                          {entry.mood}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {new Date(entry.timestamp).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric"
                          })}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-gray-900 mb-2">{entry.title}</h3>
                      <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-wrap">{entry.content}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                      <div className="flex flex-wrap gap-1">
                        {entry.tags?.map((t, i) => (
                          <span key={i} className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">
                            #{t}
                          </span>
                        ))}
                      </div>

                      <button
                        onClick={() => handleDeleteJournal(entry.id)}
                        className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg"
                        title="Delete journal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
