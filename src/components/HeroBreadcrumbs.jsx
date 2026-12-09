// src/components/HeroBreadcrumbs.jsx
import React, { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumbs, RouterProvider } from '@heroui/react';
import { Home } from 'lucide-react';

/**
 * Route dictionary mapping known paths and prefixes to hierarchical breadcrumb structures.
 */
const ROUTE_CONFIG = [
  // Authentication & root exclusions handled explicitly
  { path: '/choicePage', items: [{ label: 'Consultation Mode' }] },
  { path: '/type-input', items: [{ label: 'Symptom Checker' }] },
  { path: '/vocal-input', items: [{ label: 'Voice Symptom Analysis' }] },
  { path: '/chatbot', items: [{ label: 'AI Health Assistant' }] },

  // Doctors & Consultations
  { path: '/find-doctor', items: [{ label: 'Doctors', href: '/find-doctor' }, { label: 'Find Doctor' }] },
  { path: '/specialised-doctor', items: [{ label: 'Doctors', href: '/find-doctor' }, { label: 'Specialist Directory' }] },
  {
    prefix: '/doctor/',
    getItems: (pathname) => {
      const id = pathname.replace('/doctor/', '');
      return [
        { label: 'Doctors', href: '/find-doctor' },
        { label: id ? `Doctor Profile (${decodeURIComponent(id)})` : 'Doctor Profile' }
      ];
    }
  },
  { path: '/book-appointment', items: [{ label: 'Appointments', href: '/book-appointment' }, { label: 'Book Appointment' }] },
  { path: '/appointments', items: [{ label: 'Appointments' }] },

  // Profile
  { path: '/profile', items: [{ label: 'Patient Profile' }] },
  { path: '/user-dashboard', items: [{ label: 'Patient Profile' }] },

  // Telemedicine & Video
  { path: '/telemedicine', items: [{ label: 'Telemedicine' }] },
  {
    prefix: '/telemedicine-setup',
    getItems: (pathname) => {
      return [
        { label: 'Telemedicine', href: '/telemedicine' },
        { label: 'Consultation Setup' }
      ];
    }
  },
  {
    prefix: '/video-call-setup',
    getItems: () => [
      { label: 'Telemedicine', href: '/telemedicine' },
      { label: 'Video Call Setup' }
    ]
  },
  {
    prefix: '/video-setup',
    getItems: () => [
      { label: 'Telemedicine', href: '/telemedicine' },
      { label: 'Video Setup' }
    ]
  },
  {
    prefix: '/video-call',
    getItems: (pathname) => {
      const roomId = pathname.replace(/^\/video-call\/?/, '');
      return [
        { label: 'Telemedicine', href: '/telemedicine' },
        { label: roomId ? `Video Consultation (${roomId})` : 'Video Consultation' }
      ];
    }
  },
  {
    prefix: '/chat',
    getItems: (pathname) => {
      const roomId = pathname.replace(/^\/chat\/?/, '');
      return [
        { label: 'Telemedicine', href: '/telemedicine' },
        { label: roomId ? `Chat Consultation (${roomId})` : 'Doctor Chat' }
      ];
    }
  },

  // AI Health Screening & Diagnostics
  { path: '/disease-risk', items: [{ label: 'AI Diagnostics', href: '/disease-risk' }, { label: 'Disease Risk Assessment' }] },
  { path: '/risk-prediction', items: [{ label: 'AI Diagnostics', href: '/disease-risk' }, { label: 'Disease Risk Assessment' }] },
  { path: '/ai-disease-risk', items: [{ label: 'AI Diagnostics', href: '/disease-risk' }, { label: 'Disease Risk Assessment' }] },
  { path: '/skin-screening', items: [{ label: 'AI Diagnostics', href: '/skin-screening' }, { label: 'Skin Disease Screening' }] },
  { path: '/skin-disease-screening', items: [{ label: 'AI Diagnostics', href: '/skin-screening' }, { label: 'Skin Disease Screening' }] },

  // Fitness & Wellness
  { path: '/fitness', items: [{ label: 'Wellness', href: '/WellnessJourneyPage' }, { label: 'Fitness Dashboard' }] },
  { path: '/WellnessJourneyPage', items: [{ label: 'Wellness', href: '/WellnessJourneyPage' }, { label: 'Wellness Journey' }] },
  { path: '/Yoga', items: [{ label: 'Wellness', href: '/WellnessJourneyPage' }, { label: 'Yoga Guide' }] },
  { path: '/YogaPractice', items: [{ label: 'Wellness', href: '/WellnessJourneyPage' }, { label: 'Yoga Guide', href: '/Yoga' }, { label: 'Yoga Practice' }] },
  { path: '/Gym', items: [{ label: 'Wellness', href: '/WellnessJourneyPage' }, { label: 'Gym Workouts' }] },
  { path: '/MentalHealth', items: [{ label: 'Wellness', href: '/WellnessJourneyPage' }, { label: 'Mental Health' }] },
  { path: '/Zumba', items: [{ label: 'Wellness', href: '/WellnessJourneyPage' }, { label: 'Zumba Fitness' }] },
  { path: '/Meditation', items: [{ label: 'Wellness', href: '/WellnessJourneyPage' }, { label: 'Meditation' }] },
  { path: '/DietGeneration', items: [{ label: 'Nutrition', href: '/DietGeneration' }, { label: 'Diet Generator' }] },
  { path: '/dietDisplay', items: [{ label: 'Nutrition', href: '/DietGeneration' }, { label: 'Diet Plan' }] },

  // Women's Health & Medical Info
  { path: '/cycle-tracker', items: [{ label: "Women's Health", href: '/cycle-tracker' }, { label: 'Cycle Tracker' }] },
  { path: '/common-illnesses', items: [{ label: 'Health Library', href: '/common-illnesses' }, { label: 'Common Illnesses' }] },

  // Clinics & Medicines
  { path: '/clinics', items: [{ label: 'Clinics & Hospitals' }] },
  { path: '/find-medicine', items: [{ label: 'Pharmacy & Medicines' }] },
  { path: '/urgent-care', items: [{ label: 'Pharmacy & Medicines', href: '/find-medicine' }, { label: 'Urgent Care' }] },
  { path: '/test', items: [{ label: 'Diagnostics Test' }] },

  // Rural Health Center Clinic Portal
  { path: '/clinic', items: [{ label: 'Rural Clinic Portal' }] },
  { path: '/clinic/dashboard', items: [{ label: 'Clinic Portal', href: '/clinic' }, { label: 'Dashboard' }] },
  { path: '/clinic/registration', items: [{ label: 'Clinic Portal', href: '/clinic' }, { label: 'Patient Registration' }] },
  { path: '/clinic/queue', items: [{ label: 'Clinic Portal', href: '/clinic' }, { label: 'Patient Queue' }] },
  { path: '/clinic/efficiency', items: [{ label: 'Clinic Portal', href: '/clinic' }, { label: 'Efficiency Analytics' }] },
  {
    prefix: '/clinic/symptom-tracker',
    getItems: (pathname) => {
      const patientId = pathname.replace(/^\/clinic\/symptom-tracker\/?/, '');
      return [
        { label: 'Clinic Portal', href: '/clinic' },
        { label: 'Patient Queue', href: '/clinic/queue' },
        { label: patientId ? `Symptom Tracker (Patient #${patientId})` : 'Symptom Tracker' }
      ];
    }
  },
  { path: '/clinic/ai-reports', items: [{ label: 'Clinic Portal', href: '/clinic' }, { label: 'AI Diagnostic Reports' }] },
  { path: '/clinic/training', items: [{ label: 'Clinic Portal', href: '/clinic' }, { label: 'Worker Training' }] },
  {
    prefix: '/clinic/video-call',
    getItems: () => [
      { label: 'Clinic Portal', href: '/clinic' },
      { label: 'Assisted Video Call' }
    ]
  }
];

