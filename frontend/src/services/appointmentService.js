// src/services/appointmentService.js
import { supabase } from '../supabaseClient';
import { doctorService } from './doctorService';

const APPOINTMENTS_STORAGE_KEY = 'dr_assistant_appointments_v2';

// Helper to convert HH:mm string to minutes from midnight
const timeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

// Helper to convert minutes from midnight to HH:mm (24h) and 12h format
const minutesToTimeFormats = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const h24 = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const formatted12 = `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  
  return { h24, formatted12 };
};

export const appointmentService = {
  // Generate real available time slots for a doctor on a specific date
  getDoctorAvailability: async (doctorId, dateStr) => {
    try {
      const doctor = await doctorService.getDoctorById(doctorId);
      if (!doctor) throw new Error('Doctor not found');

      const selectedDate = new Date(dateStr);
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayOfWeek = dayNames[selectedDate.getDay()];

      // Check if doctor works on this day
      const isWorkingDay = doctor.workingDays.includes(dayOfWeek);
      if (!isWorkingDay) {
        return {
          isAvailable: false,
          reason: `${doctor.name} is not available on ${dayOfWeek}s. Working days: ${doctor.workingDays.join(', ')}`,
          slots: []
        };
      }

      // Check past dates
      const today = new Date();
      const todayDateStr = today.toISOString().split('T')[0];
      const isToday = dateStr === todayDateStr;
      const isPast = dateStr < todayDateStr;

      if (isPast) {
        return {
          isAvailable: false,
          reason: 'Cannot select past dates for appointments.',
          slots: []
        };
      }

      // Fetch already booked appointments for this doctor on this date
      const allAppointments = await appointmentService.getAppointments();
      const bookedSlots = allAppointments
        .filter(app => 
          String(app.doctorId) === String(doctorId) &&
          app.date === dateStr &&
          app.status !== 'Cancelled' &&
          app.status !== 'Rejected'
        )
        .map(app => app.timeSlot);

      // Generate slots
      const workingHours = doctor.workingHours || { start: "09:00", end: "17:00", slotDuration: 30 };
      const breakHours = doctor.breakHours || { start: "13:00", end: "14:00" };
      const slotDuration = workingHours.slotDuration || 30;

      const startMin = timeToMinutes(workingHours.start);
      const endMin = timeToMinutes(workingHours.end);
      const breakStartMin = timeToMinutes(breakHours.start);
      const breakEndMin = timeToMinutes(breakHours.end);

      const currentMinutesToday = isToday ? (today.getHours() * 60 + today.getMinutes() + 15) : 0; // 15 mins buffer

      const slots = [];
      for (let m = startMin; m + slotDuration <= endMin; m += slotDuration) {
        const { h24, formatted12 } = minutesToTimeFormats(m);
        const isDuringBreak = m >= breakStartMin && m < breakEndMin;
        const isPastTime = isToday && m <= currentMinutesToday;
        const isBooked = bookedSlots.includes(formatted12) || bookedSlots.includes(h24);

        let status = 'available';
        let disabledReason = '';

        if (isBooked) {
          status = 'booked';
          disabledReason = 'Already booked by another patient';
        } else if (isDuringBreak) {
          status = 'break';
          disabledReason = 'Doctor break time';
        } else if (isPastTime) {
          status = 'past';
          disabledReason = 'Time has passed for today';
        }

        // Determine period bucket (Morning, Afternoon, Evening)
        let periodCategory = 'Morning';
        if (m >= 720 && m < 960) periodCategory = 'Afternoon';
        else if (m >= 960) periodCategory = 'Evening';

        slots.push({
          time: formatted12,
          raw24: h24,
          status, // 'available' | 'booked' | 'break' | 'past'
          disabledReason,
          isSelectable: status === 'available',
          periodCategory
        });
      }

      return {
        isAvailable: true,
        doctor,
        date: dateStr,
        slots,
        totalSlots: slots.length,
        availableSlotsCount: slots.filter(s => s.status === 'available').length
      };
    } catch (err) {
      console.error('Error computing availability:', err);
      return { isAvailable: false, reason: err.message, slots: [] };
    }
  },

  // Get list of appointments with optional filter
  getAppointments: async (filter = {}) => {
    try {
      let appointments = [];
      const stored = localStorage.getItem(APPOINTMENTS_STORAGE_KEY);
      if (stored) {
        try {
          appointments = JSON.parse(stored);
        } catch (e) {
          appointments = [];
        }
      }

      // Sync with Supabase if online/configured
      try {
        let query = supabase.from('appointments').select('*');
        if (filter.patientId) query = query.eq('patientId', filter.patientId);
        if (filter.doctorId) query = query.eq('doctorId', filter.doctorId);
        const { data, error } = await query;
        if (!error && data && data.length > 0) {
          // Merge Supabase with local
          const merged = [...appointments];
          data.forEach(item => {
            const index = merged.findIndex(m => m.id === item.id);
            if (index >= 0) merged[index] = item;
            else merged.push(item);
          });
          appointments = merged;
          localStorage.setItem(APPOINTMENTS_STORAGE_KEY, JSON.stringify(appointments));
        }
      } catch (e) {
        // Fallback to local storage
      }

      // Filter local
      let result = [...appointments];
      if (filter.patientId) {
        result = result.filter(a => String(a.patientId) === String(filter.patientId));
      }
      if (filter.doctorId) {
        result = result.filter(a => String(a.doctorId) === String(filter.doctorId));
      }
      if (filter.status) {
        result = result.filter(a => a.status === filter.status);
      }

      // Sort by date and time descending (latest first)
      result.sort((a, b) => new Date(`${b.date} ${b.timeSlot || '00:00'}`) - new Date(`${a.date} ${a.timeSlot || '00:00'}`));

      return result;
    } catch (err) {
      console.error('Failed to get appointments:', err);
      return [];
    }
  },

  // Book a new appointment with double booking guard
  bookAppointment: async (bookingData) => {
    try {
      const {
        doctorId,
        doctorName,
        doctorSpecialty,
        doctorImage,
        doctorFee,
        date,
        timeSlot,
        patientId,
        patientName,
        patientEmail,
        patientPhone,
        patientAge,
        patientGender,
        consultationType = "Video Consultation",
        reason = "",
        notes = ""
      } = bookingData;

      if (!doctorId || !date || !timeSlot || !patientName) {
        return { success: false, error: 'Please provide all required booking details.' };
      }

      // Concurrency check: Re-verify if slot is still available
      const availability = await appointmentService.getDoctorAvailability(doctorId, date);
      const slotObj = availability.slots.find(s => s.time === timeSlot || s.raw24 === timeSlot);

      if (!slotObj || slotObj.status !== 'available') {
        return {
          success: false,
          error: `Selected slot (${timeSlot}) is no longer available. Please select another slot.`
        };
      }

      const appointmentId = `APT-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;

      const newAppointment = {
        id: appointmentId,
        doctorId,
        doctorName: doctorName || "Doctor",
        doctorSpecialty: doctorSpecialty || "General Medicine",
        doctorImage: doctorImage || "/images/D1.png",
        doctorFee: doctorFee || 800,
        date,
        timeSlot,
        patientId: patientId || `guest_${Date.now()}`,
        patientName,
        patientEmail: patientEmail || "",
        patientPhone: patientPhone || "",
        patientAge: patientAge || "",
        patientGender: patientGender || "",
        consultationType,
        reason,
        notes,
        status: 'Confirmed', // Confirmed immediately upon booking
        paymentStatus: 'Paid',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Save to local storage
      const existing = await appointmentService.getAppointments();
      const updatedList = [newAppointment, ...existing];
      localStorage.setItem(APPOINTMENTS_STORAGE_KEY, JSON.stringify(updatedList));

      // Attempt Supabase insert
      try {
        await supabase.from('appointments').insert([newAppointment]);
      } catch (err) {
        console.warn('Supabase sync notice on booking:', err.message);
      }

      // Dispatch global event for instant reactivity
      window.dispatchEvent(new CustomEvent('appointmentUpdated', { detail: newAppointment }));

      return {
        success: true,
        appointment: newAppointment,
        message: 'Appointment booked successfully!'
      };
    } catch (err) {
      console.error('Booking failed:', err);
      return { success: false, error: err.message || 'Booking failed. Please try again.' };
    }
  },

  // Cancel an appointment
  cancelAppointment: async (appointmentId, cancellationReason = '') => {
    try {
      const appointments = await appointmentService.getAppointments();
      const index = appointments.findIndex(a => a.id === appointmentId);
      if (index === -1) {
        return { success: false, error: 'Appointment not found' };
      }

      appointments[index].status = 'Cancelled';
      appointments[index].cancellationReason = cancellationReason;
      appointments[index].updatedAt = new Date().toISOString();

      localStorage.setItem(APPOINTMENTS_STORAGE_KEY, JSON.stringify(appointments));

      try {
        await supabase.from('appointments').update({
          status: 'Cancelled',
          cancellationReason,
          updatedAt: new Date().toISOString()
        }).eq('id', appointmentId);
      } catch (err) {
        console.warn('Supabase update notice:', err);
      }

      window.dispatchEvent(new CustomEvent('appointmentUpdated', { detail: appointments[index] }));
      return { success: true, appointment: appointments[index] };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  // Update appointment status (for Doctor/Clinic Dashboard)
  updateStatus: async (appointmentId, status) => {
    try {
      const appointments = await appointmentService.getAppointments();
      const index = appointments.findIndex(a => a.id === appointmentId);
      if (index === -1) return { success: false, error: 'Appointment not found' };

      appointments[index].status = status;
      appointments[index].updatedAt = new Date().toISOString();
      localStorage.setItem(APPOINTMENTS_STORAGE_KEY, JSON.stringify(appointments));

      try {
        await supabase.from('appointments').update({
          status,
          updatedAt: new Date().toISOString()
        }).eq('id', appointmentId);
      } catch (e) {
        console.warn('Supabase status notice:', e);
      }

      window.dispatchEvent(new CustomEvent('appointmentUpdated', { detail: appointments[index] }));
      return { success: true, appointment: appointments[index] };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }
};
