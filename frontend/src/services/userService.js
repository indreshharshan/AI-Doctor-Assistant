// src/services/userService.js
import { supabase } from '../supabaseClient';
import { appointmentService } from './appointmentService';
import { mentalHealthService } from './mentalHealthService';

const USER_STORAGE_KEY = 'currentUser';
const PROFILES_STORAGE_KEY = 'dr_assistant_user_profiles_v2';

export const userService = {
  // Get currently authenticated user profile
  getProfile: async () => {
    try {
      let localUser = null;
      try {
        const saved = localStorage.getItem(USER_STORAGE_KEY);
        if (saved) localUser = JSON.parse(saved);
      } catch (e) {}

      // Try Supabase auth session
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const meta = user.user_metadata || {};
          const profile = {
            id: user.id,
            email: user.email,
            name: meta.full_name || meta.name || localUser?.name || user.email.split('@')[0],
            phone: meta.phone || localUser?.phone || "+91 98765 43210",
            age: meta.age || localUser?.age || 28,
            gender: meta.gender || localUser?.gender || "Not specified",
            bloodGroup: meta.bloodGroup || localUser?.bloodGroup || "O+",
            location: meta.location || localUser?.location || "Bangalore, India",
            emergencyContact: meta.emergencyContact || localUser?.emergencyContact || "+91 98765 00000",
            avatar: meta.avatar || localUser?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
            createdAt: user.created_at || localUser?.createdAt || new Date().toISOString(),
            role: meta.role || localUser?.role || "patient",
            notificationPreferences: meta.notificationPreferences || localUser?.notificationPreferences || {
              emailAlerts: true,
              appointmentReminders: true,
              healthTips: false,
              smsAlerts: true
            }
          };
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
          return profile;
        }
      } catch (e) {
        // Fallback to local profile
      }

      if (localUser) {
        return {
          id: localUser.id || "user_default_101",
          email: localUser.email || "patient@gramincare.org",
          name: localUser.name || "Ananya Patel",
          phone: localUser.phone || "+91 98765 43210",
          age: localUser.age || 28,
          gender: localUser.gender || "Female",
          bloodGroup: localUser.bloodGroup || "O+",
          location: localUser.location || "Bangalore, India",
          emergencyContact: localUser.emergencyContact || "+91 98765 00000",
          avatar: localUser.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
          createdAt: localUser.createdAt || "2026-01-15T08:30:00.000Z",
          role: localUser.role || "patient",
          notificationPreferences: localUser.notificationPreferences || {
            emailAlerts: true,
            appointmentReminders: true,
            healthTips: false,
            smsAlerts: true
          }
        };
      }

      // Default profile if guest
      return {
        id: "guest_patient",
        email: "patient@gramincare.org",
        name: "Ananya Patel",
        phone: "+91 98765 43210",
        age: 28,
        gender: "Female",
        bloodGroup: "O+",
        location: "Bangalore, India",
        emergencyContact: "+91 98765 00000",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
        createdAt: "2026-01-15T08:30:00.000Z",
        role: "patient",
        notificationPreferences: {
          emailAlerts: true,
          appointmentReminders: true,
          healthTips: false,
          smsAlerts: true
        }
      };
    } catch (err) {
      console.error("Error fetching user profile:", err);
      return null;
    }
  },

  // Update profile information
  updateProfile: async (updates) => {
    try {
      const current = await userService.getProfile();
      const updated = {
        ...current,
        ...updates,
        updatedAt: new Date().toISOString()
      };

      // Save locally
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));

      // Attempt Supabase metadata update
      try {
        await supabase.auth.updateUser({
          data: {
            full_name: updated.name,
            phone: updated.phone,
            age: updated.age,
            gender: updated.gender,
            bloodGroup: updated.bloodGroup,
            location: updated.location,
            emergencyContact: updated.emergencyContact,
            avatar: updated.avatar,
            notificationPreferences: updated.notificationPreferences
          }
        });
      } catch (e) {
        console.warn("Supabase profile sync notice:", e);
      }

      window.dispatchEvent(new Event('userAuthChange'));
      window.dispatchEvent(new CustomEvent('userProfileUpdated', { detail: updated }));

      return { success: true, profile: updated };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  // Get user appointment statistics calculated from actual records
  getAppointmentStats: async (userId) => {
    try {
      const appointments = await appointmentService.getAppointments({ patientId: userId });
      const total = appointments.length;
      const upcoming = appointments.filter(a => a.status === 'Confirmed' || a.status === 'Pending').length;
      const completed = appointments.filter(a => a.status === 'Completed').length;
      const cancelled = appointments.filter(a => a.status === 'Cancelled' || a.status === 'Rejected').length;

      return {
        total,
        upcoming,
        completed,
        cancelled,
        recentList: appointments.slice(0, 5)
      };
    } catch (e) {
      return { total: 0, upcoming: 0, completed: 0, cancelled: 0, recentList: [] };
    }
  },

  // Aggregate user recent activities chronologically
  getRecentActivities: async (userId) => {
    try {
      const activities = [];

      // 1. Appointments
      const appointments = await appointmentService.getAppointments({ patientId: userId });
      appointments.slice(0, 4).forEach(appt => {
        activities.push({
          id: `act_appt_${appt.id}`,
          title: `Appointment with ${appt.doctorName}`,
          description: `${appt.consultationType} on ${appt.date} at ${appt.timeSlot}`,
          category: "Appointment",
          status: appt.status,
          timestamp: new Date(appt.createdAt || appt.date).getTime(),
          link: "/book-appointment?tab=my-appointments"
        });
      });

      // 2. Mood logs
      const moods = await mentalHealthService.getMoodLogs();
      moods.slice(0, 3).forEach(mood => {
        activities.push({
          id: `act_mood_${mood.id}`,
          title: `Logged Mood: ${mood.mood} ${mood.emoji}`,
          description: mood.note || `Logged mood with factors: ${mood.factors?.join(', ') || 'Normal'}`,
          category: "Mental Health",
          status: "Completed",
          timestamp: mood.timestamp,
          link: "/MentalHealth"
        });
      });

      // 3. Journal reflections
      const journals = await mentalHealthService.getJournalEntries();
      journals.slice(0, 2).forEach(j => {
        activities.push({
          id: `act_j_${j.id}`,
          title: `Journal: ${j.title}`,
          description: j.content.slice(0, 60) + "...",
          category: "Reflection",
          status: "Saved",
          timestamp: j.timestamp,
          link: "/MentalHealth"
        });
      });

      // Sort by timestamp descending
      activities.sort((a, b) => b.timestamp - a.timestamp);
      return activities.slice(0, 6);
    } catch (e) {
      return [];
    }
  },

  // Password reset via Supabase
  requestPasswordReset: async (email) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/login'
      });
      if (error) throw error;
      return { success: true, message: `Password reset instructions sent to ${email}` };
    } catch (e) {
      return { success: false, error: e.message || "Failed to send reset link." };
    }
  }
};
