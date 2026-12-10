// src/components/AppointmentBookingModal.jsx
import React, { useState, useEffect } from "react";
import {
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  Video,
  Building2,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CreditCard,
  CalendarCheck
} from "lucide-react";
import { appointmentService } from "../services/appointmentService";
import { getCurrentUser } from "../utils/roomUtils";

export default function AppointmentBookingModal({ doctor, isOpen, onClose, onBookingSuccess }) {
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [step, setStep] = useState(1); // 1: Date & Time, 2: Patient Details, 3: Confirmation Success
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [bookedAppointment, setBookedAppointment] = useState(null);

  const currentUser = getCurrentUser();

  const [formData, setFormData] = useState({
    patientName: currentUser?.user_metadata?.full_name || currentUser?.name || "",
    patientEmail: currentUser?.email || "",
    patientPhone: currentUser?.phone || "",
    patientAge: "28",
    patientGender: "Male",
    consultationType: "Video Consultation",
    reason: "",
    notes: ""
  });

  // Generate next 14 days for quick horizontal date picker
  const availableDates = Array.from({ length: 14 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split("T")[0];
    const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
    const dayNumber = d.getDate();
    const monthName = d.toLocaleDateString("en-US", { month: "short" });
    const isToday = i === 0;
    return { dateStr, dayName, dayNumber, monthName, isToday };
  });

  // Load slot availability whenever selectedDate or doctor changes
  useEffect(() => {
    if (!doctor || !isOpen) return;

    let isMounted = true;
    setLoadingSlots(true);
    setSelectedSlot(null);
    setBookingError(null);

    appointmentService.getDoctorAvailability(doctor.id, selectedDate)
      .then((res) => {
        if (isMounted) {
          setAvailability(res);
          setLoadingSlots(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setAvailability({ isAvailable: false, reason: err.message, slots: [] });
          setLoadingSlots(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [doctor, selectedDate, isOpen]);

  if (!isOpen || !doctor) return null;

  const handleDateChange = (dateStr) => {
    setSelectedDate(dateStr);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleProceedToDetails = () => {
    if (!selectedSlot) {
      setBookingError("Please select an available time slot.");
      return;
    }
    setBookingError(null);
    setStep(2);
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!formData.patientName || !formData.patientPhone) {
      setBookingError("Please provide your name and phone number.");
      return;
    }

    setBookingLoading(true);
    setBookingError(null);

    const bookingPayload = {
      doctorId: doctor.id,
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialization,
      doctorImage: doctor.image,
      doctorFee: doctor.price || 800,
      date: selectedDate,
      timeSlot: selectedSlot.time,
      patientId: currentUser?.id || `patient_${Date.now()}`,
      patientName: formData.patientName,
      patientEmail: formData.patientEmail,
      patientPhone: formData.patientPhone,
      patientAge: formData.patientAge,
      patientGender: formData.patientGender,
      consultationType: formData.consultationType,
      reason: formData.reason,
      notes: formData.notes
    };

    const result = await appointmentService.bookAppointment(bookingPayload);
    setBookingLoading(false);

    if (result.success) {
      setBookedAppointment(result.appointment);
      setStep(3);
      if (onBookingSuccess) onBookingSuccess(result.appointment);
    } else {
      setBookingError(result.error || "Failed to confirm appointment. Please try another slot.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Pinned Header */}
        <div className="flex-shrink-0 bg-gradient-to-r from-[#1458F7] via-[#0d4ee8] to-[#0a3ecb] p-5 sm:p-6 text-white relative shadow-sm">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-3.5 pr-8">
            <img
              src={doctor.image}
              alt={doctor.name}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-white/50 shadow-md flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-semibold backdrop-blur-sm mb-1 text-white">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified Specialist
              </div>
              <h3 className="text-lg sm:text-xl font-bold truncate">{doctor.name}</h3>
              <p className="text-blue-100 text-xs sm:text-sm truncate">
                {doctor.specialization} • {doctor.experience} Experience
              </p>
            </div>
          </div>

          {/* Stepper Indicator */}
          <div className="flex items-center justify-between mt-5 pt-3.5 border-t border-white/20 text-xs font-medium">
            <div className={`flex items-center gap-1.5 ${step >= 1 ? "text-white font-bold" : "text-white/60"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${step >= 1 ? "bg-white text-[#1458F7] font-extrabold" : "bg-white/20"}`}>
                1
              </span>
              <span>Date & Slot</span>
            </div>
            <div className="w-8 h-0.5 bg-white/25"></div>
            <div className={`flex items-center gap-1.5 ${step >= 2 ? "text-white font-bold" : "text-white/60"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${step >= 2 ? "bg-white text-[#1458F7] font-extrabold" : "bg-white/20"}`}>
                2
              </span>
              <span>Patient Details</span>
            </div>
            <div className="w-8 h-0.5 bg-white/25"></div>
            <div className={`flex items-center gap-1.5 ${step === 3 ? "text-white font-bold" : "text-white/60"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${step === 3 ? "bg-white text-[#1458F7] font-extrabold" : "bg-white/20"}`}>
                3
              </span>
              <span>Confirmed</span>
            </div>
          </div>
        </div>

        {/* STEP 1: Select Date & Time Slot */}
        {step === 1 && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 [scrollbar-width:thin]">
              {bookingError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs sm:text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{bookingError}</span>
                </div>
              )}

              {/* Date Picker Carousel */}
              <div>
                <label className="block text-xs sm:text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#1458F7]" />
                  Select Appointment Date
                </label>
                <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {availableDates.map((item) => {
                    const isSelected = selectedDate === item.dateStr;
                    return (
                      <button
                        key={item.dateStr}
                        type="button"
                        onClick={() => handleDateChange(item.dateStr)}
                        className={`flex-shrink-0 w-14 py-2 px-1.5 rounded-xl flex flex-col items-center justify-center transition-all duration-150 border text-center ${
                          isSelected
                            ? "bg-[#1458F7] text-white border-[#1458F7] shadow-md shadow-[#1458F7]/25 font-bold scale-105"
                            : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200"
                        }`}
                      >
                        <span className="text-[10px] uppercase font-bold tracking-wider">{item.dayName}</span>
                        <span className="text-base font-extrabold my-0.5">{item.dayNumber}</span>
                        <span className="text-[10px] opacity-75">{item.monthName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Slots Section */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <label className="text-xs sm:text-sm font-bold text-gray-800 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#1458F7]" />
                    Available Time Slots ({selectedDate})
                  </label>
                  {availability?.isAvailable && (
                    <span className="text-xs font-semibold text-[#1458F7] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                      {availability.availableSlotsCount} slots free
                    </span>
                  )}
                </div>

                {loadingSlots ? (
                  <div className="py-10 text-center text-gray-500 flex flex-col items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1458F7] mb-2"></div>
                    <span className="text-xs text-gray-500">Checking doctor's real-time schedule...</span>
                  </div>
                ) : !availability?.isAvailable ? (
                  <div className="p-5 bg-amber-50 rounded-2xl border border-amber-200 text-center">
                    <p className="text-amber-800 font-semibold text-sm">{availability?.reason || "Doctor unavailable on this date."}</p>
                    <p className="text-xs text-amber-600 mt-1">Please select another date above.</p>
                  </div>
                ) : availability.slots.length === 0 ? (
                  <div className="p-5 bg-gray-50 rounded-2xl text-center text-gray-500 text-sm">
                    No time slots configured for this date.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {["Morning", "Afternoon", "Evening"].map((period) => {
                      const periodSlots = availability.slots.filter((s) => s.periodCategory === period);
                      if (periodSlots.length === 0) return null;

                      return (
                        <div key={period}>
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                            {period}
                          </h4>
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                            {periodSlots.map((slot, idx) => {
                              const isSelected = selectedSlot?.time === slot.time;
                              const isAvailable = slot.status === "available";

                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  disabled={!isAvailable}
                                  onClick={() => setSelectedSlot(slot)}
                                  title={slot.disabledReason || "Available for booking"}
                                  className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all duration-150 border flex flex-col items-center justify-center gap-0.5 ${
                                    isSelected
                                      ? "bg-[#1458F7] text-white border-[#1458F7] shadow-md ring-2 ring-blue-200 scale-[1.02]"
                                      : isAvailable
                                      ? "bg-white hover:bg-blue-50 text-gray-800 border-gray-200 hover:border-blue-300"
                                      : slot.status === "booked"
                                      ? "bg-rose-50/70 text-rose-400 border-rose-100 cursor-not-allowed line-through opacity-70"
                                      : "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed opacity-60"
                                  }`}
                                >
                                  <span>{slot.time}</span>
                                  {slot.status === "booked" && (
                                    <span className="text-[9px] text-rose-500 no-underline font-normal">Booked</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Pinned Bottom Footer for Step 1 */}
            <div className="flex-shrink-0 bg-slate-50 border-t border-gray-100 p-4 sm:px-6 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-gray-500 font-bold block">Consultation Fee</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-extrabold text-gray-900">₹{doctor.price || 800}</span>
                  <span className="text-[10px] text-[#1458F7] bg-blue-100/70 px-1.5 py-0.5 rounded font-semibold">Standard</span>
                </div>
              </div>
              <button
                type="button"
                disabled={!selectedSlot}
                onClick={handleProceedToDetails}
                className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-150 flex items-center gap-1.5 ${
                  selectedSlot
                    ? "bg-[#1458F7] hover:bg-[#0d47d9] text-white shadow-md shadow-[#1458F7]/25 hover:scale-[1.02] active:scale-95"
                    : "bg-gray-200 text-gray-400 cursor-not-allowed"
                }`}
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Patient Details Form */}
        {step === 2 && (
          <form onSubmit={handleConfirmBooking} className="flex-1 flex flex-col min-h-0">
            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 [scrollbar-width:thin]">
              {bookingError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs sm:text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{bookingError}</span>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-100 p-3 rounded-2xl flex items-center justify-between text-xs text-blue-950">
                <div>
                  <span className="font-bold">Slot Selected: </span>
                  {selectedDate} at <span className="font-semibold text-[#1458F7]">{selectedSlot?.time}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-[#1458F7] underline font-bold hover:text-[#0b38b8]"
                >
                  Change Slot
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Patient Full Name *</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      name="patientName"
                      required
                      value={formData.patientName}
                      onChange={handleInputChange}
                      placeholder="e.g. John Doe"
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1458F7]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number *</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      name="patientPhone"
                      required
                      value={formData.patientPhone}
                      onChange={handleInputChange}
                      placeholder="+91 98765 43210"
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1458F7]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      name="patientEmail"
                      value={formData.patientEmail}
                      onChange={handleInputChange}
                      placeholder="patient@example.com"
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1458F7]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Age</label>
                  <input
                    type="number"
                    name="patientAge"
                    min="1"
                    max="120"
                    value={formData.patientAge}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1458F7]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Gender</label>
                  <select
                    name="patientGender"
                    value={formData.patientGender}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1458F7]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">Consultation Mode</label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all ${
                      formData.consultationType === "Video Consultation"
                        ? "bg-blue-50 border-[#1458F7] text-[#1458F7] font-semibold shadow-xs"
                        : "bg-gray-50 border-gray-200 text-gray-700"
                    }`}
                  >
                    <input
                      type="radio"
                      name="consultationType"
                      value="Video Consultation"
                      checked={formData.consultationType === "Video Consultation"}
                      onChange={handleInputChange}
                      className="hidden"
                    />
                    <Video className="w-4 h-4 text-[#1458F7]" />
                    <span className="text-xs">HD Video Call</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all ${
                      formData.consultationType === "Clinic Visit"
                        ? "bg-blue-50 border-[#1458F7] text-[#1458F7] font-semibold shadow-xs"
                        : "bg-gray-50 border-gray-200 text-gray-700"
                    }`}
                  >
                    <input
                      type="radio"
                      name="consultationType"
                      value="Clinic Visit"
                      checked={formData.consultationType === "Clinic Visit"}
                      onChange={handleInputChange}
                      className="hidden"
                    />
                    <Building2 className="w-4 h-4 text-[#1458F7]" />
                    <span className="text-xs">Clinic Visit</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Reason for Visit / Symptoms</label>
                <textarea
                  name="reason"
                  rows={2}
                  value={formData.reason}
                  onChange={handleInputChange}
                  placeholder="e.g. Follow-up for fever, blood pressure check, skin allergy..."
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1458F7]"
                ></textarea>
              </div>
            </div>

            {/* Pinned Bottom Footer for Step 2 */}
            <div className="flex-shrink-0 bg-slate-50 border-t border-gray-100 p-4 sm:px-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-100 flex items-center gap-1.5 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>

              <button
                type="submit"
                disabled={bookingLoading}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#1458F7] to-[#0a3ecb] text-white text-sm font-bold hover:from-[#0d47d9] hover:to-[#0834aa] shadow-md shadow-[#1458F7]/25 flex items-center gap-2 disabled:opacity-50 transition-all hover:scale-[1.02] active:scale-95"
              >
                {bookingLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Booking Slot...</span>
                  </>
                ) : (
                  <>
                    <CalendarCheck className="w-4 h-4" />
                    <span>Confirm & Book</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Booking Success Screen */}
        {step === 3 && bookedAppointment && (
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-16 h-16 bg-blue-100 text-[#1458F7] rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <h3 className="text-2xl font-bold text-gray-900">Appointment Confirmed!</h3>
              <p className="text-sm text-gray-600 mt-1">
                Your appointment ID is{" "}
                <span className="font-mono font-bold text-[#1458F7] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {bookedAppointment.id}
                </span>
              </p>
            </div>

            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 text-left text-xs space-y-2.5 w-full max-w-md mx-auto">
              <div className="flex justify-between pb-2 border-b border-gray-200 font-bold text-gray-800">
                <span>Doctor:</span>
                <span>{bookedAppointment.doctorName} ({bookedAppointment.doctorSpecialty})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Date & Time:</span>
                <span className="font-bold text-gray-900">{bookedAppointment.date} at {bookedAppointment.timeSlot}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Patient:</span>
                <span className="font-bold text-gray-900">{bookedAppointment.patientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Consultation Mode:</span>
                <span className="font-bold text-gray-900">{bookedAppointment.consultationType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Status:</span>
                <span className="font-bold text-[#1458F7] bg-blue-100/70 px-2 py-0.5 rounded-full">
                  {bookedAppointment.status}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-8 py-2.5 rounded-xl bg-[#1458F7] text-white text-sm font-bold hover:bg-[#0d47d9] shadow-md shadow-[#1458F7]/25 transition-all hover:scale-105"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