/**
 * Format arbitrary path slug into human-readable text
 */
function formatSlug(slug) {
  if (!slug) return '';
  return slug
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Fallback dynamic breadcrumb generator for nested/unknown routes.
 */
function generateDynamicItems(pathname) {
  const segments = pathname.split('/').filter(Boolean);
  const items = [];
  let cumulativePath = '';

  segments.forEach((segment, idx) => {
    cumulativePath += `/${segment}`;
    const isLast = idx === segments.length - 1;
    // Check if segment looks like an ID / UUID / token
    const isId = /^[0-9]+$/.test(segment) || /^[0-9a-fA-F-]{8,}$/.test(segment);
    const label = isId ? `Details #${segment.substring(0, 8)}` : formatSlug(segment);

    items.push({
      label,
      href: isLast ? undefined : cumulativePath
    });
  });

  return items;
}

/**
 * HeroBreadcrumbs Component
 * Renders HeroUI React Breadcrumbs with React Router client-side navigation.
 *
 * @param {Array} customItems - Optional explicit breadcrumb items array
 * @param {string} customTitle - Optional override for the final active breadcrumb title
 * @param {string} className - Optional container styling
 * @param {boolean} isDark - Dark theme styling mode
 * @param {boolean} hideContainer - If true, renders raw Breadcrumbs without outer wrapper
 */
export default function HeroBreadcrumbs({
  customItems,
  customTitle,
  className = '',
  isDark = false,
  hideContainer = false
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;

  // 1. Exclude root page '/' and authentication routes '/login', '/signup'
  if (pathname === '/' || pathname.startsWith('/login') || pathname.startsWith('/signup')) {
    return null;
  }

  // 2. Generate breadcrumb trail
  const breadcrumbItems = useMemo(() => {
    if (customItems && customItems.length > 0) {
      return [{ label: 'Home', href: '/', icon: true }, ...customItems];
    }

    // Match exact path
    const exactMatch = ROUTE_CONFIG.find((rc) => rc.path && rc.path === pathname);
    let matchedTrail = null;

    if (exactMatch) {
      matchedTrail = exactMatch.items;
    } else {
      // Match prefix
      const prefixMatch = ROUTE_CONFIG.find((rc) => rc.prefix && pathname.startsWith(rc.prefix));
      if (prefixMatch) {
        matchedTrail = prefixMatch.getItems(pathname);
      }
    }

    if (!matchedTrail) {
      matchedTrail = generateDynamicItems(pathname);
    }

    // Replace the final breadcrumb title if customTitle is provided
    const finalItems = matchedTrail.map((item, idx) => {
      if (idx === matchedTrail.length - 1 && customTitle) {
        return { ...item, label: customTitle };
      }
      return item;
    });

    return [{ label: 'Home', href: '/', icon: true }, ...finalItems];
  }, [pathname, customItems, customTitle]);

  // If there's only 'Home', do not display redundant breadcrumb
  if (breadcrumbItems.length <= 1) {
    return null;
  }

  const handleNavigate = (to) => {
    if (to) {
      navigate(to);
    }
  };

  const breadcrumbsContent = (
    <RouterProvider navigate={navigate}>
      <Breadcrumbs
        aria-label="Breadcrumb navigation"
        className={`breadcrumbs ${isDark ? 'is-dark' : ''}`}
      >
        {breadcrumbItems.map((item, index) => {
          const isLast = index === breadcrumbItems.length - 1;
          const key = item.href ? `${item.href}-${index}` : `crumb-${index}`;

          return (
            <Breadcrumbs.Item
              key={key}
              href={isLast ? undefined : item.href}
              onPress={isLast ? undefined : () => handleNavigate(item.href)}
              onClick={
                isLast
                  ? undefined
                  : (e) => {
                      e.preventDefault();
                      handleNavigate(item.href);
                    }
              }
              className="text-xs sm:text-sm"
            >
              {item.icon && (
                <Home className="w-3.5 h-3.5 inline-block mr-1 text-slate-400 group-hover:text-blue-600 transition-colors" />
              )}
              <span>{item.label}</span>
            </Breadcrumbs.Item>
          );
        })}
      </Breadcrumbs>
    </RouterProvider>
  );

  if (hideContainer) {
    return breadcrumbsContent;
  }

  return (
    <div
      className={`w-full transition-colors ${
        isDark
          ? 'bg-gray-900/80 border-b border-gray-800'
          : 'bg-slate-50/70 border-t border-b border-slate-100 backdrop-blur-sm'
      } ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
        {breadcrumbsContent}
      </div>
    </div>
  );
}
