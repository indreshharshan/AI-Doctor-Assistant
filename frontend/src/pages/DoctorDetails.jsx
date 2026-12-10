// src/pages/DoctorDetails.jsx
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer.jsx";
import {
  ArrowLeft,
  User,
  Stethoscope,
  Star,
  MapPin,
  Phone,
  Mail,
  Clock,
  HeartPulse,
  Award,
  CheckCircle2,
  CalendarDays,
  Globe,
  Languages,
  Video,
  MessageCircle,
  CalendarCheck,
  ShieldCheck,
  FileText
} from "lucide-react";
import { doctorService, INITIAL_DOCTORS } from "../services/doctorService";
import AppointmentBookingModal from "../components/AppointmentBookingModal";
import { getCurrentUser } from "../utils/roomUtils";

export default function DoctorDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = getCurrentUser();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [reportGenerated, setReportGenerated] = useState(false);

  useEffect(() => {
    let isMounted = true;
    doctorService.getDoctorById(id)
      .then((doc) => {
        if (isMounted) {
          setDoctor(doc || INITIAL_DOCTORS[0]);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setDoctor(INITIAL_DOCTORS[0]);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <h2 className="text-xl font-bold text-gray-800">Doctor not found</h2>
        <button
          onClick={() => navigate("/find-doctor")}
          className="mt-4 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-semibold text-sm"
        >
          Back to Doctors
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <Header user={currentUser} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back navigation */}
        <button
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Profile Info (2 Cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="relative flex-shrink-0">
                  <img
                    src={doctor.image}
                    alt={doctor.name}
                    className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl object-cover border-4 border-slate-100 shadow-md"
                  />
                  {doctor.availableNow && (
                    <span className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-2 border-white rounded-full ring-2 ring-emerald-100"></span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full uppercase tracking-wider">
                      {doctor.specialization}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      <ShieldCheck className="w-3.5 h-3.5" /> Board Certified
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">{doctor.name}</h1>
                  <p className="text-sm text-gray-500 mt-1 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gray-400" /> {doctor.hospital}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 mt-4 text-xs font-semibold text-gray-700">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      <span className="text-sm font-bold text-gray-900">{doctor.rating}</span>
                      <span className="text-gray-400">({doctor.reviewsCount || 100}+ patients)</span>
                    </div>
                    <span>•</span>
                    <div className="flex items-center gap-1">
                      <Award className="w-4 h-4 text-teal-600" />
                      <span>{doctor.experience} Clinical Experience</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* About Doctor */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-blue-600" />
                About {doctor.name}
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">{doctor.about}</p>

              <div className="pt-4 border-t border-gray-100">
                <h4 className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-3">
                  Core Clinical Specializations
                </h4>
                <div className="flex flex-wrap gap-2">
                  {doctor.specializations?.map((spec, i) => (
                    <span
                      key={i}
                      className="px-3 py-1.5 bg-slate-100 text-slate-800 text-xs font-medium rounded-xl border border-gray-200/60"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Generated Report View if clicked */}
            {reportGenerated && (
              <div className="bg-gradient-to-r from-teal-50 to-blue-50 border border-teal-200 rounded-3xl p-6 animate-in slide-in-from-bottom duration-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-teal-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-teal-600" /> Doctor Clinical Profile Summary
                  </h4>
                  <button
                    onClick={() => setReportGenerated(false)}
                    className="text-xs font-bold text-teal-700"
                  >
                    Close
                  </button>
                </div>
                <p className="text-xs text-gray-700 leading-relaxed">
                  Doctor Verification ID: <strong className="font-mono">MED-{doctor.id.toUpperCase()}-2026</strong>. Affiliated with {doctor.hospital}. Available for Telemedicine triage, e-prescriptions, and hospital visits.
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Actions & Schedule (1 Col) */}
          <div className="space-y-6">
            {/* Quick Action Box */}
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-lg space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <span className="text-xs text-gray-500 font-medium">Consultation Fee</span>
                <span className="text-2xl font-black text-gray-900">₹{doctor.price || 800}</span>
              </div>

              {/* Book Appointment CTA */}
              <button
                onClick={() => setIsBookingOpen(true)}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/25 hover:scale-[1.02] transition-all flex items-center justify-center gap-2 text-sm"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Book Appointment</span>
              </button>

              {/* Live Chat CTA */}
              <button
                onClick={() => navigate(`/chat/${doctor.id}`)}
                className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-gray-800 font-semibold rounded-2xl transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <MessageCircle className="w-4 h-4 text-blue-600" />
                <span>Send Message</span>
              </button>

              {/* Video Call CTA */}
              <button
                onClick={() => navigate(`/video-setup/${doctor.id}`)}
                className="w-full py-3 border border-gray-200 hover:border-blue-300 hover:bg-blue-50 text-gray-700 font-semibold rounded-2xl transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <Video className="w-4 h-4 text-teal-600" />
                <span>Video Consultation</span>
              </button>

              {/* Generate Report Button */}
              <button
                onClick={() => setReportGenerated(true)}
                className="w-full py-2.5 text-xs font-semibold text-gray-500 hover:text-gray-800 flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Generate Doctor Summary</span>
              </button>
            </div>

            {/* Working Schedule Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm space-y-4">
              <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-teal-600" />
                Working Schedule
              </h4>

              <div className="text-xs space-y-2 text-gray-600">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-500 flex-shrink-0" />
                  <span>Hours: <strong>{doctor.timing}</strong></span>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-gray-400 block mb-2">Available Days</span>
                <div className="flex flex-wrap gap-1.5">
                  {doctor.workingDays.map((day, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-teal-50 text-teal-700 border border-teal-200 rounded-lg text-xs font-bold"
                    >
                      {day}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Spoken Languages */}
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-3">
                <Globe className="w-4 h-4 text-indigo-600" />
                Languages Spoken
              </h4>
              <div className="flex flex-wrap gap-2">
                {doctor.languages.map((lang, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Booking Modal */}
      <AppointmentBookingModal
        doctor={doctor}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        onBookingSuccess={() => {
          navigate("/book-appointment");
        }}
      />

      <Footer />
    </div>
  );
}
