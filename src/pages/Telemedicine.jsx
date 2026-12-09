// src/pages/Telemedicine.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Video,
  Clock,
  Star,
  Globe,
  Wifi,
  Shield,
  Calendar,
  Users,
  Phone,
  CheckCircle,
  Award,
  MapPin,
  CalendarCheck,
  MessageCircle,
  ShieldCheck
} from "lucide-react";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer.jsx";
import { doctorService, INITIAL_DOCTORS } from "../services/doctorService";
import AppointmentBookingModal from "../components/AppointmentBookingModal";
import { getCurrentUser } from "../utils/roomUtils";

export default function Telemedicine() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSpecialty, setSelectedSpecialty] = useState("All");

  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  const currentUser = getCurrentUser();

  const specialties = [
    "All",
    "Cardiologist",
    "Neurologist",
    "Orthopedic",
    "Dermatologist",
    "Pediatrician",
    "General Physician",
    "Psychiatrist",
    "Gynecologist"
  ];

  useEffect(() => {
    doctorService.getDoctors(selectedSpecialty)
      .then((data) => {
        setDoctors(data);
        setLoading(false);
      })
      .catch(() => {
        setDoctors(INITIAL_DOCTORS);
        setLoading(false);
      });
  }, [selectedSpecialty]);

  const handleVideoConsultation = (doctorId) => {
    navigate(`/video-setup/${doctorId}`);
  };

  const handleScheduleCall = (doctor) => {
    setSelectedDoctorForBooking(doctor);
    setIsBookingOpen(true);
  };

  const handleChat = (doctorId) => {
    navigate(`/chat/${doctorId}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <Header user={currentUser} />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-700 via-indigo-700 to-teal-600 text-white py-16 px-4 shadow-xl">
        <div className="max-w-7xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center space-x-2 bg-white/20 px-4 py-2 rounded-full text-xs font-semibold backdrop-blur-md">
            <Video className="w-4 h-4 text-emerald-300" />
            <span>Encrypted Telehealth • Zero Travel Time</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            Instant Video Doctor Consultations
          </h1>
          <p className="text-base sm:text-lg text-blue-100 max-w-3xl mx-auto leading-relaxed">
            Connect face-to-face with board-certified medical doctors in under 2 minutes. Get verified prescriptions, clinical guidance, and remote health monitoring from home.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-6 text-xs">
            <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
              <ShieldCheck className="w-6 h-6 mx-auto mb-1 text-emerald-300" />
              <h3 className="font-bold">100% Encrypted</h3>
              <p className="text-blue-100 text-[11px]">HIPAA-standard secure</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
              <Clock className="w-6 h-6 mx-auto mb-1 text-teal-300" />
              <h3 className="font-bold">Available 24/7</h3>
              <p className="text-blue-100 text-[11px]">Round-the-clock specialists</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
              <Award className="w-6 h-6 mx-auto mb-1 text-yellow-300" />
              <h3 className="font-bold">Licensed Doctors</h3>
              <p className="text-blue-100 text-[11px]">Verified clinical MDs</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
              <Wifi className="w-6 h-6 mx-auto mb-1 text-indigo-300" />
              <h3 className="font-bold">HD Video & Audio</h3>
              <p className="text-blue-100 text-[11px]">Crystal clear connections</p>
            </div>
          </div>
        </div>
      </section>

      {/* Specialty Filter & Doctor List */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Filter Specialists by Category</h2>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {specialties.map((spec) => (
              <button
                key={spec}
                onClick={() => setSelectedSpecialty(spec)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedSpecialty === spec
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-105"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                }`}
              >
                {spec}
              </button>
            ))}
          </div>
        </div>

        {/* Doctors Grid */}
        {loading ? (
          <div className="py-16 text-center text-gray-500">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
            <p className="text-sm font-medium">Connecting to telemedicine portal...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {doctors.map((doctor) => (
              <div
                key={doctor.id}
                className="bg-white rounded-3xl border border-gray-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {/* Doctor Banner Header */}
                  <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-5 text-white relative">
                    {doctor.availableNow && (
                      <div className="absolute top-4 right-4">
                        <span className="flex items-center gap-1 bg-emerald-500 text-white px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-sm">
                          <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                          <span>Online Now</span>
                        </span>
                      </div>
                    )}
                    
                    <div className="flex items-center space-x-3.5">
                      <img
                        src={doctor.image}
                        alt={doctor.name}
                        className="w-16 h-16 rounded-2xl object-cover border-2 border-white/50 shadow-md"
                      />
                      <div>
                        <h3 className="text-lg font-bold leading-tight">{doctor.name}</h3>
                        <p className="text-blue-100 text-xs font-medium">{doctor.specialization}</p>
                        <div className="flex items-center gap-1.5 mt-1 text-xs">
                          <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                          <span className="font-bold">{doctor.rating}</span>
                          <span className="text-blue-200 text-[11px]">• {doctor.experience}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Doctor Info Grid */}
                  <div className="p-5 space-y-4">
                    <div className="bg-slate-50 rounded-2xl p-3 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-400 block text-[10px] font-semibold uppercase">Consult Fee</span>
                        <span className="font-bold text-emerald-700 text-sm">₹{doctor.price || 800}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px] font-semibold uppercase">Response Time</span>
                        <span className="font-bold text-blue-700 text-xs">Under 2 mins</span>
                      </div>
                      <div className="col-span-2 pt-1 border-t border-gray-100 flex items-center gap-1 text-[11px] text-gray-500">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        <span>Hours: {doctor.timing}</span>
                      </div>
                    </div>

                    {/* Specializations Tags */}
                    <div>
                      <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                        Specialties
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {doctor.specializations?.slice(0, 3).map((spec, index) => (
                          <span
                            key={index}
                            className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md text-[10px] font-medium"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="p-4 bg-gray-50/80 border-t border-gray-100 space-y-2">
                  {doctor.availableNow ? (
                    <button
                      onClick={() => handleVideoConsultation(doctor.id)}
                      className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white py-3 px-4 rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                    >
                      <Video className="w-4 h-4" />
                      <span>Start Instant Video Call</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleScheduleCall(doctor)}
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-3 px-4 rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Schedule Video Slot</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleChat(doctor.id)}
                      className="py-2 px-3 border border-gray-200 bg-white hover:bg-slate-50 text-gray-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-blue-600" />
                      <span>Chat</span>
                    </button>

                    <button
                      onClick={() => navigate(`/doctor/${doctor.id}`)}
                      className="py-2 px-3 border border-gray-200 bg-white hover:bg-slate-50 text-gray-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Full Bio</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Booking Modal */}
      <AppointmentBookingModal
        doctor={selectedDoctorForBooking}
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
