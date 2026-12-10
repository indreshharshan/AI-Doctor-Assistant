// src/pages/BookAppointmentPage.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer";
import {
  Calendar,
  Clock,
  User,
  Phone,
  Video,
  Search,
  Filter,
  Star,
  ShieldCheck,
  CheckCircle,
  XCircle,
  AlertCircle,
  CalendarCheck,
  MapPin,
  MessageCircle,
  ChevronRight,
  Sparkles,
  RefreshCw,
  Trash2,
  Building
} from "lucide-react";
import { doctorService, INITIAL_DOCTORS } from "../services/doctorService";
import { appointmentService } from "../services/appointmentService";
import AppointmentBookingModal from "../components/AppointmentBookingModal";
import { getCurrentUser } from "../utils/roomUtils";

const SPECIALTIES = [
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

export default function BookAppointmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSpecialty = searchParams.get("specialty") || "All";

  const [activeTab, setActiveTab] = useState("book"); // 'book' | 'my-appointments' | 'doctor-portal'
  const [selectedSpecialty, setSelectedSpecialty] = useState(initialSpecialty);
  const [searchQuery, setSearchQuery] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Appointments state
  const [myAppointments, setMyAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  
  // Booking modal
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState(null);

  const currentUser = getCurrentUser();

  const loadDoctors = async () => {
    setLoading(true);
    try {
      const data = await doctorService.getDoctors(selectedSpecialty);
      setDoctors(data);
    } catch (e) {
      setDoctors(INITIAL_DOCTORS);
    } finally {
      setLoading(false);
    }
  };

  const loadMyAppointments = async () => {
    setAppointmentsLoading(true);
    try {
      const data = await appointmentService.getAppointments({
        patientId: currentUser?.id
      });
      setMyAppointments(data);
    } catch (e) {
      console.error(e);
    } finally {
      setAppointmentsLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors();
  }, [selectedSpecialty]);

  useEffect(() => {
    loadMyAppointments();

    const handleApptUpdate = () => {
      loadMyAppointments();
    };
    window.addEventListener("appointmentUpdated", handleApptUpdate);
    return () => window.removeEventListener("appointmentUpdated", handleApptUpdate);
  }, []);

  const handleOpenBooking = (doctor) => {
    setSelectedDoctorForBooking(doctor);
    setIsBookingModalOpen(true);
  };

  const handleCancelAppointment = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) return;
    const res = await appointmentService.cancelAppointment(id, "Cancelled by patient");
    if (res.success) {
      setActionNotice("Appointment successfully cancelled.");
      setTimeout(() => setActionNotice(null), 4000);
      loadMyAppointments();
    }
  };

  const handleStartConsultation = (appt) => {
    if (appt.consultationType === "Video Consultation") {
      navigate(`/video-call/${appt.id}`);
    } else {
      navigate(`/chat/${appt.doctorId}`);
    }
  };

  const filteredDoctors = doctors.filter((doc) => {
    const matchSearch =
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.specialization.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.hospital.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSearch;
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <Header user={currentUser} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Banner Section */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-teal-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl mb-8 relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
          
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold backdrop-blur-sm mb-3">
              <Sparkles className="w-3.5 h-3.5 text-yellow-300" /> Real-Time Doctor Availability & Telehealth
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Book Doctor Appointments
            </h1>
            <p className="mt-2 text-blue-100 text-sm sm:text-base leading-relaxed">
              Consult with board-certified specialists online via HD video or schedule clinic visits with live calendar slots.
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-white/20">
            <button
              onClick={() => setActiveTab("book")}
              className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 ${
                activeTab === "book"
                  ? "bg-white text-blue-700 shadow-lg scale-105"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Book Appointment</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("my-appointments");
                loadMyAppointments();
              }}
              className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 ${
                activeTab === "my-appointments"
                  ? "bg-white text-blue-700 shadow-lg scale-105"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <CalendarCheck className="w-4 h-4" />
              <span>My Appointments ({myAppointments.length})</span>
            </button>
          </div>
        </div>

        {actionNotice && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-sm font-medium flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span>{actionNotice}</span>
            </div>
            <button onClick={() => setActionNotice(null)} className="text-emerald-700 font-bold">×</button>
          </div>
        )}

        {/* TAB 1: BOOK APPOINTMENT */}
        {activeTab === "book" && (
          <div className="space-y-6">
            {/* Search and Filters Bar */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-200 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="Search doctor by name, specialty, or clinic..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                </div>
              </div>

              {/* Specialties Filter Pills */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
                {SPECIALTIES.map((spec) => (
                  <button
                    key={spec}
                    onClick={() => setSelectedSpecialty(spec)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                      selectedSpecialty === spec
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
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
                <p className="text-sm font-medium">Fetching available doctors and schedules...</p>
              </div>
            ) : filteredDoctors.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-200">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-gray-800">No doctors found</h3>
                <p className="text-sm text-gray-500 mt-1">Try adjusting your specialty filter or search keywords.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredDoctors.map((doctor) => (
                  <div
                    key={doctor.id}
                    className="bg-white rounded-3xl border border-gray-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between group"
                  >
                    <div className="p-6">
                      {/* Top row */}
                      <div className="flex items-start gap-4">
                        <div className="relative flex-shrink-0">
                          <img
                            src={doctor.image}
                            alt={doctor.name}
                            className="w-20 h-20 rounded-2xl object-cover border-2 border-gray-100 shadow-sm group-hover:scale-105 transition-transform duration-300"
                          />
                          {doctor.availableNow && (
                            <span
                              title="Available for immediate consultation"
                              className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full ring-2 ring-emerald-100"
                            ></span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <span className="inline-block text-[11px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full uppercase tracking-wider mb-1">
                            {doctor.specialization}
                          </span>
                          <h3 className="text-lg font-bold text-gray-900 truncate">{doctor.name}</h3>
                          <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-1">
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            <span className="font-semibold text-gray-800">{doctor.rating}</span>
                            <span>({doctor.reviewsCount || 80}+ reviews)</span>
                          </div>
                        </div>
                      </div>

                      {/* Doctor details */}
                      <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-xs text-gray-600">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="truncate">{doctor.hospital}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                          <span>{doctor.timing} ({doctor.workingDays.join(", ")})</span>
                        </div>
                      </div>

                      {/* Specializations Tags */}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {doctor.specializations?.slice(0, 3).map((spec, i) => (
                          <span
                            key={i}
                            className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md text-[10px] font-medium"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Bottom action row */}
                    <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-gray-400 block font-semibold">
                          Consult Fee
                        </span>
                        <span className="text-base font-extrabold text-gray-900">
                          ₹{doctor.price || 800}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/chat/${doctor.id}`)}
                          title="Chat with doctor"
                          className="p-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 hover:text-blue-600 hover:border-blue-300 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleOpenBooking(doctor)}
                          className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 hover:scale-105 transition-all flex items-center gap-1.5"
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
          </div>
        )}

        {/* TAB 2: MY APPOINTMENTS */}
        {activeTab === "my-appointments" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-blue-600" />
                Your Appointments & Bookings
              </h2>
              <button
                onClick={loadMyAppointments}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            {appointmentsLoading ? (
              <div className="py-12 text-center text-gray-500">Loading your appointments...</div>
            ) : myAppointments.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-200 shadow-sm">
                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-gray-800">No Appointments Booked Yet</h3>
                <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                  You haven't scheduled any doctor appointments yet. Choose a specialist to book your first slot.
                </p>
                <button
                  onClick={() => setActiveTab("book")}
                  className="mt-6 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-md"
                >
                  Browse Doctors & Slots
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {myAppointments.map((appt) => {
                  const isConfirmed = appt.status === "Confirmed";
                  const isCancelled = appt.status === "Cancelled";

                  return (
                    <div
                      key={appt.id}
                      className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <img
                          src={appt.doctorImage || "/images/D1.png"}
                          alt={appt.doctorName}
                          className="w-16 h-16 rounded-2xl object-cover border border-gray-200"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                              {appt.id}
                            </span>
                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                                isConfirmed
                                  ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                                  : isCancelled
                                  ? "bg-rose-50 text-rose-600 border border-rose-200"
                                  : "bg-amber-50 text-amber-600 border border-amber-200"
                              }`}
                            >
                              {appt.status}
                            </span>
                          </div>

                          <h3 className="text-lg font-bold text-gray-900 mt-1">{appt.doctorName}</h3>
                          <p className="text-xs text-gray-500">{appt.doctorSpecialty} • Fee: ₹{appt.doctorFee || 800}</p>

                          <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-gray-700">
                            <span className="flex items-center gap-1 font-semibold text-blue-800 bg-blue-50/80 px-2.5 py-1 rounded-lg">
                              <Calendar className="w-3.5 h-3.5 text-blue-600" />
                              {appt.date} at {appt.timeSlot}
                            </span>
                            <span className="flex items-center gap-1 text-gray-600">
                              {appt.consultationType === "Video Consultation" ? (
                                <Video className="w-3.5 h-3.5 text-blue-600" />
                              ) : (
                                <Building className="w-3.5 h-3.5 text-teal-600" />
                              )}
                              {appt.consultationType}
                            </span>
                          </div>

                          {appt.reason && (
                            <p className="text-xs text-gray-500 mt-2 bg-gray-50 p-2 rounded-xl">
                              <span className="font-medium text-gray-700">Reason:</span> {appt.reason}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end pt-3 md:pt-0 border-t md:border-0 border-gray-100">
                        {isConfirmed && (
                          <button
                            onClick={() => handleStartConsultation(appt)}
                            className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Join Consultation</span>
                          </button>
                        )}

                        <button
                          onClick={() => navigate(`/chat/${appt.doctorId}`)}
                          className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Chat</span>
                        </button>

                        {isConfirmed && (
                          <button
                            onClick={() => handleCancelAppointment(appt.id)}
                            className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-semibold transition-colors"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Booking Modal */}
      <AppointmentBookingModal
        doctor={selectedDoctorForBooking}
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onBookingSuccess={() => {
          loadMyAppointments();
        }}
      />

      <Footer />
    </div>
  );
}
