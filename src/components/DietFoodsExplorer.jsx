import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Scale,
  Heart,
  Dumbbell,
  Zap,
  Shield,
  X,
  Flame,
  Clock,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { DIET_FOODS } from '../data/dietFoodsData';

// Category Definitions with visual styles
const CATEGORIES = [
  { id: 'all', label: 'All', icon: Sparkles, color: 'emerald' },
  { id: 'weight-loss', label: 'Weight Loss', icon: Scale, color: 'rose' },
  { id: 'weight-gain', label: 'Weight Gain', icon: TrendingUp, color: 'amber' },
  { id: 'maintenance', label: 'Weight Maintenance', icon: Heart, color: 'blue' },
  { id: 'muscle-gain', label: 'Muscle Gain', icon: Dumbbell, color: 'indigo' },
  { id: 'energy-boost', label: 'Energy Boost', icon: Zap, color: 'orange' },
  { id: 'immunity', label: 'Boost Immunity', icon: Shield, color: 'teal' },
];

const CATEGORY_STYLES = {
  emerald: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    activePill: 'bg-emerald-600 text-white shadow-sm',
    headerBg: 'bg-emerald-100 text-emerald-700'
  },
  rose: {
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    activePill: 'bg-rose-600 text-white shadow-sm',
    headerBg: 'bg-rose-100 text-rose-700'
  },
  amber: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    activePill: 'bg-amber-600 text-white shadow-sm',
    headerBg: 'bg-amber-100 text-amber-700'
  },
  blue: {
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
    activePill: 'bg-blue-600 text-white shadow-sm',
    headerBg: 'bg-blue-100 text-blue-700'
  },
  indigo: {
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    activePill: 'bg-indigo-600 text-white shadow-sm',
    headerBg: 'bg-indigo-100 text-indigo-700'
  },
  orange: {
    badge: 'bg-orange-50 text-orange-800 border-orange-200',
    activePill: 'bg-orange-600 text-white shadow-sm',
    headerBg: 'bg-orange-100 text-orange-700'
  },
  teal: {
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
    activePill: 'bg-teal-600 text-white shadow-sm',
    headerBg: 'bg-teal-100 text-teal-700'
  }
};

