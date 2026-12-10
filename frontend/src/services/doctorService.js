// src/services/doctorService.js
import { supabase } from '../supabaseClient';

export const INITIAL_DOCTORS = [
  {
    id: "doc-1",
    name: "Dr. Michael Chen",
    specialization: "Cardiologist",
    experience: "15 years",
    rating: 4.9,
    reviewsCount: 142,
    price: 1200,
    image: "/images/D1.png",
    hospital: "City Heart Care Institute, Downtown",
    phone: "+91 98451 23456",
    email: "dr.chen@cityheartcare.org",
    timing: "09:00 AM - 05:00 PM",
    workingHours: { start: "09:00", end: "17:00", slotDuration: 30 },
    breakHours: { start: "13:00", end: "14:00" },
    workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    languages: ["English", "Hindi", "Mandarin"],
    about: "Senior Interventional Cardiologist specializing in preventive heart health, coronary angiograms, hypertension management, and lifestyle cardiovascular care.",
    specializations: [
      "Interventional Cardiology",
      "Hypertension Management",
      "Heart Rhythm Disorders",
      "Preventive Cardiology"
    ],
    verified: true,
    availableNow: true,
    videoConsultation: true,
    inPersonConsultation: true
  },
  {
    id: "doc-2",
    name: "Dr. Sarah Williams",
    specialization: "Neurologist",
    experience: "12 years",
    rating: 4.8,
    reviewsCount: 98,
    price: 1500,
    image: "/images/D2.png",
    hospital: "Apex Brain & Spine Hospital, Medical District",
    phone: "+91 98452 34567",
    email: "dr.sarah@apexbrain.org",
    timing: "10:00 AM - 06:00 PM",
    workingHours: { start: "10:00", end: "18:00", slotDuration: 30 },
    breakHours: { start: "13:30", end: "14:30" },
    workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    languages: ["English", "Hindi", "French"],
    about: "Expert in neuro-diagnostics, migraines, epilepsy management, stroke prevention, and peripheral nerve disorders.",
    specializations: [
      "Migraine & Headache Disorders",
      "Epilepsy Management",
      "Neuro-Rehabilitation",
      "Stroke Care"
    ],
    verified: true,
    availableNow: true,
    videoConsultation: true,
    inPersonConsultation: true
  },
  {
    id: "doc-3",
    name: "Dr. Rajesh Gupta",
    specialization: "Orthopedic",
    experience: "14 years",
    rating: 4.7,
    reviewsCount: 115,
    price: 1000,
    image: "/images/D3.png",
    hospital: "Joint Care & Ortho Trauma Center",
    phone: "+91 98453 45678",
    email: "dr.gupta@jointcare.org",
    timing: "09:30 AM - 05:30 PM",
    workingHours: { start: "09:30", end: "17:30", slotDuration: 30 },
    breakHours: { start: "13:00", end: "14:00" },
    workingDays: ["Mon", "Wed", "Thu", "Fri", "Sat"],
    languages: ["English", "Hindi", "Tamil"],
    about: "Specialist in joint preservation, sports injuries, arthroscopic surgeries, and arthritis treatment.",
    specializations: [
      "Joint Replacement",
      "Sports Injury Rehab",
      "Arthritis Management",
      "Spine Alignment"
    ],
    verified: true,
    availableNow: false,
    videoConsultation: true,
    inPersonConsultation: true
  },
  {
    id: "doc-4",
    name: "Dr. Neha Sharma",
    specialization: "Dermatologist",
    experience: "9 years",
    rating: 4.9,
    reviewsCount: 164,
    price: 800,
    image: "/images/D4.png",
    hospital: "Skin & Cosmetology Clinic, North Avenue",
    phone: "+91 98454 56789",
    email: "dr.neha@skinhealth.org",
    timing: "10:00 AM - 07:00 PM",
    workingHours: { start: "10:00", end: "19:00", slotDuration: 20 },
    breakHours: { start: "14:00", end: "15:00" },
    workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    languages: ["English", "Hindi", "Punjabi"],
    about: "Consultant Dermatologist and Trichologist focused on clinical dermatology, eczema, acne solutions, and skin allergies.",
    specializations: [
      "Clinical Dermatology",
      "Acne & Scar Therapy",
      "Skin Allergies & Eczema",
      "Hair Fall Treatment"
    ],
    verified: true,
    availableNow: true,
    videoConsultation: true,
    inPersonConsultation: true
  },
  {
    id: "doc-5",
    name: "Dr. Ananya Roy",
    specialization: "Pediatrician",
    experience: "11 years",
    rating: 4.9,
    reviewsCount: 180,
    price: 750,
    image: "/images/D5.png",
    hospital: "Little Stars Child Care & Neonatal Clinic",
    phone: "+91 98455 67890",
    email: "dr.ananya@littlestars.org",
    timing: "09:00 AM - 04:00 PM",
    workingHours: { start: "09:00", end: "16:00", slotDuration: 30 },
    breakHours: { start: "12:30", end: "13:30" },
    workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    languages: ["English", "Hindi", "Bengali"],
    about: "Passionate child health specialist with extensive experience in pediatric infectious diseases, growth development, and immunizations.",
    specializations: [
      "Child Nutrition & Growth",
      "Immunization & Vaccines",
      "Pediatric Allergies",
      "Newborn Care"
    ],
    verified: true,
    availableNow: true,
    videoConsultation: true,
    inPersonConsultation: true
  },
  {
    id: "doc-6",
    name: "Dr. Vikram Sethi",
    specialization: "General Physician",
    experience: "16 years",
    rating: 4.8,
    reviewsCount: 220,
    price: 600,
    image: "/images/D6.png",
    hospital: "Gramin Community Wellness Clinic",
    phone: "+91 98456 78901",
    email: "dr.vikram@gramincare.org",
    timing: "08:30 AM - 06:00 PM",
    workingHours: { start: "08:30", end: "18:00", slotDuration: 20 },
    breakHours: { start: "13:00", end: "14:00" },
    workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    languages: ["English", "Hindi", "Telugu"],
    about: "Family physician focusing on comprehensive primary health, fever management, diabetes & blood pressure maintenance, and tele-triage.",
    specializations: [
      "Primary Healthcare",
      "Chronic Disease Management",
      "Infectious Illnesses",
      "Preventive Health Checkups"
    ],
    verified: true,
    availableNow: true,
    videoConsultation: true,
    inPersonConsultation: true
  },
  {
    id: "doc-7",
    name: "Dr. Kavita Menon",
    specialization: "Psychiatrist",
    experience: "13 years",
    rating: 4.9,
    reviewsCount: 134,
    price: 1400,
    image: "/images/D7.jpg",
    hospital: "Mind & Harmony Wellness Center",
    phone: "+91 98457 89012",
    email: "dr.kavita@mindharmony.org",
    timing: "11:00 AM - 07:00 PM",
    workingHours: { start: "11:00", end: "19:00", slotDuration: 45 },
    breakHours: { start: "14:00", end: "15:00" },
    workingDays: ["Tue", "Wed", "Thu", "Fri", "Sat"],
    languages: ["English", "Hindi", "Malayalam"],
    about: "Compassionate mental health professional specializing in anxiety, clinical depression, workplace burnout, and stress therapy.",
    specializations: [
      "Anxiety & Depression",
      "Cognitive Behavioral Counseling",
      "Sleep Disorders",
      "Stress & Trauma Therapy"
    ],
    verified: true,
    availableNow: true,
    videoConsultation: true,
    inPersonConsultation: true
  },
  {
    id: "doc-8",
    name: "Dr. Sunita Deshmukh",
    specialization: "Gynecologist",
    experience: "17 years",
    rating: 4.9,
    reviewsCount: 195,
    price: 1100,
    image: "/images/D8.jpg",
    hospital: "Women's Health & Fertility Clinic",
    phone: "+91 98458 90123",
    email: "dr.sunita@womenshealth.org",
    timing: "09:00 AM - 05:00 PM",
    workingHours: { start: "09:00", end: "17:00", slotDuration: 30 },
    breakHours: { start: "13:00", end: "14:00" },
    workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    languages: ["English", "Hindi", "Marathi"],
    about: "Senior Obstetrics and Gynaecology consultant with deep expertise in menstrual disorders, PCOS management, prenatal care, and menopause health.",
    specializations: [
      "PCOS & Menstrual Health",
      "Prenatal & Maternal Care",
      "Hormonal Health",
      "Gynecological Surgery"
    ],
    verified: true,
    availableNow: true,
    videoConsultation: true,
    inPersonConsultation: true
  },
  {
    id: "doc-9",
    name: "Dr. Arvind Patel",
    specialization: "General Physician",
    experience: "18 years",
    rating: 4.9,
    reviewsCount: 210,
    price: 700,
    image: "/images/D9.jpg",
    hospital: "Metro Care Multispeciality Hospital",
    phone: "+91 98459 01234",
    email: "dr.arvind@metrocare.org",
    timing: "10:00 AM - 06:00 PM",
    workingHours: { start: "10:00", end: "18:00", slotDuration: 20 },
    breakHours: { start: "13:30", end: "14:30" },
    workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    languages: ["English", "Hindi", "Gujarati"],
    about: "Experienced Senior Physician specializing in family medicine, geriatric care, lifestyle disorders, and routine preventive health evaluations.",
    specializations: [
      "Internal Medicine",
      "Preventive Health",
      "Geriatric Wellness",
      "Lifestyle Disorder Management"
    ],
    verified: true,
    availableNow: true,
    videoConsultation: true,
    inPersonConsultation: true
  },
  {
    id: "doc-10",
    name: "Dr. Marcus Rodrigues",
    specialization: "Fitness Specialist",
    experience: "10 years",
    rating: 4.9,
    reviewsCount: 178,
    price: 900,
    image: "/images/D10.jpg",
    hospital: "ActiveLife Fitness & Sports Medicine Institute",
    phone: "+91 98450 12345",
    email: "dr.marcus@activelifesports.org",
    timing: "08:00 AM - 04:00 PM",
    workingHours: { start: "08:00", end: "16:00", slotDuration: 30 },
    breakHours: { start: "12:30", end: "13:30" },
    workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    languages: ["English", "Hindi", "Tamil"],
    about: "Sports Medicine & Clinical Fitness Specialist dedicated to athletic conditioning, personal workout plans, posture correction, weight management, and physical rehabilitation.",
    specializations: [
      "Clinical Fitness & Conditioning",
      "Sports Medicine & Rehab",
      "Weight Management",
      "Posture & Ergonomics",
      "Metabolic Health"
    ],
    verified: true,
    availableNow: true,
    videoConsultation: true,
    inPersonConsultation: true
  }
];

