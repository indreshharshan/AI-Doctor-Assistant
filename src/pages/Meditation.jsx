// src/pages/Meditation.jsx
import React, { useState, useEffect } from "react";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer";
import {
  Headphones,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Sparkles,
  CheckCircle2,
  Clock,
  ArrowRight
} from "lucide-react";
import {
  mentalHealthService,
  MEDITATION_SESSIONS,
  audioSynth
} from "../services/mentalHealthService";
import { getCurrentUser } from "../utils/roomUtils";
import { Link } from "react-router-dom";
import FitnessDoctorSuggestion from "../components/FitnessDoctorSuggestion";

export default function Meditation() {
  const currentUser = getCurrentUser();
  const [activeMeditation, setActiveMeditation] = useState(MEDITATION_SESSIONS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MEDITATION_SESSIONS[0].durationSeconds);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let timer = null;
    if (isPlaying && secondsLeft > 0) {
      timer = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsPlaying(false);
            setCompleted(true);
            audioSynth.playTibetanBowl(528, 3.5);
            mentalHealthService.logMeditationSession({
              title: activeMeditation.title,
              durationMinutes: activeMeditation.durationMinutes
            });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, secondsLeft, activeMeditation]);

  const handleSelect = (session) => {
    setActiveMeditation(session);
    setIsPlaying(false);
    setSecondsLeft(session.durationSeconds);
    setCompleted(false);
  };

  const handleToggle = () => {
    if (!isPlaying) {
      audioSynth.playTibetanBowl(432, 2.0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setSecondsLeft(activeMeditation.durationSeconds);
    setCompleted(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <Header user={currentUser} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Main Audio Player Card */}
        <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-2xl relative overflow-hidden">
          <div className="text-center max-w-xl mx-auto space-y-6">
            <span className="px-3.5 py-1 bg-white/10 rounded-full text-xs font-semibold backdrop-blur-sm text-indigo-200">
              {activeMeditation.category} • {activeMeditation.instructor}
            </span>

            <h1 className="text-2xl sm:text-4xl font-extrabold">{activeMeditation.title}</h1>
            <p className="text-xs sm:text-sm text-indigo-100 opacity-90">{activeMeditation.description}</p>

            {/* Timer Visual */}
            <div className="py-6 flex justify-center">
              <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-full border-4 border-indigo-500/30 flex items-center justify-center">
                <div
                  className={`absolute inset-0 rounded-full border-4 border-teal-400 border-t-transparent ${
                    isPlaying ? "animate-spin" : ""
                  }`}
                ></div>

                <div className="text-center">
                  <span className="text-5xl font-mono font-extrabold tracking-wider">
                    {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
                  </span>
                  <span className="block text-[11px] text-indigo-200 uppercase tracking-widest mt-1">
                    {completed ? "Session Complete!" : isPlaying ? "Breathing in stillness" : "Paused"}
                  </span>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={handleReset}
                className="p-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
                title="Reset"
              >
                <RotateCcw className="w-5 h-5" />
              </button>

              <button
                onClick={handleToggle}
                className="p-5 rounded-full bg-gradient-to-r from-teal-400 to-indigo-500 text-slate-900 font-extrabold hover:scale-105 shadow-xl transition-all"
              >
                {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 ml-1" />}
              </button>

              <button
                onClick={() => audioSynth.playTibetanBowl(432, 2.5)}
                className="p-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
                title="Tibetan Bowl Chime"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            {/* Steps */}
            <div className="bg-white/5 rounded-2xl p-4 text-xs text-indigo-200 border border-white/10 text-left space-y-1">
              <h4 className="font-bold text-white mb-1">Meditation Step Guide:</h4>
              {activeMeditation.guidedSteps?.map((step, idx) => (
                <p key={idx}>• {step}</p>
              ))}
            </div>
          </div>
        </div>

        {/* Fitness & Wellness Doctor Suggestion */}
        <FitnessDoctorSuggestion subtitle="Need personalized mindfulness guidance, breathing routines, or stress recovery? Consult Dr. Marcus Rodrigues." />

        {/* Sessions Catalog */}
        <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-900">Choose a Meditation Session</h3>
            <Link
              to="/MentalHealth"
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
            >
              <span>Explore Full Wellness Suite</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MEDITATION_SESSIONS.map((session) => (
              <div
                key={session.id}
                onClick={() => handleSelect(session)}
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
      </main>

      <Footer />
    </div>
  );
}
