// src/pages/FindDoctor.jsx
import React, { useEffect, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Heart,
  Stethoscope,
  Star,
  Search,
  Filter,
  MapPin,
  Clock,
  Calendar,
  Video,
  MessageCircle,
  CalendarCheck,
  ShieldCheck,
  Award,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer.jsx";
import { doctorService, INITIAL_DOCTORS } from "../services/doctorService";
import AppointmentBookingModal from "../components/AppointmentBookingModal";
import { getCurrentUser } from "../utils/roomUtils";

const AD_BANNERS = [
  {
    id: 1,
    title: "Ads 1",
    image: "/images/Ads 1.png",
    tag: "Special Offer",
  },
  {
    id: 2,
    title: "Ads 2",
    image: "/images/Ads 2.png",
    tag: "Featured Care",
  },
  {
    id: 3,
    title: "Ads 3",
    image: "/images/Ads 3.jpeg",
    tag: "Exclusive",
  },
];

const SPECIALTIES = [
  "All",
  "Cardiologist",
  "Neurologist",
  "Orthopedic",
  "Dermatologist",
  "Pediatrician",
  "General Physician",
  "Psychiatrist",
  "Gynecologist",
  "Fitness"
];

export default function FindDoctor() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const specialtyParam = searchParams.get("specialty") || "All";

  const [selectedSpecialty, setSelectedSpecialty] = useState(specialtyParam);
  const [searchQuery, setSearchQuery] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  // Auto scrolling ads slider state
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [adDirection, setAdDirection] = useState(1);
  const [isAdPaused, setIsAdPaused] = useState(false);

  // Auto slide every 3 seconds
  useEffect(() => {
    if (isAdPaused) return;
    const interval = setInterval(() => {
      setAdDirection(1);
      setCurrentAdIndex((prev) => (prev + 1) % AD_BANNERS.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [isAdPaused]);

  const handleNextAd = () => {
    setAdDirection(1);
    setCurrentAdIndex((prev) => (prev + 1) % AD_BANNERS.length);
  };

  const handlePrevAd = () => {
    setAdDirection(-1);
    setCurrentAdIndex((prev) => (prev - 1 + AD_BANNERS.length) % AD_BANNERS.length);
  };

  const handleDotClick = (index) => {
    setAdDirection(index > currentAdIndex ? 1 : -1);
    setCurrentAdIndex(index);
  };

  const adVariants = {
    enter: (dir) => ({
      x: dir > 0 ? "100%" : "-100%",
      opacity: 0,
    }),
    center: {
      x: "0%",
      opacity: 1,
    },
    exit: (dir) => ({
      x: dir > 0 ? "-100%" : "100%",
      opacity: 0,
    }),
  };

  // Booking Modal State
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  const currentUser = getCurrentUser();

  const fetchDoctors = async (spec) => {
    setLoading(true);
    try {
      const list = await doctorService.getDoctors(spec);
      setDoctors(list);
    } catch (err) {
      console.error("Failed to load doctors:", err);
      setDoctors(INITIAL_DOCTORS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (specialtyParam) {
      setSelectedSpecialty(specialtyParam);
    }
  }, [specialtyParam]);

  useEffect(() => {
    fetchDoctors(selectedSpecialty);
  }, [selectedSpecialty]);

  const handleChatWithDoctor = (doctorId) => {
    navigate(`/chat/${doctorId}`);
  };

  const handleVideoCall = (doctorId) => {
    navigate(`/video-setup/${doctorId}`);
  };

  const handleBookSlot = (doctor) => {
    setSelectedDoctorForBooking(doctor);
    setIsBookingOpen(true);
  };

  const filteredDoctors = doctors.filter((d) => {
    const q = searchQuery.toLowerCase();
    return (
      d.name.toLowerCase().includes(q) ||
      d.specialization.toLowerCase().includes(q) ||
      d.hospital.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <Header user={currentUser} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Auto Scrolling Ads Banner Slider (All Banners Same Size) */}
        <div
          className="relative w-full h-52 sm:h-64 md:h-80 lg:h-96 rounded-3xl overflow-hidden shadow-xl border border-slate-200/80 bg-slate-900 group select-none"
          onMouseEnter={() => setIsAdPaused(true)}
          onMouseLeave={() => setIsAdPaused(false)}
        >
          <AnimatePresence initial={false} custom={adDirection}>
            <motion.div
              key={currentAdIndex}
              custom={adDirection}
              variants={adVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: "spring", stiffness: 280, damping: 30 },
                opacity: { duration: 0.35 },
              }}
              className="absolute inset-0 w-full h-full"
            >
              <img
                src={AD_BANNERS[currentAdIndex].image}
                alt={AD_BANNERS[currentAdIndex].title}
                className="w-full h-full object-cover object-center"
              />
              {/* Subtle dark gradient overlay on bottom for depth */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/20 pointer-events-none" />
            </motion.div>
          </AnimatePresence>

          {/* Left / Right Navigation Arrow Buttons */}
          <button
            onClick={handlePrevAd}
            aria-label="Previous Ad"
            className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-105 border border-white/20 shadow-lg"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={handleNextAd}
            aria-label="Next Ad"
            className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-105 border border-white/20 shadow-lg"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Navigation Dots Indicator */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/35 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20">
            {AD_BANNERS.map((ad, idx) => (
              <button
                key={ad.id}
                onClick={() => handleDotClick(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`transition-all duration-300 rounded-full ${
                  idx === currentAdIndex
                    ? "w-6 h-2 bg-white shadow-xs"
                    : "w-2 h-2 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Search & Specialty Filter Controls */}
        <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm space-y-4">
          <div className="relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-4 top-3.5" />
            <input
              type="text"
              placeholder="Search by doctor name, medical specialty, or hospital..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Specialty Filter Chips */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {SPECIALTIES.map((spec) => (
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

        {/* Doctor Cards Grid */}
        {loading ? (
          <div className="py-16 text-center text-gray-500">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
            <p className="text-sm font-medium">Loading verified medical specialists...</p>
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gray-200 shadow-sm">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-800">No Specialists Found</h3>
            <p className="text-xs text-gray-500 mt-1">Try selecting a different specialty or clearing your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDoctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-3xl border border-gray-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between group"
              >
                <div className="p-6">
                  {/* Doctor Card Top */}
                  <div className="flex items-start gap-4">
                    <div className="relative flex-shrink-0">
                      <img
                        src={doc.image}
                        alt={doc.name}
                        className="w-20 h-20 rounded-2xl object-cover border-2 border-gray-100 shadow-sm group-hover:scale-105 transition-transform"
                      />
                      {doc.availableNow && (
                        <span
                          title="Online & Ready"
                          className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full ring-2 ring-emerald-100"
                        ></span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="inline-block text-[11px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full uppercase tracking-wider mb-1">
                        {doc.specialization}
                      </span>
                      <h3 className="text-lg font-bold text-gray-900 truncate">{doc.name}</h3>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-1">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span className="font-semibold text-gray-800">{doc.rating}</span>
                        <span>• {doc.experience} Experience</span>
                      </div>
                    </div>
                  </div>

                  {/* Hospital & Working Schedule */}
                  <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-xs text-gray-600">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="truncate">{doc.hospital}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                      <span>{doc.timing}</span>
                    </div>
                  </div>

                  {/* Specialization Tags */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {doc.specializations?.slice(0, 3).map((spec, i) => (
                      <span
                        key={i}
                        className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md text-[10px] font-medium"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Action Row */}
                <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-gray-400 block font-semibold">
                      Fee
                    </span>
                    <span className="text-base font-extrabold text-gray-900">
                      ₹{doc.price || 800}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleChatWithDoctor(doc.id)}
                      title="Chat with doctor"
                      className="p-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 hover:text-blue-600 hover:border-blue-300 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleVideoCall(doc.id)}
                      title="Start Video Consultation"
                      className="p-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 hover:text-teal-600 hover:border-teal-300 transition-colors"
                    >
                      <Video className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleBookSlot(doc)}
                      className="px-4 py-2.5 bg-[#1458F7] hover:bg-[#0d47d9] text-white text-xs font-bold rounded-xl shadow-md shadow-[#1458F7]/25 hover:scale-105 transition-all flex items-center gap-1.5"
                    >
                      <CalendarCheck className="w-3.5 h-3.5" />
                      <span>Book Slot</span>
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