import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../../supabaseClient";
import LanguageSwitcher from "../../LanguageSwitcher";
import HeroBreadcrumbs from "../../components/HeroBreadcrumbs";
import { LogOut, ChevronRight, ArrowRight } from "lucide-react";
import { UserRound } from "@animate-ui/icons-user-round";
import { LogIn } from "@animate-ui/icons-log-in";

const Header = ({ user }) => {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const loginPage = () => {
    navigate("/login");
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Logout notice:", e);
    }
    localStorage.removeItem("currentUser");
    window.dispatchEvent(new Event("userAuthChange"));
    setIsMobileMenuOpen(false);
    navigate("/");
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const isActive = (path) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  const navLinks = [
    { to: "/", label: t("header.navigation.home") },
    { to: "/type-input", label: t("header.navigation.symptoms") },
    { to: "/find-doctor", label: t("header.navigation.findDoctor") },
    { to: "/WellnessJourneyPage", label: t("header.navigation.fitness") },
    { to: "/disease-risk", label: t("header.navigation.diseaseRisk") },
    { to: "/skin-screening", label: t("header.navigation.skinScreening") },
  ];

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-white/80 border-b border-slate-100 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Left Section: Brand Logo (matching Indresh.dev typography) */}
        <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
          <img
            src="/images/finalLogo.jpg"
            alt="Logo"
            className="h-9 w-auto object-contain rounded-xl shadow-xs group-hover:scale-105 transition-transform"
          />
          <span className="text-2xl font-black text-indigo-600 tracking-tight flex items-center gap-1.5">
            <span>Gramin</span>
            <span className="text-[#00A63E]">Care</span>
          </span>
        </Link>

        {/* Center Section: Navigation Links with clean active line indicator */}
        <nav className="hidden md:flex items-center space-x-8 text-[15px] font-medium text-slate-600">
          {navLinks.map((link) => {
            const active = isActive(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`relative py-1 transition-colors duration-200 ${
                  active
                    ? "text-indigo-600 font-semibold"
                    : "text-slate-600 hover:text-indigo-600"
                }`}
              >
                <span>{link.label}</span>
                {active && (
                  <motion.div
                    layoutId="indresh-active-line"
                    className="absolute -bottom-1 left-0 right-0 h-0.5 bg-indigo-600 rounded-full"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Section: Circular Action Icons (matching Indresh.dev theme button style) */}
        <div className="flex items-center space-x-2 flex-shrink-0">
          {/* Language Switcher */}
          <div className="hidden md:flex items-center">
            <LanguageSwitcher iconOnly={true} />
          </div>

          {/* Desktop User Section */}
          {user ? (
            <div className="hidden md:flex items-center space-x-2">
              {/* Profile Icon Button */}
              <Link
                to="/profile"
                title={user?.name ? `${user.name} - Profile` : "My Profile"}
                aria-label="My Profile"
                className="relative group flex items-center justify-center w-9 h-9 rounded-full text-slate-600 hover:text-indigo-600 hover:bg-slate-100 transition-all duration-200"
              >
                <UserRound size={19} animateOnHover={true} />
              </Link>

              {/* Logout Icon Button */}
              <button
                onClick={handleLogout}
                title={t("header.actions.logout") || "Logout"}
                aria-label="Logout"
                className="group relative flex items-center justify-center w-9 h-9 rounded-full text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-all duration-200"
              >
                <LogOut className="w-4 h-4 group-hover:rotate-12 transition-transform duration-200" />
              </button>
            </div>
          ) : (
            /* Login Icon Button */
            <button
              onClick={loginPage}
              title={t("header.actions.login") || "Login / Sign In"}
              aria-label="Login"
              className="hidden md:flex group relative items-center justify-center w-9 h-9 rounded-full text-slate-600 hover:text-indigo-600 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 shadow-2xs transition-all duration-200"
            >
              <LogIn size={18} animateOnHover={true} />
            </button>
          )}

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={toggleMobileMenu}
              aria-label="Toggle Navigation Menu"
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {isMobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16m-7 6h7"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-white/95 backdrop-blur-xl border-t border-slate-100 shadow-lg px-4 py-4 overflow-hidden"
          >
            <nav className="flex flex-col space-y-1">
              {navLinks.map((link) => {
                const active = isActive(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`py-2 px-3 rounded-xl text-[15px] font-medium transition-colors ${
                      active
                        ? "text-indigo-600 font-semibold bg-indigo-50/70"
                        : "text-slate-700 hover:text-indigo-600 hover:bg-slate-50"
                    }`}
                    onClick={closeMobileMenu}
                  >
                    {link.label}
                  </Link>
                );
              })}

              {user && (
                <Link
                  to="/profile"
                  className="flex items-center gap-3 p-3 bg-indigo-50/60 rounded-xl mt-2 border border-indigo-100"
                  onClick={closeMobileMenu}
                >
                  <div className="w-9 h-9 rounded-full flex items-center justify-center bg-white text-indigo-600 shadow-xs border border-indigo-100">
                    <UserRound size={18} animateOnHover={true} />
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-sm font-semibold text-slate-900">
                      My Profile
                    </span>
                    <span className="text-xs text-indigo-600">
                      {user?.name || user?.email || "View health dashboard"}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-indigo-500 ml-auto" />
                </Link>
              )}

              <div className="pt-3 mt-1 border-t border-slate-100">
                <LanguageSwitcher isMobile={true} />
              </div>

              <div className="pt-2">
                {user ? (
                  <button
                    onClick={handleLogout}
                    className="flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 rounded-xl w-full font-medium text-sm transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t("header.actions.logout")}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      loginPage();
                      closeMobileMenu();
                    }}
                    className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl w-full font-medium text-sm transition-colors"
                  >
                    <LogIn size={17} animateOnHover={true} className="text-white" />
                    <span>{t("header.actions.getStarted")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HeroUI Dynamic Breadcrumbs */}
      <HeroBreadcrumbs />
    </header>
  );
};

export default Header;