const DOCTORS_STORAGE_KEY = 'dr_assistant_doctors_v4';

const LOCAL_DOCTOR_IMAGES = {
  "doc-1": "/images/D1.png",
  "doc-2": "/images/D2.png",
  "doc-3": "/images/D3.png",
  "doc-4": "/images/D4.png",
  "doc-5": "/images/D5.png",
  "doc-6": "/images/D6.png",
  "doc-7": "/images/D7.jpg",
  "doc-8": "/images/D8.jpg",
  "doc-9": "/images/D9.jpg",
  "doc-10": "/images/D10.jpg",
};

export const doctorService = {
  getDoctors: async (specialty = null) => {
    try {
      const stored = localStorage.getItem(DOCTORS_STORAGE_KEY);
      let list = stored ? JSON.parse(stored) : INITIAL_DOCTORS;
      if (!stored) {
        localStorage.setItem(DOCTORS_STORAGE_KEY, JSON.stringify(INITIAL_DOCTORS));
      }

      // Try Supabase if available
      try {
        const { data, error } = await supabase.from('doctors').select('*');
        if (!error && data && data.length > 0) {
          list = data;
        }
      } catch (err) {
        // Fallback to list
      }

      // Guarantee doc-10 is present
      if (!list.some(d => d.id === 'doc-10')) {
        const doc10 = INITIAL_DOCTORS.find(d => d.id === 'doc-10');
        if (doc10) list.push(doc10);
      }

      // Guarantee all doctors use local D1-D10 images (no external links)
      list = list.map((doc, idx) => {
        const localImg =
          LOCAL_DOCTOR_IMAGES[doc.id] ||
          (idx < 6 ? `/images/D${idx + 1}.png` : `/images/D${idx + 1}.jpg`);
        return {
          ...doc,
          image: localImg,
        };
      });

      // Keep storage in sync with local images
      localStorage.setItem(DOCTORS_STORAGE_KEY, JSON.stringify(list));

      if (specialty && specialty !== "All") {
        const query = specialty.toLowerCase();
        return list.filter(d => 
          d.specialization.toLowerCase().includes(query) ||
          d.specializations?.some(s => s.toLowerCase().includes(query))
        );
      }
      return list;
    } catch (e) {
      return INITIAL_DOCTORS;
    }
  },

  getDoctorById: async (id) => {
    const doctors = await doctorService.getDoctors();
    return doctors.find(d => String(d.id) === String(id)) || doctors[0];
  },

  updateDoctorSchedule: async (doctorId, scheduleUpdates) => {
    try {
      const stored = localStorage.getItem(DOCTORS_STORAGE_KEY);
      let list = stored ? JSON.parse(stored) : INITIAL_DOCTORS;
      list = list.map(doc => {
        if (String(doc.id) === String(doctorId)) {
          return { ...doc, ...scheduleUpdates, updatedAt: new Date().toISOString() };
        }
        return doc;
      });
      localStorage.setItem(DOCTORS_STORAGE_KEY, JSON.stringify(list));
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }
};
