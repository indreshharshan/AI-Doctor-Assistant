import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../assets/component/Header';
import Footer from '../assets/component/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../assets/component/card';
import { Badge } from '../assets/component/badge';
import { Button } from '../assets/component/button';
import { Label } from '../assets/component/lable';
import { Input } from '../assets/component/input';
import { 
  Activity, 
  ShieldAlert, 
  Heart, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  Info, 
  Clock, 
  User, 
  Sparkles, 
  Scale, 
  Apple, 
  Cigarette, 
  HelpCircle,
  FileText,
  ChevronRight,
  ArrowRight,
  Download,
  Share2,
  Calendar,
  Video,
  MapPin,
  ExternalLink,
  MessageSquare,
  Check,
  Stethoscope,
  Building2,
  Star,
  Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { analyzeDiseaseRisk, getPredictionHistory } from '../utils/mlDiseaseRiskService';
import { reportService } from '../services/reportService';
import { INITIAL_DOCTORS } from '../services/doctorService';
import AppointmentBookingModal from '../components/AppointmentBookingModal';

const AGE_CATEGORIES = [
  { value: 1, label: '18 - 24 years' },
  { value: 2, label: '25 - 29 years' },
  { value: 3, label: '30 - 34 years' },
  { value: 4, label: '35 - 39 years' },
  { value: 5, label: '40 - 44 years' },
  { value: 6, label: '45 - 49 years' },
  { value: 7, label: '50 - 54 years' },
  { value: 8, label: '55 - 59 years' },
  { value: 9, label: '60 - 64 years' },
  { value: 10, label: '65 - 69 years' },
  { value: 11, label: '70 - 74 years' },
  { value: 12, label: '75 - 79 years' },
  { value: 13, label: '80 years or older' },
];

const GEN_HEALTH_OPTIONS = [
  { value: 1, label: 'Excellent' },
  { value: 2, label: 'Very Good' },
  { value: 3, label: 'Good' },
  { value: 4, label: 'Fair' },
  { value: 5, label: 'Poor' },
];

const DiseaseRiskPrediction = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState(null);
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [savedToRecords, setSavedToRecords] = useState(false);

  // Form State corresponding to UCI CDC Dataset features
  const [formData, setFormData] = useState({
    patientName: '',
    Sex: 0, // 0: Female, 1: Male
    Age: 6, // 45-49 default
    heightCm: 170,
    weightKg: 72,
    BMI: 24.9,
    HighBP: 0,
    HighChol: 0,
    CholCheck: 1,
    Smoker: 0,
    Stroke: 0,
    HeartDiseaseorAttack: 0,
    PhysActivity: 1,
    Fruits: 1,
    Veggies: 1,
    HvyAlcoholConsump: 0,
    AnyHealthcare: 1,
    NoDocbcCost: 0,
    GenHlth: 2,
    MentHlth: 0,
    PhysHlth: 0,
    DiffWalk: 0,
    Education: 5,
    Income: 6
  });

  useEffect(() => {
    // Load logged in user info
    try {
      const userStr = localStorage.getItem('currentUser');
      if (userStr) {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
        if (user.name || user.email) {
          setFormData(prev => ({ ...prev, patientName: user.name || user.email.split('@')[0] }));
        }
      }
    } catch (e) {
      console.error(e);
    }
    loadHistory();
  }, []);

  const loadHistory = async () => {
    const userStr = localStorage.getItem('currentUser');
    const userId = userStr ? JSON.parse(userStr).id : 'guest_user';
    const records = await getPredictionHistory(userId);
    setHistory(records || []);
  };

  // Calculate BMI automatically when height or weight changes
  const handleHeightWeightChange = (height, weight) => {
    const hM = height / 100;
    if (hM > 0 && weight > 0) {
      const calculatedBmi = Number((weight / (hM * hM)).toFixed(1));
      setFormData(prev => ({
        ...prev,
        heightCm: height,
        weightKg: weight,
        BMI: calculatedBmi
      }));
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Smart matched doctors based on user's assessment risk factors
  const getMatchedDoctors = () => {
    const hasHeartOrStroke = formData.HeartDiseaseorAttack === 1 || formData.Stroke === 1 || formData.HighBP === 1;
    const hasStroke = formData.Stroke === 1;
    
    let matched = [];
    if (hasStroke) {
      const neuro = INITIAL_DOCTORS.find(d => d.specialization === 'Neurologist');
      if (neuro) matched.push(neuro);
    }
    if (hasHeartOrStroke) {
      const cardio = INITIAL_DOCTORS.find(d => d.specialization === 'Cardiologist');
      if (cardio && !matched.some(m => m.id === cardio.id)) matched.push(cardio);
    }
    const gp = INITIAL_DOCTORS.find(d => d.specialization === 'General Physician');
    if (gp && !matched.some(m => m.id === gp.id)) matched.push(gp);
    
    // Fallback if less than 2
    if (matched.length < 2) {
      const remaining = INITIAL_DOCTORS.filter(d => !matched.some(m => m.id === d.id));
      matched = [...matched, ...remaining.slice(0, 2 - matched.length)];
    }
    return matched.slice(0, 2);
  };

  const handleDownloadPDF = (customResult = null, customInputs = null, customName = null) => {
    const activeRes = customResult || result;
    const activeForm = customInputs || formData;
    const activeName = customName || formData.patientName || currentUser?.name || 'Patient';
    if (!activeRes) return;
    reportService.downloadDiseaseRiskPDF(activeRes, activeForm, activeName);
  };

  const handleShareWhatsApp = (customResult = null, customInputs = null, customName = null) => {
    const activeRes = customResult || result;
    const activeForm = customInputs || formData;
    const activeName = customName || formData.patientName || currentUser?.name || 'Patient';
    if (!activeRes) return;

    const riskScore = activeRes.risk_score_percentage || activeRes.riskScore || '0';
    const riskLevel = activeRes.risk_level || activeRes.riskLevel || 'ASSESSMENT';
    const bmiVal = activeForm.BMI || 'N/A';
    const bpStatus = activeForm.HighBP ? 'High BP' : 'Normal';
    const cholStatus = activeForm.HighChol ? 'High Cholesterol' : 'Normal';

    const factors = (activeRes.contributing_factors || activeRes.contributingFactors || [])
      .map(f => `• ${f.factor} (${f.impact} Impact)`)
      .slice(0, 3)
      .join('\n');

    const guidance = (activeRes.general_guidance || activeRes.generalGuidance || [])
      .slice(0, 2)
      .map(g => `• ${g}`)
      .join('\n');

    const message = `🏥 *AI-Doctor: Clinical Disease Risk Triage Summary*\n` +
      `👤 *Patient:* ${activeName}\n` +
      `📊 *Calculated Risk Score:* ${riskScore}% (${riskLevel} RISK)\n` +
      `⚖️ *Vitals:* BMI ${bmiVal} kg/m² | BP: ${bpStatus} | Chol: ${cholStatus}\n\n` +
      (factors ? `⚠️ *Key Risk Factors:*\n${factors}\n\n` : '') +
      (guidance ? `🩺 *Recommended Clinical Actions:*\n${guidance}\n\n` : '') +
      `🔗 *Generated via AI-Doctor Health Portal*`;

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleSaveToRecords = async () => {
    if (!result) return;
    const patient = formData.patientName || currentUser?.name || 'Patient';
    await reportService.saveReport({
      title: `CDC Disease Risk & Metabolic Assessment (${result.risk_level} RISK - ${result.risk_score_percentage}%)`,
      type: "Disease Risk Prediction",
      doctorName: "Gramin AI Risk Triage Engine",
      specialty: "Preventive Medicine / Cardiology",
      facility: "Gramin Care Health Diagnostics",
      vitals: {
        riskScore: `${result.risk_score_percentage}%`,
        riskTier: `${result.risk_level} RISK`,
        bmi: `${formData.BMI} kg/m²`,
        bloodPressure: formData.HighBP ? "Diagnosed Hypertension" : "Normal",
        cholesterol: formData.HighChol ? "Elevated" : "Normal",
        smoking: formData.Smoker ? "Smoker" : "Non-Smoker",
        physicalActivity: formData.PhysActivity ? "Active" : "Sedentary"
      },
      diagnosis: `Patient assessed with ${result.risk_level} risk tier (${result.risk_score_percentage}%) for Type-2 Diabetes & metabolic cardiometabolic complications based on CDC BRFSS epidemiological parameters.`,
      recommendations: result.general_guidance.join(" • ")
    });
    setSavedToRecords(true);
    setTimeout(() => setSavedToRecords(false), 3500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    const userId = currentUser?.id || 'guest_user';
    try {
      const prediction = await analyzeDiseaseRisk(formData, userId);
      setResult(prediction);

      // Auto-save clinical summary to medical reports
      try {
        await reportService.saveReport({
          title: `CDC Disease Risk & Metabolic Assessment (${prediction.risk_level} RISK)`,
          type: "Disease Risk Prediction",
          doctorName: "Gramin AI Risk Triage Engine",
          specialty: "Preventive Medicine / Cardiology",
          facility: "Gramin Care Health Diagnostics",
          vitals: {
            riskScore: `${prediction.risk_score_percentage}%`,
            riskTier: `${prediction.risk_level} RISK`,
            bmi: `${formData.BMI} kg/m²`,
            bloodPressure: formData.HighBP ? "Diagnosed Hypertension" : "Normal",
            cholesterol: formData.HighChol ? "Elevated" : "Normal",
            smoking: formData.Smoker ? "Smoker" : "Non-Smoker",
            physicalActivity: formData.PhysActivity ? "Active" : "Sedentary"
          },
          diagnosis: `Patient assessed with ${prediction.risk_level} risk tier (${prediction.risk_score_percentage}%) for Type-2 Diabetes & metabolic cardiometabolic complications based on CDC BRFSS epidemiological parameters.`,
          recommendations: prediction.general_guidance.join(" • ")
        });
        setSavedToRecords(true);
        setTimeout(() => setSavedToRecords(false), 3000);
      } catch (err) {
        console.warn("Notice saving medical report:", err);
      }

      loadHistory();
      // Smooth scroll to result section
      setTimeout(() => {
        const el = document.getElementById('risk-assessment-result');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      console.error('Error analyzing health risk:', err);
      alert('Unable to analyze health risk. Please verify your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header />
      
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* Hero / Header Section */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-100 text-blue-800 text-sm font-semibold mb-4 shadow-sm">
            <Sparkles className="w-4 h-4 text-blue-600" />
            Machine Learning Health Screening
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            AI Disease Risk Prediction
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-600">
            Trained on the comprehensive <strong>CDC BRFSS Health Indicators Dataset</strong> to evaluate diabetes & metabolic cardiometabolic risk patterns.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Assessment Form */}
          <div className="lg:col-span-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Section 1: Demographics & General Info */}
              <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
                <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-blue-600 text-white">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold text-slate-900">1. Patient Profile & Demographics</CardTitle>
                      <CardDescription className="text-xs text-slate-500">Basic identification and demographic indicators</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Patient Full Name</Label>
                    <Input 
                      value={formData.patientName} 
                      onChange={e => handleInputChange('patientName', e.target.value)}
                      placeholder="e.g. John Doe"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Biological Sex</Label>
                    <select 
                      value={formData.Sex}
                      onChange={e => handleInputChange('Sex', parseInt(e.target.value))}
                      className="w-full mt-1 px-3 py-2 border rounded-md text-sm border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value={0}>Female</option>
                      <option value={1}>Male</option>
                    </select>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Age Group</Label>
                    <select 
                      value={formData.Age}
                      onChange={e => handleInputChange('Age', parseInt(e.target.value))}
                      className="w-full mt-1 px-3 py-2 border rounded-md text-sm border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {AGE_CATEGORIES.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">General Self-Assessed Health</Label>
                    <select 
                      value={formData.GenHlth}
                      onChange={e => handleInputChange('GenHlth', parseInt(e.target.value))}
                      className="w-full mt-1 px-3 py-2 border rounded-md text-sm border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {GEN_HEALTH_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </CardContent>
              </Card>

              {/* Section 2: Clinical Measurements & Vitals */}
              <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
                <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-emerald-600 text-white">
                      <Scale className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold text-slate-900">2. Body Metrics & Clinical Indicators</CardTitle>
                      <CardDescription className="text-xs text-slate-500">BMI, blood pressure status, and cholesterol</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <Label className="text-xs font-semibold text-slate-700">Height (cm)</Label>
                      <Input 
                        type="number"
                        min="100"
                        max="250"
                        value={formData.heightCm}
                        onChange={e => handleHeightWeightChange(parseFloat(e.target.value) || 0, formData.weightKg)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-700">Weight (kg)</Label>
                      <Input 
                        type="number"
                        min="30"
                        max="300"
                        value={formData.weightKg}
                        onChange={e => handleHeightWeightChange(formData.heightCm, parseFloat(e.target.value) || 0)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-700">Calculated BMI (kg/m²)</Label>
                      <div className="mt-1 px-3 py-2 bg-slate-100 border rounded-md text-sm font-bold text-slate-800 flex items-center justify-between">
                        <span>{formData.BMI}</span>
                        <span className="text-xs font-normal text-slate-500">
                          {formData.BMI < 18.5 ? 'Underweight' : formData.BMI < 25 ? 'Normal' : formData.BMI < 30 ? 'Overweight' : 'Obese'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">High Blood Pressure?</p>
                          <p className="text-xs text-slate-500">Diagnosed with hypertension by a doctor</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.HighBP === 1}
                          onChange={e => handleInputChange('HighBP', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">High Blood Cholesterol?</p>
                          <p className="text-xs text-slate-500">Diagnosed with elevated cholesterol</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.HighChol === 1}
                          onChange={e => handleInputChange('HighChol', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">Cardiovascular Disease History?</p>
                          <p className="text-xs text-slate-500">Prior coronary heart disease or myocardial infarction</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.HeartDiseaseorAttack === 1}
                          onChange={e => handleInputChange('HeartDiseaseorAttack', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">History of Stroke?</p>
                          <p className="text-xs text-slate-500">Ever told by a doctor that you had a stroke</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.Stroke === 1}
                          onChange={e => handleInputChange('Stroke', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Section 3: Lifestyle & Physical Activity */}
              <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
                <CardHeader className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-600 text-white">
                      <Activity className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold text-slate-900">3. Lifestyle, Nutrition & Mobility</CardTitle>
                      <CardDescription className="text-xs text-slate-500">Physical habits and behavioral factors</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">Regular Physical Exercise?</p>
                          <p className="text-xs text-slate-500">Engages in physical activity or workout in past 30 days</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.PhysActivity === 1}
                          onChange={e => handleInputChange('PhysActivity', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">Smoking History?</p>
                          <p className="text-xs text-slate-500">Smoked 100+ cigarettes in lifetime</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.Smoker === 1}
                          onChange={e => handleInputChange('Smoker', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">Daily Fruit Consumption?</p>
                          <p className="text-xs text-slate-500">Consumes fruits at least 1 time per day</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.Fruits === 1}
                          onChange={e => handleInputChange('Fruits', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">Daily Vegetable Intake?</p>
                          <p className="text-xs text-slate-500">Consumes vegetables at least 1 time per day</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.Veggies === 1}
                          onChange={e => handleInputChange('Veggies', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">Mobility / Walking Difficulty?</p>
                          <p className="text-xs text-slate-500">Serious difficulty walking or climbing stairs</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.DiffWalk === 1}
                          onChange={e => handleInputChange('DiffWalk', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm text-slate-800">Heavy Alcohol Consumption?</p>
                          <p className="text-xs text-slate-500">Men {'>'}14 drinks/week, Women {'>'}7 drinks/week</p>
                        </div>
                        <input 
                          type="checkbox"
                          checked={formData.HvyAlcoholConsump === 1}
                          onChange={e => handleInputChange('HvyAlcoholConsump', e.target.checked ? 1 : 0)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Action Button */}
              <div className="pt-2">
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="w-full py-4 text-base font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Running Trained ML Risk Inference...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Analyze Health Risk
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Prediction Result Section (STEP 6) */}
            <AnimatePresence>
              {result && (
                <motion.div 
                  id="risk-assessment-result"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-10 space-y-6"
                >
                  <Card className="border-2 shadow-lg rounded-2xl overflow-hidden bg-white" style={{ borderColor: result.risk_color }}>
                    <CardHeader className="bg-slate-50 border-b border-slate-100 pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Activity className="w-6 h-6 text-blue-600" />
                          <CardTitle className="text-xl font-extrabold text-slate-900">
                            AI Diabetes & Metabolic Risk Assessment
                          </CardTitle>
                        </div>
                        <Badge 
                          className="px-3 py-1 text-sm font-bold uppercase tracking-wider text-white"
                          style={{ backgroundColor: result.risk_color }}
                        >
                          {result.risk_level} RISK
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="p-6 space-y-6">
                      {/* Quick Clinical Export Action Bar (IDEA 3) */}
                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl">
                        <div className="flex items-center gap-2">
                          <span className="flex h-2.5 w-2.5 rounded-full bg-blue-600 animate-pulse"></span>
                          <span className="text-xs font-bold text-blue-900">Clinical Summary & Doctor Referral Ready</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            onClick={() => handleDownloadPDF()}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xs transition-all"
                          >
                            <Download className="w-4 h-4" />
                            Download Clinical PDF
                          </Button>

                          <Button
                            type="button"
                            onClick={() => handleShareWhatsApp()}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xs transition-all"
                          >
                            <Share2 className="w-4 h-4" />
                            Share via WhatsApp
                          </Button>

                          <Button
                            type="button"
                            onClick={handleSaveToRecords}
                            variant="outline"
                            className="border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all"
                          >
                            {savedToRecords ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                Saved to Records
                              </>
                            ) : (
                              <>
                                <FileText className="w-3.5 h-3.5 text-slate-500" />
                                Save Record
                              </>
                            )}
                          </Button>
                        </div>
                      </div>

                      {/* Risk Score Gauge & Summary */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center bg-slate-50 p-5 rounded-2xl border border-slate-200">
                        <div className="sm:col-span-4 text-center sm:text-left">
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Estimated Risk Score</p>
                          <div className="flex items-baseline justify-center sm:justify-start gap-1 mt-1">
                            <span className="text-4xl sm:text-5xl font-extrabold" style={{ color: result.risk_color }}>
                              {result.risk_score_percentage}%
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Calculated probability based on CDC population parameters
                          </p>
                        </div>

                        <div className="sm:col-span-8 space-y-2">
                          <div className="flex justify-between text-xs font-semibold text-slate-600">
                            <span>0% (Low)</span>
                            <span>30% (Moderate)</span>
                            <span>60%+ (High)</span>
                          </div>
                          <div className="w-full bg-slate-200 h-4 rounded-full overflow-hidden p-0.5">
                            <div 
                              className="h-full rounded-full transition-all duration-1000"
                              style={{ 
                                width: `${Math.min(100, result.risk_score_percentage)}%`,
                                backgroundColor: result.risk_color 
                              }}
                            />
                          </div>
                          <p className="text-xs text-slate-600 pt-1">
                            {result.risk_level === 'LOW' && 'Patient shows a favorable metabolic risk profile with minimal clinical warning flags.'}
                            {result.risk_level === 'MODERATE' && 'Patient presents moderate metabolic indicators. Proactive lifestyle modifications are suggested.'}
                            {result.risk_level === 'HIGH' && 'Patient exhibits elevated metabolic risk indicators. Clinical evaluation with fasting blood work is advised.'}
                          </p>
                        </div>
                      </div>

                      {/* Contributing Factors */}
                      <div>
                        <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5 text-amber-500" />
                          Key Contributing Risk Factors
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {result.contributing_factors.map((item, idx) => (
                            <div key={idx} className="p-3.5 bg-white border border-slate-200 rounded-xl shadow-xs">
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-sm text-slate-800">{item.factor}</span>
                                <Badge variant="outline" className={`text-xs ${
                                  item.impact === 'High' ? 'bg-red-50 text-red-700 border-red-200' :
                                  item.impact === 'Moderate' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                  'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}>
                                  {item.impact} Impact
                                </Badge>
                              </div>
                              <p className="text-xs text-slate-600">{item.detail}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* General Guidance */}
                      <div>
                        <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          Recommended Health Actions & General Guidance
                        </h3>
                        <div className="space-y-2.5">
                          {result.general_guidance.map((guide, idx) => (
                            <div key={idx} className="flex items-start gap-3 p-3 bg-emerald-50/60 border border-emerald-100 rounded-xl">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                              <p className="text-xs sm:text-sm text-slate-700">{guide}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Closed-Loop Clinical Escalation & Doctor Matching (IDEA 3) */}
                      <div className="border border-indigo-100 bg-gradient-to-br from-indigo-50/50 via-white to-blue-50/40 rounded-2xl p-5 shadow-xs space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100/80 pb-3">
                          <div className="flex items-center gap-2.5">
                            <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
                              <Stethoscope className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="text-base font-extrabold text-slate-900">
                                Closed-Loop Doctor Consultation & Escalation
                              </h3>
                              <p className="text-xs text-slate-500">
                                Personalized clinical referral based on your CDC risk flags
                              </p>
                            </div>
                          </div>

                          <Badge className={`text-xs px-2.5 py-1 font-bold ${
                            result.risk_level === 'HIGH' ? 'bg-red-600 text-white' :
                            result.risk_level === 'MODERATE' ? 'bg-amber-600 text-white' :
                            'bg-emerald-600 text-white'
                          }`}>
                            {result.risk_level === 'HIGH' && '⚠️ Urgent: Consult in 7-14 Days'}
                            {result.risk_level === 'MODERATE' && '⚡ Action: Consult within 30 Days'}
                            {result.risk_level === 'LOW' && '✅ Routine: Annual Preventive Check'}
                          </Badge>
                        </div>

                        {/* Matched Specialist Doctors Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                          {getMatchedDoctors().map((doc) => (
                            <div 
                              key={doc.id}
                              className="bg-white border border-slate-200 hover:border-indigo-400 rounded-xl p-4 shadow-xs transition-all flex flex-col justify-between"
                            >
                              <div>
                                <div className="flex items-start gap-3">
                                  <img 
                                    src={doc.image || '/images/D1.png'} 
                                    alt={doc.name}
                                    className="w-13 h-13 rounded-xl object-cover border border-slate-200"
                                    onError={(e) => { e.target.src = '/images/D1.png'; }}
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <h4 className="font-bold text-sm text-slate-900 truncate">{doc.name}</h4>
                                      <span className="text-[10px] bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded">Verified</span>
                                    </div>
                                    <p className="text-xs font-semibold text-indigo-600">{doc.specialization}</p>
                                    <p className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                                      <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                                      {doc.hospital}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between text-xs text-slate-600 mt-3 pt-2.5 border-t border-slate-100">
                                  <span className="flex items-center gap-1">
                                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                                    <strong className="text-slate-800">{doc.rating}</strong> ({doc.reviewsCount} reviews)
                                  </span>
                                  <span className="font-bold text-slate-800">
                                    ₹{doc.price} <span className="font-normal text-[11px] text-slate-500">/ consult</span>
                                  </span>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-slate-100">
                                <Button
                                  type="button"
                                  onClick={() => {
                                    setBookingDoctor(doc);
                                    setIsBookingOpen(true);
                                  }}
                                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5 shadow-xs"
                                >
                                  <Video className="w-3.5 h-3.5" />
                                  Book Consult
                                </Button>
                                
                                <Link
                                  to={`/doctor/${doc.id}`}
                                  className="inline-flex items-center justify-center border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold py-2 rounded-lg transition-colors"
                                >
                                  View Profile
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Next actions & Clinics shortcut */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <Link 
                            to="/clinics" 
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors group"
                          >
                            <div className="flex items-center gap-2.5">
                              <MapPin className="w-4 h-4 text-emerald-600" />
                              <div>
                                <p className="text-xs font-bold text-slate-800">Find Walk-in Diagnostic Centers</p>
                                <p className="text-[11px] text-slate-500">Locate HbA1c & Fasting glucose labs near you</p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                          </Link>

                          <Link 
                            to="/dietDisplay" 
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors group"
                          >
                            <div className="flex items-center gap-2.5">
                              <Apple className="w-4 h-4 text-amber-600" />
                              <div>
                                <p className="text-xs font-bold text-slate-800">Metabolic Diet & Nutrition Plan</p>
                                <p className="text-[11px] text-slate-500">Tailored low-glycemic meal guidelines</p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                          </Link>
                        </div>
                      </div>

                      {/* Medical Disclaimer Banner (STEP 6 & STEP 12) */}
                      <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-900">
                        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <div className="text-xs leading-relaxed">
                          <p className="font-bold mb-0.5">Important Medical & Educational Disclaimer:</p>
                          <p>{result.disclaimer}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Sidebar: Previous Assessments History (STEP 10) */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="border-slate-200 shadow-sm rounded-2xl bg-white overflow-hidden">
              <CardHeader className="bg-slate-50 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <CardTitle className="text-base font-bold text-slate-900">Previous Assessments</CardTitle>
                </div>
                <CardDescription className="text-xs text-slate-500">
                  {currentUser ? `History for ${currentUser.name || currentUser.email}` : 'Recent screening history on this device'}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4">
                {history.length === 0 ? (
                  <div className="text-center py-8 text-slate-400">
                    <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-xs">No previous assessments found</p>
                    <p className="text-[11px] text-slate-400 mt-1">Submit your first assessment on the left</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                    {history.map((item, idx) => (
                      <div 
                        key={item.id || idx}
                        onClick={() => setSelectedHistoryItem(item)}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-xs transition-all cursor-pointer bg-white"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-slate-500 font-medium">
                            {new Date(item.timestamp).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                          <Badge 
                            className="text-[10px] px-2 py-0.5 font-bold uppercase text-white"
                            style={{ backgroundColor: item.riskColor || '#10B981' }}
                          >
                            {item.riskLevel}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-800">
                            Risk Score: {item.riskScore}%
                          </span>
                          <span className="text-xs text-blue-600 flex items-center font-medium">
                            Details <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Educational Fact Card */}
            <Card className="border-blue-100 bg-gradient-to-br from-blue-50/60 to-indigo-50/60 shadow-xs rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-2 text-blue-900 font-bold text-sm">
                <HelpCircle className="w-4 h-4 text-blue-600" />
                About CDC BRFSS Indicators
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                The Behavioral Risk Factor Surveillance System (BRFSS) is a premier health survey tracking behavioral risk factors and chronic health conditions across over 250,000 participants annually.
              </p>
            </Card>
          </div>
        </div>

        {/* History Detail Modal */}
        {selectedHistoryItem && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-start border-b pb-3">
                <div>
                  <h3 className="font-bold text-lg text-slate-900">Assessment Record</h3>
                  <p className="text-xs text-slate-500">{new Date(selectedHistoryItem.timestamp).toLocaleString()}</p>
                </div>
                <button 
                  onClick={() => setSelectedHistoryItem(null)}
                  className="text-slate-400 hover:text-slate-600 text-lg font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div>
                  <p className="text-xs text-slate-500">Risk Assessment</p>
                  <p className="text-xl font-extrabold" style={{ color: selectedHistoryItem.riskColor }}>
                    {selectedHistoryItem.riskScore}% ({selectedHistoryItem.riskLevel} RISK)
                  </p>
                </div>
                <Badge className="text-white" style={{ backgroundColor: selectedHistoryItem.riskColor }}>
                  {selectedHistoryItem.riskLevel}
                </Badge>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase text-slate-600 mb-2">Recorded Parameters</h4>
                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl">
                  <div><strong>BMI:</strong> {selectedHistoryItem.inputs?.BMI || 'N/A'}</div>
                  <div><strong>High BP:</strong> {selectedHistoryItem.inputs?.HighBP ? 'Yes' : 'No'}</div>
                  <div><strong>High Cholesterol:</strong> {selectedHistoryItem.inputs?.HighChol ? 'Yes' : 'No'}</div>
                  <div><strong>Smoker:</strong> {selectedHistoryItem.inputs?.Smoker ? 'Yes' : 'No'}</div>
                  <div><strong>Exercise:</strong> {selectedHistoryItem.inputs?.PhysActivity ? 'Yes' : 'No'}</div>
                  <div><strong>Heart Disease:</strong> {selectedHistoryItem.inputs?.HeartDiseaseorAttack ? 'Yes' : 'No'}</div>
                </div>
              </div>

              {/* Export & Actions for History Record (IDEA 3) */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button 
                  type="button"
                  onClick={() => handleDownloadPDF(selectedHistoryItem, selectedHistoryItem.inputs, selectedHistoryItem.patientName)}
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </Button>
                <Button 
                  type="button"
                  onClick={() => handleShareWhatsApp(selectedHistoryItem, selectedHistoryItem.inputs, selectedHistoryItem.patientName)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-2 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share WhatsApp
                </Button>
              </div>

              <Button 
                onClick={() => setSelectedHistoryItem(null)}
                className="w-full bg-slate-800 text-white rounded-xl py-2 text-sm"
              >
                Close Record
              </Button>
            </div>
          </div>
        )}

        {/* Closed-loop Consultation Booking Modal (IDEA 3) */}
        {bookingDoctor && (
          <AppointmentBookingModal
            doctor={bookingDoctor}
            isOpen={isBookingOpen}
            onClose={() => {
              setIsBookingOpen(false);
              setBookingDoctor(null);
            }}
            onBookingSuccess={(appt) => {
              setIsBookingOpen(false);
              setBookingDoctor(null);
              alert(`Consultation successfully booked with ${bookingDoctor.name}! Details have been saved to your appointments.`);
            }}
          />
        )}
      </main>

      <Footer />
    </div>
  );
};

export default DiseaseRiskPrediction;
