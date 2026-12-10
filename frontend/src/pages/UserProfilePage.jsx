// src/pages/UserProfilePage.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer";
import {
  User,
  Mail,
  Phone,
  Calendar,
  MapPin,
  ShieldCheck,
  Edit2,
  CalendarCheck,
  CheckCircle,
  Clock,
  XCircle,
  FileText,
  Download,
  Eye,
  Activity,
  Bell,
  Lock,
  LogOut,
  Camera,
  ChevronRight,
  Droplet,
  X,
  Video,
  ArrowUpRight,
  Check,
  AlertTriangle
} from "lucide-react";
import { userService } from "../services/userService";
import { reportService } from "../services/reportService";
import { supabase } from "../supabaseClient";

export default function UserProfilePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [appointmentStats, setAppointmentStats] = useState({ total: 0, upcoming: 0, completed: 0, cancelled: 0, recentList: [] });
  const [reports, setReports] = useState([]);
  const [activities, setActivities] = useState([]);

  // Active section tab ('overview' | 'reports' | 'activity' | 'settings')
  const [activeTab, setActiveTab] = useState(initialTab);

  // Edit Profile Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(null);

  // View Report Modal
  const [viewingReport, setViewingReport] = useState(null);

  // Security / Password Reset
  const [resetFeedback, setResetFeedback] = useState(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Fetch patient profile and records
  const loadUserData = async () => {
    setLoading(true);
    try {
      const userProfile = await userService.getProfile();
      setProfile(userProfile);
      setEditFormData(userProfile || {});

      if (userProfile) {
        const stats = await userService.getAppointmentStats(userProfile.id);
        setAppointmentStats(stats);

        const repList = await reportService.getUserReports(userProfile.id);
        setReports(repList);

        const actList = await userService.getRecentActivities(userProfile.id);
        setActivities(actList);
      }
    } catch (err) {
      console.error("Profile load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUserData();

    const handleProfileUpdate = () => loadUserData();
    window.addEventListener("userProfileUpdated", handleProfileUpdate);
    window.addEventListener("appointmentUpdated", handleProfileUpdate);
    window.addEventListener("medicalReportsUpdated", handleProfileUpdate);

    return () => {
      window.removeEventListener("userProfileUpdated", handleProfileUpdate);
      window.removeEventListener("appointmentUpdated", handleProfileUpdate);
      window.removeEventListener("medicalReportsUpdated", handleProfileUpdate);
    };
  }, []);

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setSaveFeedback(null);

    const res = await userService.updateProfile({
      name: editFormData.name,
      phone: editFormData.phone,
      age: editFormData.age,
      gender: editFormData.gender,
      bloodGroup: editFormData.bloodGroup,
      location: editFormData.location,
      emergencyContact: editFormData.emergencyContact,
      avatar: editFormData.avatar
    });

    setSaveLoading(false);
    if (res.success) {
      setProfile(res.profile);
      setIsEditModalOpen(false);
      setSaveFeedback({ type: "success", text: "Profile details updated successfully." });
      setTimeout(() => setSaveFeedback(null), 3000);
    } else {
      setSaveFeedback({ type: "error", text: res.error || "Unable to save changes." });
    }
  };

  const handleToggleNotification = async (key) => {
    if (!profile) return;
    const currentPrefs = profile.notificationPreferences || {};
    const updatedPrefs = { ...currentPrefs, [key]: !currentPrefs[key] };

    await userService.updateProfile({ notificationPreferences: updatedPrefs });
    setProfile((prev) => ({ ...prev, notificationPreferences: updatedPrefs }));
  };

  const handlePasswordReset = async () => {
    if (!profile?.email) return;
    setResetLoading(true);
    const res = await userService.requestPasswordReset(profile.email);
    setResetLoading(false);
    setResetFeedback(res.message || res.error);
    setTimeout(() => setResetFeedback(null), 4000);
  };

  const handleConfirmLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {}
    localStorage.removeItem("currentUser");
    window.dispatchEvent(new Event("userAuthChange"));
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-2 text-slate-500">
          <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-800 rounded-full animate-spin"></div>
          <span className="text-xs font-medium">Loading profile...</span>
        </div>
      </div>
    );
  }

  const upcomingAppointments = appointmentStats.recentList?.filter(
    (a) => a.status === "Confirmed" || a.status === "Pending"
  ) || [];
  const nextAppointment = upcomingAppointments[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] font-sans text-slate-900">
      <Header user={profile} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        
        {saveFeedback && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{saveFeedback.text}</span>
            </div>
            <button onClick={() => setSaveFeedback(null)} className="text-emerald-600 font-bold">×</button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: User Summary & Identity (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Identity Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-4">
                  <img
                    src={profile?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200"}
                    alt={profile?.name}
                    className="w-24 h-24 rounded-full object-cover border-2 border-slate-100 shadow-sm"
                  />
                  <button
                    onClick={() => setIsEditModalOpen(true)}
                    className="absolute bottom-0 right-0 p-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-full shadow transition-colors"
                    title="Edit profile photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h1 className="text-xl font-bold text-slate-900 tracking-tight">{profile?.name}</h1>
                <p className="text-xs text-slate-500 mt-0.5">{profile?.email}</p>

                <div className="mt-3 inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 border border-emerald-200/60 text-emerald-700 rounded-full text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified Patient</span>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100 space-y-3 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Phone</span>
                  <span className="font-medium text-slate-800">{profile?.phone}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Age / Gender</span>
                  <span className="font-medium text-slate-800">{profile?.age} yrs • {profile?.gender}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Blood Group</span>
                  <span className="font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">{profile?.bloodGroup || "O+"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Location</span>
                  <span className="font-medium text-slate-800 truncate max-w-[170px]">{profile?.location}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Emergency</span>
                  <span className="font-medium text-slate-800">{profile?.emergencyContact}</span>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 flex gap-2">
                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="flex-1 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>

                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="p-2.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-xl transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Links Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Health Shortcuts
              </span>

              <Link
                to="/find-doctor"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-xs font-medium text-slate-700"
              >
                <span>Find & Book Doctors</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </Link>

              <Link
                to="/chat"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-xs font-medium text-slate-700"
              >
                <span>Doctor Chat Room</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </Link>

              <Link
                to="/WellnessJourneyPage"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-xs font-medium text-slate-700"
              >
                <span>Fitness & Mental Health</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </Link>

              <Link
                to="/disease-risk"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-xs font-medium text-slate-700"
              >
                <span>AI Disease Risk Analysis</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </Link>
            </div>
          </div>

          {/* RIGHT COLUMN: Dashboard & Controls (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Segmented Tab Controls */}
            <div className="bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-sm flex gap-1">
              {[
                { id: "overview", label: "Dashboard Overview" },
                { id: "reports", label: `Medical Records (${reports.length})` },
                { id: "activity", label: "Health Activity" },
                { id: "settings", label: "Account Settings" }
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                
                {/* 4 Clean Stats Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  
                  {/* Total Bookings */}
                  <div
                    onClick={() => navigate("/book-appointment")}
                    className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:border-slate-300 transition-all cursor-pointer group"
                  >
                    <span className="text-[11px] font-medium text-slate-400 block">Total Visits</span>
                    <span className="text-2xl font-bold text-slate-900 mt-1 block">{appointmentStats.total}</span>
                    <span className="text-[10px] text-slate-500 mt-1 block">All bookings</span>
                  </div>

                  {/* Upcoming / Confirmed */}
                  <div
                    onClick={() => navigate("/book-appointment")}
                    className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:border-emerald-300 transition-all cursor-pointer group"
                  >
                    <span className="text-[11px] font-medium text-slate-400 block">Upcoming</span>
                    <span className="text-2xl font-bold text-emerald-600 mt-1 block">{appointmentStats.upcoming}</span>
                    <span className="text-[10px] text-emerald-600 font-medium mt-1 block">Scheduled slots</span>
                  </div>

                  {/* Completed */}
                  <div
                    onClick={() => navigate("/book-appointment")}
                    className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:border-blue-300 transition-all cursor-pointer group"
                  >
                    <span className="text-[11px] font-medium text-slate-400 block">Completed</span>
                    <span className="text-2xl font-bold text-blue-600 mt-1 block">{appointmentStats.completed}</span>
                    <span className="text-[10px] text-blue-600 font-medium mt-1 block">Past consultations</span>
                  </div>

                  {/* Cancelled */}
                  <div
                    onClick={() => navigate("/book-appointment")}
                    className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:border-rose-300 transition-all cursor-pointer group"
                  >
                    <span className="text-[11px] font-medium text-slate-400 block">Cancelled</span>
                    <span className="text-2xl font-bold text-rose-500 mt-1 block">{appointmentStats.cancelled}</span>
                    <span className="text-[10px] text-rose-500 font-medium mt-1 block">Closed slots</span>
                  </div>
                </div>

                {/* Next Upcoming Appointment Highlight */}
                {nextAppointment ? (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                        Next Upcoming Consultation
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">{nextAppointment.id}</span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{nextAppointment.doctorName}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{nextAppointment.doctorSpecialty} • Fee: ₹{nextAppointment.doctorFee || 800}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-slate-700">
                          <span className="flex items-center gap-1 font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">
                            <Calendar className="w-3.5 h-3.5" />
                            {nextAppointment.date} at {nextAppointment.timeSlot}
                          </span>
                          <span>{nextAppointment.consultationType}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end pt-2 sm:pt-0">
                        {nextAppointment.consultationType === "Video Consultation" ? (
                          <button
                            onClick={() => navigate(`/video-call/${nextAppointment.id}`)}
                            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Join Video Call</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => navigate(`/chat/${nextAppointment.doctorId}`)}
                            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors"
                          >
                            Message Doctor
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-6 text-center shadow-sm">
                    <CalendarCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <h3 className="text-sm font-bold text-slate-800">No Upcoming Appointments</h3>
                    <p className="text-xs text-slate-400 mt-0.5 max-w-sm mx-auto">
                      Schedule a consultation with a specialist anytime online or for a clinic visit.
                    </p>
                    <Link
                      to="/find-doctor"
                      className="inline-block mt-3 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors"
                    >
                      Book a Specialist
                    </Link>
                  </div>
                )}

                {/* Medical Records Summary */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Medical Reports & Records</h3>
                    <button
                      onClick={() => setActiveTab("reports")}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      View All ({reports.length})
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {reports.slice(0, 3).map((rep) => (
                      <div key={rep.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-800 truncate">{rep.title}</h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">{rep.doctorName} • {rep.date}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            onClick={() => setViewingReport(rep)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium"
                          >
                            View
                          </button>
                          <button
                            onClick={() => reportService.downloadReport(rep, profile?.name)}
                            className="p-1.5 text-slate-500 hover:text-slate-900"
                            title="Download PDF"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Activity List */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Recent Health Activity</h3>
                  <div className="space-y-2.5 text-xs">
                    {activities.slice(0, 4).map((act) => (
                      <div key={act.id} className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-slate-50">
                        <div>
                          <span className="font-semibold text-slate-800 block">{act.title}</span>
                          <span className="text-[11px] text-slate-500 block mt-0.5">{act.description}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap">
                          {new Date(act.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MEDICAL REPORTS */}
            {activeTab === "reports" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Medical Reports & Prescriptions</h2>
                    <p className="text-xs text-slate-500">Your clinical summaries, lab reports, and triage records.</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {reports.map((report) => (
                    <div
                      key={report.id}
                      className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                            {report.type}
                          </span>
                          <span className="text-[11px] text-slate-400">{report.date}</span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-900">{report.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Provider: <strong>{report.doctorName}</strong> ({report.specialty || "General"})</p>

                        {report.diagnosis && (
                          <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2 rounded-lg">
                            <strong className="text-slate-800">Diagnosis:</strong> {report.diagnosis}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto justify-end pt-2 sm:pt-0">
                        <button
                          onClick={() => setViewingReport(report)}
                          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Summary</span>
                        </button>

                        <button
                          onClick={() => reportService.downloadReport(report, profile?.name)}
                          className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download PDF</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: ACTIVITY */}
            {activeTab === "activity" && (
              <div className="space-y-4">
                <h2 className="text-base font-bold text-slate-900">Activity Log</h2>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm divide-y divide-slate-100">
                  {activities.map((act) => (
                    <div key={act.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{act.title}</span>
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            {act.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{act.description}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">
                        {new Date(act.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: SETTINGS */}
            {activeTab === "settings" && (
              <div className="space-y-6">
                <h2 className="text-base font-bold text-slate-900">Account Preferences & Security</h2>

                {/* Notifications */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Bell className="w-4 h-4 text-slate-600" />
                    Notification Alerts
                  </h3>

                  <div className="divide-y divide-slate-100 text-xs text-slate-700">
                    {[
                      { key: "appointmentReminders", title: "Appointment Reminders", desc: "SMS and email alerts 1 hour before booked consultation." },
                      { key: "emailAlerts", title: "Clinical Reports via Email", desc: "Receive automated PDF report copies after doctor visits." },
                      { key: "smsAlerts", title: "SMS Status Updates", desc: "Instant SMS alerts for booking confirmations and schedule changes." }
                    ].map((item) => {
                      const isChecked = profile?.notificationPreferences?.[item.key] ?? true;
                      return (
                        <div key={item.key} className="py-3 flex items-center justify-between gap-4">
                          <div>
                            <span className="font-semibold text-slate-800 block">{item.title}</span>
                            <span className="text-slate-400 text-[11px] block mt-0.5">{item.desc}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleNotification(item.key)}
                            className={`w-10 h-5.5 rounded-full transition-colors relative flex items-center p-0.5 ${
                              isChecked ? "bg-slate-900" : "bg-slate-200"
                            }`}
                          >
                            <span
                              className={`w-4.5 h-4.5 rounded-full bg-white shadow-sm transform transition-transform ${
                                isChecked ? "translate-x-4.5" : "translate-x-0"
                              }`}
                            ></span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Password & Security */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-slate-600" />
                    Password & Access
                  </h3>

                  <p className="text-xs text-slate-500">
                    To change your password, an encrypted reset link will be sent to <strong>{profile?.email}</strong>.
                  </p>

                  {resetFeedback && (
                    <div className="p-3 bg-blue-50 text-blue-800 rounded-xl text-xs font-medium">
                      {resetFeedback}
                    </div>
                  )}

                  <button
                    onClick={handlePasswordReset}
                    disabled={resetLoading}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {resetLoading ? "Sending Link..." : "Send Password Reset Link"}
                  </button>
                </div>

                {/* Danger Zone */}
                <div className="bg-white rounded-2xl border border-rose-200 p-5 shadow-sm flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-rose-900">Sign Out</h3>
                    <p className="text-xs text-rose-500 mt-0.5">End your current patient session securely.</p>
                  </div>

                  <button
                    onClick={() => setShowLogoutConfirm(true)}
                    className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* EDIT PROFILE MODAL */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 duration-150 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Profile Information</h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={editFormData.name || ""}
                  onChange={handleEditChange}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={editFormData.phone || ""}
                    onChange={handleEditChange}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blood Group</label>
                  <select
                    name="bloodGroup"
                    value={editFormData.bloodGroup || "O+"}
                    onChange={handleEditChange}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Age</label>
                  <input
                    type="number"
                    name="age"
                    min="1"
                    max="120"
                    value={editFormData.age || ""}
                    onChange={handleEditChange}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    name="gender"
                    value={editFormData.gender || "Female"}
                    onChange={handleEditChange}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Location / Address</label>
                <input
                  type="text"
                  name="location"
                  value={editFormData.location || ""}
                  onChange={handleEditChange}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Emergency Contact</label>
                <input
                  type="tel"
                  name="emergencyContact"
                  value={editFormData.emergencyContact || ""}
                  onChange={handleEditChange}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm disabled:opacity-50"
                >
                  {saveLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW REPORT MODAL */}
      {viewingReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 space-y-4 animate-in zoom-in-95 duration-150 border border-slate-200 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider">{viewingReport.type}</span>
                <h3 className="text-base font-bold text-slate-900">{viewingReport.title}</h3>
              </div>
              <button
                onClick={() => setViewingReport(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl grid grid-cols-2 gap-2 text-slate-700">
                <div><strong>Provider:</strong> {viewingReport.doctorName}</div>
                <div><strong>Date:</strong> {viewingReport.date}</div>
                <div><strong>Specialty:</strong> {viewingReport.specialty || "General"}</div>
                <div><strong>Facility:</strong> {viewingReport.facility || "Gramin Care"}</div>
              </div>

              {viewingReport.vitals && (
                <div className="bg-slate-50 p-3 rounded-xl">
                  <span className="font-bold text-slate-800 block mb-1">Clinical Vitals & Measurements:</span>
                  <div className="grid grid-cols-2 gap-2 text-slate-700">
                    {Object.entries(viewingReport.vitals).map(([k, v]) => (
                      <div key={k}><strong className="capitalize">{k}:</strong> {v}</div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="font-bold text-slate-800 block mb-1">Clinical Findings & Diagnosis:</span>
                <p className="text-slate-600 bg-slate-50 p-3 rounded-xl leading-relaxed">{viewingReport.diagnosis}</p>
              </div>

              {viewingReport.prescriptions && viewingReport.prescriptions.length > 0 && (
                <div>
                  <span className="font-bold text-slate-800 block mb-1">Prescriptions:</span>
                  <div className="space-y-1.5">
                    {viewingReport.prescriptions.map((p, i) => (
                      <div key={i} className="p-2.5 bg-slate-50 rounded-xl flex items-center justify-between">
                        <div>
                          <strong className="text-slate-900">{p.medicine}</strong>
                          <span className="text-slate-500 block text-[11px]">{p.dosage}</span>
                        </div>
                        <span className="text-slate-500">{p.duration}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="font-bold text-slate-800 block mb-1">Recommendations:</span>
                <p className="text-slate-600 bg-slate-50 p-3 rounded-xl leading-relaxed">{viewingReport.recommendations}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => reportService.downloadReport(viewingReport, profile?.name)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Print / Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOGOUT CONFIRMATION MODAL */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-xs w-full text-center space-y-4 shadow-xl border border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">Sign out of your account?</h3>
            <p className="text-xs text-slate-500">You will need to sign in again to access your health dashboard.</p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmLogout}
                className="py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
