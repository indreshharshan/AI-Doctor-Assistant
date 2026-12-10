// src/LanguageSwitcher.jsx
import React, { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, ChevronDown, Check } from "lucide-react";

const LANGUAGES = [
  { code: "en", label: "English", native: "English", flag: "🇬🇧" },
  { code: "hi", label: "Hindi", native: "हिंदी", flag: "🇮🇳" },
  { code: "ta", label: "Tamil", native: "தமிழ்", flag: "🇮🇳" },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ", flag: "🇮🇳" }
];

const LanguageSwitcher = ({ isMobile = false, iconOnly = false }) => {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentLang = LANGUAGES.find((l) => l.code === (i18n.language || "en")) || LANGUAGES[0];

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  if (isMobile) {
    return (
      <div className="w-full">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 px-1">
          Select Language
        </p>
        <div className="grid grid-cols-2 gap-2">
          {LANGUAGES.map((lang) => {
            const isSelected = lang.code === currentLang.code;
            return (
              <button
                key={lang.code}
                onClick={() => changeLanguage(lang.code)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 border ${
                  isSelected
                    ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/25"
                    : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{lang.flag}</span>
                  <span>{lang.native}</span>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        title={`Change Language (${currentLang.native})`}
        aria-label="Change Language"
        className={
          iconOnly
            ? "group relative flex items-center justify-center w-9 h-9 rounded-full text-slate-600 hover:text-indigo-600 hover:bg-slate-100 transition-all duration-200 focus:outline-none"
            : "group relative flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all duration-200 text-slate-700 hover:text-slate-900 focus:outline-none"
        }
      >
        {iconOnly ? (
          <>
            <Globe className="w-4 h-4 text-slate-600 group-hover:text-indigo-600 group-hover:rotate-45 transition-transform duration-500" />
            <span className="absolute -top-1 -right-1 text-[8.5px] font-bold uppercase px-1 py-0.2 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100 leading-tight">
              {currentLang.code}
            </span>
          </>
        ) : (
          <>
            <div className="w-6 h-6 rounded-full bg-indigo-50 group-hover:bg-indigo-100 flex items-center justify-center transition-colors">
              <Globe className="w-3.5 h-3.5 text-indigo-600 group-hover:rotate-45 transition-transform duration-500" />
            </div>

            <span className="text-xs font-semibold tracking-wide text-slate-700">
              {currentLang.native}
            </span>

            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
              {currentLang.code}
            </span>

            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform duration-300 ${
                isOpen ? "rotate-180 text-indigo-600" : ""
              }`}
            />
          </>
        )}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute right-0 mt-2 w-48 origin-top-right rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-100 shadow-xl ring-1 ring-slate-900/5 p-1.5 z-50 overflow-hidden"
          >
            <div className="px-2.5 py-1.5 border-b border-slate-100 mb-1 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Choose Language
              </span>
              <span className="text-[10px] text-indigo-600 font-semibold bg-indigo-50 px-1.5 py-0.5 rounded-md">
                4 available
              </span>
            </div>

            <div className="space-y-0.5">
              {LANGUAGES.map((lang) => {
                const isSelected = lang.code === currentLang.code;
                return (
                  <motion.button
                    key={lang.code}
                    whileHover={{ x: 2 }}
                    onClick={() => changeLanguage(lang.code)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
                      isSelected
                        ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/25"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm">{lang.flag}</span>
                      <div className="flex flex-col items-start leading-tight">
                        <span className="font-bold">{lang.native}</span>
                        <span
                          className={`text-[10px] ${
                            isSelected ? "text-indigo-100" : "text-slate-400"
                          }`}
                        >
                          {lang.label}
                        </span>
                      </div>
                    </div>

                    {isSelected ? (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center"
                      >
                        <Check className="w-3 h-3 text-white stroke-[2.5]" />
                      </motion.div>
                    ) : (
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        {lang.code}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LanguageSwitcher;