const DietFoodsExplorer = () => {
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedFood, setSelectedFood] = useState(null);

  // Group foods by category
  const categoriesToDisplay = useMemo(() => {
    const list = CATEGORIES.filter((c) => c.id !== 'all');
    if (activeCategory === 'all') {
      return list.map((cat) => ({
        ...cat,
        foods: DIET_FOODS.filter((f) => f.category === cat.id)
      }));
    }
    return list
      .filter((cat) => cat.id === activeCategory)
      .map((cat) => ({
        ...cat,
        foods: DIET_FOODS.filter((f) => f.category === cat.id)
      }));
  }, [activeCategory]);

  return (
    <div className="space-y-8">
      {/* Super Clean, Minimal Category Filter Strip (No heavy text) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none flex-wrap">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          const style = CATEGORY_STYLES[cat.color] || CATEGORY_STYLES.emerald;

          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                isActive
                  ? style.activePill
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-xs'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Categorized Food Grids */}
      <div className="space-y-10">
        {categoriesToDisplay.map((cat) => {
          const Icon = cat.icon;
          const style = CATEGORY_STYLES[cat.color] || CATEGORY_STYLES.emerald;

          return (
            <div key={cat.id} className="space-y-4">
              {/* Category Section Header */}
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-xl ${style.headerBg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                    {cat.label}
                  </h2>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${style.badge}`}>
                    {cat.foods.length} Foods
                  </span>
                </div>
              </div>

              {/* Food Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {cat.foods.map((food) => (
                  <div
                    key={food.id}
                    onClick={() => setSelectedFood(food)}
                    className="group rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer hover:-translate-y-1"
                  >
                    {/* Food Image */}
                    <div className="relative aspect-4/3 w-full overflow-hidden bg-slate-100">
                      <img
                        src={food.image}
                        alt={food.name}
                        loading="lazy"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=600&q=80';
                        }}
                        className="w-full h-full object-cover group-hover:scale-106 transition-transform duration-300 ease-out"
                      />
                      <div className="absolute top-2.5 right-2.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-black/65 text-white backdrop-blur-md">
                          <Flame className="w-3 h-3 text-amber-400 fill-amber-400" />
                          {food.calories} kcal
                        </span>
                      </div>
                    </div>

                    {/* Food Name & Quick Macros */}
                    <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm group-hover:text-emerald-700 transition-colors line-clamp-1">
                          {food.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 font-medium">
                          {food.serving}
                        </p>
                      </div>

                      {/* Mini Macro Badges */}
                      <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-1 text-center">
                        <div className="py-1 px-0.5 rounded-lg bg-emerald-50 text-emerald-800">
                          <span className="text-[9px] uppercase font-bold block text-emerald-600">Protein</span>
                          <span className="text-[11px] font-extrabold">{food.protein}g</span>
                        </div>
                        <div className="py-1 px-0.5 rounded-lg bg-sky-50 text-sky-800">
                          <span className="text-[9px] uppercase font-bold block text-sky-600">Carbs</span>
                          <span className="text-[11px] font-extrabold">{food.carbs}g</span>
                        </div>
                        <div className="py-1 px-0.5 rounded-lg bg-amber-50 text-amber-800">
                          <span className="text-[9px] uppercase font-bold block text-amber-600">Fat</span>
                          <span className="text-[11px] font-extrabold">{food.fat}g</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Clean Macro Breakdown Modal (On Click) */}
      {selectedFood && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSelectedFood(null)}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Image Header */}
            <div className="relative h-48 w-full overflow-hidden bg-slate-100">
              <img
                src={selectedFood.image}
                alt={selectedFood.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />

              {/* Close Button */}
              <button
                onClick={() => setSelectedFood(null)}
                className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/80 backdrop-blur-md transition-all cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Title & Serving */}
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-md mb-1">
                  {selectedFood.categoryLabel}
                </span>
                <h3 className="text-lg sm:text-xl font-extrabold leading-tight">
                  {selectedFood.name}
                </h3>
                <p className="text-xs text-white/80 font-medium mt-0.5">
                  Portion: {selectedFood.serving}
                </p>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-5 space-y-4">
              {/* Short Benefit */}
              {selectedFood.tag && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <p className="text-xs text-slate-700 font-medium">
                    <span className="font-bold text-slate-900">{selectedFood.tag}:</span>{' '}
                    {selectedFood.description}
                  </p>
                </div>
              )}

              {/* Macro Cards Grid */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                  <span className="text-[10px] font-bold text-amber-700 uppercase block">Calories</span>
                  <span className="text-base font-black text-slate-900">{selectedFood.calories}</span>
                  <span className="text-[9px] text-slate-500 block">kcal</span>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase block">Protein</span>
                  <span className="text-base font-black text-slate-900">{selectedFood.protein}g</span>
                  <span className="text-[9px] text-slate-500 block">amino</span>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200">
                  <span className="text-[10px] font-bold text-sky-700 uppercase block">Carbs</span>
                  <span className="text-base font-black text-slate-900">{selectedFood.carbs}g</span>
                  <span className="text-[9px] text-slate-500 block">fuel</span>
                </div>
                <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200">
                  <span className="text-[10px] font-bold text-purple-700 uppercase block">Fat</span>
                  <span className="text-base font-black text-slate-900">{selectedFood.fat}g</span>
                  <span className="text-[9px] text-slate-500 block">healthy</span>
                </div>
              </div>

              {/* Macro Distribution Bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                  <span>Macro Distribution</span>
                  <span>Fiber: {selectedFood.fiber || 0}g</span>
                </div>
                {(() => {
                  const total = (selectedFood.protein + selectedFood.carbs + selectedFood.fat) || 1;
                  const pPct = Math.round((selectedFood.protein / total) * 100);
                  const cPct = Math.round((selectedFood.carbs / total) * 100);
                  const fPct = 100 - pPct - cPct;
                  return (
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                      <div style={{ width: `${pPct}%` }} className="bg-emerald-500" />
                      <div style={{ width: `${cPct}%` }} className="bg-sky-500" />
                      <div style={{ width: `${fPct}%` }} className="bg-purple-500" />
                    </div>
                  );
                })()}
                <div className="flex items-center gap-3 text-[10px] text-slate-500 font-medium pt-0.5">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Protein</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-500" /> Carbs</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" /> Fat</span>
                </div>
              </div>

              {/* Timing */}
              {selectedFood.bestTime && (
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  <Clock className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <div className="text-xs">
                    <span className="font-bold text-slate-800">Best Time:</span>{' '}
                    <span className="text-slate-600">{selectedFood.bestTime}</span>
                  </div>
                </div>
              )}

              {/* Close Button */}
              <div className="pt-1 flex justify-end">
                <button
                  onClick={() => setSelectedFood(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DietFoodsExplorer;
