import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Header from "../assets/component/Header";
import Footer from "../assets/component/Footer";
import FitnessDoctorSuggestion from "../components/FitnessDoctorSuggestion";

const Fitness = ({ user }) => {
  const { t } = useTranslation("common");
  const userName =
    user?.user_metadata?.full_name || user?.email?.split("@")[0];

  return (
    <>
      <Header user={user} />
      <div className="min-h-screen relative bg-white py-20 px-6 overflow-hidden">
        {/* Subtle Background Blobs for Depth */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-gray-200 rounded-full blur-3xl opacity-40"></div>
        <div className="absolute top-40 -right-40 w-96 h-96 bg-gray-300 rounded-full blur-3xl opacity-30"></div>

        <div className="relative max-w-7xl mx-auto text-center mb-16">
          {user ? (
            <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 tracking-tight">
              {t("fitness.welcomeUser", { name: userName, defaultValue: `Welcome, ${userName}! 👋` })}
            </h1>
          ) : (
            <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 tracking-tight">
              {t("fitness.title", { defaultValue: "Start Your Fitness Journey 🚀" })}
            </h1>
          )}
          <p className="mt-4 text-xl text-gray-600 max-w-2xl mx-auto">
            {t("fitness.subtitle", { defaultValue: "Choose a path that inspires you and begin your transformation today." })}
          </p>
          <div className="mt-6 h-1 w-24 bg-gray-300 rounded-full mx-auto"></div>
        </div>

        {/* Cards Section */}
        <div className="relative max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {/* Yoga */}
          <Link
            to="/Yoga"
            className="group block transform transition duration-300 hover:-translate-y-2"
          >
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg p-8 h-full flex flex-col items-center text-center hover:shadow-2xl transition-shadow">
              <div className="w-20 h-20 flex items-center justify-center rounded-full bg-purple-100 mb-6">
                <span className="text-5xl">🧘‍♀️</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">{t("fitness.yoga.title", "Yoga")}</h2>
              <ul className="text-gray-600 leading-relaxed space-y-1">
                <li>✔ {t("fitness.yoga.b1", "Improve flexibility")}</li>
                <li>✔ {t("fitness.yoga.b2", "Boost mindfulness")}</li>
                <li>✔ {t("fitness.yoga.b3", "Stress reduction")}</li>
              </ul>
            </div>
          </Link>

          {/* Gym */}
          <Link
            to="/Gym"
            className="group block transform transition duration-300 hover:-translate-y-2"
          >
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg p-8 h-full flex flex-col items-center text-center hover:shadow-2xl transition-shadow">
              <div className="w-20 h-20 flex items-center justify-center rounded-full bg-red-100 mb-6">
                <span className="text-5xl">💪</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">{t("fitness.gym.title", "Gym")}</h2>
              <ul className="text-gray-600 leading-relaxed space-y-1">
                <li>✔ {t("fitness.gym.b1", "Strength training")}</li>
                <li>✔ {t("fitness.gym.b2", "Cardio endurance")}</li>
                <li>✔ {t("fitness.gym.b3", "Muscle building")}</li>
              </ul>
            </div>
          </Link>

          {/* Zumba */}
          <Link
            to="/Jumba"
            className="group block transform transition duration-300 hover:-translate-y-2"
          >
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg p-8 h-full flex flex-col items-center text-center hover:shadow-2xl transition-shadow">
              <div className="w-20 h-20 flex items-center justify-center rounded-full bg-pink-100 mb-6">
                <span className="text-5xl">💃</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">{t("fitness.zumba.title", "Zumba")}</h2>
              <ul className="text-gray-600 leading-relaxed space-y-1">
                <li>✔ {t("fitness.zumba.b1", "Fun dance workouts")}</li>
                <li>✔ {t("fitness.zumba.b2", "High energy cardio")}</li>
                <li>✔ {t("fitness.zumba.b3", "Burn calories fast")}</li>
              </ul>
            </div>
          </Link>

          {/* Meditation */}
          <Link
            to="/Meditation"
            className="group block transform transition duration-300 hover:-translate-y-2"
          >
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg p-8 h-full flex flex-col items-center text-center hover:shadow-2xl transition-shadow">
              <div className="w-20 h-20 flex items-center justify-center rounded-full bg-blue-100 mb-6">
                <span className="text-5xl">🧘‍♂️</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                {t("fitness.meditation.title", "Meditation")}
              </h2>
              <ul className="text-gray-600 leading-relaxed space-y-1">
                <li>✔ {t("fitness.meditation.b1", "Reduce anxiety")}</li>
                <li>✔ {t("fitness.meditation.b2", "Increase focus")}</li>
                <li>✔ {t("fitness.meditation.b3", "Emotional balance")}</li>
              </ul>
            </div>
          </Link>

          {/* Mental Health */}
          <Link
            to="/MentalHealth"
            className="group block transform transition duration-300 hover:-translate-y-2"
          >
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg p-8 h-full flex flex-col items-center text-center hover:shadow-2xl transition-shadow">
              <div className="w-20 h-20 flex items-center justify-center rounded-full bg-green-100 mb-6">
                <span className="text-5xl">🧠</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                {t("fitness.mentalHealth.title", "Mental Health")}
              </h2>
              <ul className="text-gray-600 leading-relaxed space-y-1">
                <li>✔ {t("fitness.mentalHealth.b1", "Stress management")}</li>
                <li>✔ {t("fitness.mentalHealth.b2", "Better sleep")}</li>
                <li>✔ {t("fitness.mentalHealth.b3", "Emotional wellness")}</li>
              </ul>
            </div>
          </Link>

          {/* Diet Plan */}
          <Link
            to="/DietGeneration"
            className="group block transform transition duration-300 hover:-translate-y-2"
          >
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg p-8 h-full flex flex-col items-center text-center hover:shadow-2xl transition-shadow">
              <div className="w-20 h-20 flex items-center justify-center rounded-full bg-emerald-100 mb-6">
                <span className="text-5xl">🥗</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                {t("fitness.dietPlan.title", "Diet Plan")}
              </h2>
              <ul className="text-gray-600 leading-relaxed space-y-1">
                <li>✔ {t("fitness.dietPlan.b1", "Personalized nutrition")}</li>
                <li>✔ {t("fitness.dietPlan.b2", "Calorie & macros plan")}</li>
                <li>✔ {t("fitness.dietPlan.b3", "Healthy lifestyle goals")}</li>
              </ul>
            </div>
          </Link>
        </div>

        {/* Fitness & Wellness Doctor Suggestion */}
        <div className="relative max-w-7xl mx-auto mt-14">
          <FitnessDoctorSuggestion subtitle="Want a professional consultation to design your customized training, nutrition, or wellness routine? Connect with Dr. Marcus Rodrigues." />
        </div>
      </div>
      <Footer />
    </>
  );
};

export default Fitness;
