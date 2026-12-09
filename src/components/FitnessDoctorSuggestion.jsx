import React from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, Star, ArrowRight, ShieldCheck, Video, Award } from 'lucide-react';

export default function FitnessDoctorSuggestion({ className = '', compact = false }) {
  if (compact) {
    return (
      <Link
        to="/doctor/doc-10"
        className={`inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md hover:shadow-lg transition-all duration-200 group active:scale-95 ${className}`}
        title="Consult our Fitness Specialist - Dr. Marcus Rodrigues"
      >
        <div className="relative">
          <img
            src="/images/D10.jpg"
            alt="Dr. Marcus Rodrigues"
            className="w-8 h-8 rounded-full object-cover ring-2 ring-white/80"
          />
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-1 ring-white" />
        </div>
        <div className="text-left leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-white">Find Fitness Doctor</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 text-blue-100 font-semibold">4.9 ★</span>
          </div>
          <p className="text-[11px] text-blue-100 font-medium">Dr. Marcus (Fitness Specialist)</p>
        </div>
        <ArrowRight className="w-4 h-4 ml-1 text-blue-200 group-hover:translate-x-1 transition-transform" />
      </Link>
    );
  }

  return (
    <div className={`w-full max-w-5xl mx-auto my-8 ${className}`}>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white p-6 sm:p-7 shadow-xl border border-white/10">
        {/* Subtle backdrop glows */}
        <div className="absolute top-0 right-0 -translate-y-8 translate-x-8 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 translate-y-8 -translate-x-8 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Doctor Info Left */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 text-center sm:text-left">
            <div className="relative">
              <img
                src="/images/D10.jpg"
                alt="Dr. Marcus Rodrigues"
                className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl object-cover ring-3 ring-blue-400/40 shadow-lg"
              />
              <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center gap-0.5 shadow-xs">
                <ShieldCheck className="w-3 h-3" />
                Verified
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/20">
                <Stethoscope className="w-3.5 h-3.5 text-blue-300" />
                <span>Recommended Fitness Doctor</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center justify-center sm:justify-start gap-2">
                <span>Dr. Marcus Rodrigues</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                Fitness & Sports Medicine Specialist • 10 Years Experience. Personalized clinical guidance for safe workouts, posture correction & metabolic fitness.
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 text-xs text-slate-300">
                <span className="flex items-center gap-1 text-amber-400 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  4.9 (178 Reviews)
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-emerald-300 font-medium">
                  <Video className="w-3.5 h-3.5" />
                  Video & In-Person
                </span>
                <span>•</span>
                <span className="text-blue-200 font-medium">ActiveLife Sports Institute</span>
              </div>
            </div>
          </div>

          {/* CTA Button Right */}
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            <Link
              to="/doctor/doc-10"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 hover:shadow-xl hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Consult Fitness Doctor</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/find-doctor?specialty=Fitness"
              className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-semibold border border-white/10 hover:text-white transition-all cursor-pointer"
            >
              All Specialists
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
