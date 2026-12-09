import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '../assets/component/Header';
import Footer from '../assets/component/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../assets/component/card';
import { Badge } from '../assets/component/badge';
import { Button } from '../assets/component/button';
import {
  UploadCloud,
  Camera,
  AlertTriangle,
  CheckCircle2,
  Activity,
  ShieldAlert,
  Info,
  RefreshCw,
  Search,
  X,
  ChevronRight,
  Sparkles,
  FileText,
  UserCheck,
  Stethoscope,
  ExternalLink,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { screenSkinImage, checkModelStatus } from '../utils/skinScreeningService';

export default function SkinDiseaseScreening() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [currentUser, setCurrentUser] = useState(null);
  const [modelStatus, setModelStatus] = useState({ loading: true, ready: false, data: null });
  
  // UI & Form state
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState(null);
  
  // Processing & Output state
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [apiError, setApiError] = useState(null);

  useEffect(() => {
    // Current user
    try {
      const userStr = localStorage.getItem('currentUser');
      if (userStr) setCurrentUser(JSON.parse(userStr));
    } catch (e) {
      console.warn('Auth read notice:', e);
    }

    // Check backend model status on mount
    checkModelStatus().then((res) => {
      setModelStatus({
        loading: false,
        ready: res.status === 'ready',
        data: res
      });
    });

    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  // Validate and set file
  const handleFile = (file) => {
    setValidationError(null);
    setApiError(null);
    setResult(null);

    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setValidationError('Invalid format. Please upload a standard JPG, PNG, or WebP photo.');
      return;
    }

    const maxBytes = 10 * 1024 * 1024; // 10MB
    if (file.size > maxBytes) {
      setValidationError('File size exceeds 10MB. Please select a smaller photo.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setValidationError(null);
    setApiError(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async () => {
    if (!selectedFile || analyzing) return;

    setAnalyzing(true);
    setApiError(null);
    setResult(null);

    try {
      const data = await screenSkinImage(selectedFile);
      setResult(data);
    } catch (err) {
      setApiError(err.message || 'An error occurred while analyzing the image.');
    } finally {
      setAnalyzing(false);
    }
  };

  const getUrgencyBadgeColor = (urgency) => {
    switch (urgency) {
      case 'Prompt Attention (Emergency if Systemic)':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Non-Emergency Evaluation':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Routine Clinical Follow-up':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header user={currentUser} />

      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Page Header */}
        <div className="mb-8 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            Empirical Computer Vision Screening
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            AI Skin Condition Screening
          </h1>
          <p className="mt-2 text-slate-600 text-base sm:text-lg">
            Upload a clear smartphone photograph of a skin rash or lesion for preliminary educational screening powered by the official SCIN dataset.
          </p>
        </div>

        {/* Global Medical Disclaimer Box */}
        <div className="mb-8 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 max-w-5xl mx-auto shadow-sm">
          <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
            <span className="font-bold">Medical Safety Notice: </span>
            This tool provides preliminary educational screening based on an uploaded image. It does <span className="font-semibold underline">not</span> diagnose skin conditions, replace a qualified healthcare professional, or prescribe medication. If you experience difficulty breathing, facial or throat swelling, severe pain, or rapidly spreading redness, seek <strong>emergency medical care immediately</strong>.
          </div>
        </div>

        {/* Backend Model Status Alert if unavailable */}
        {!modelStatus.loading && !modelStatus.ready && (
          <div className="mb-8 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 max-w-5xl mx-auto shadow-sm">
            <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-rose-800">
              <span className="font-bold">Screening Model Notice: </span>
              The trained PyTorch inference model is currently loading or offline. Please make sure the backend proxy server is running.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-5xl mx-auto">
          {/* LEFT COLUMN: Upload & Image Control (5 cols on lg) */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
              <CardHeader className="pb-3 border-b border-slate-100">
                <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Camera className="w-5 h-5 text-blue-600" />
                  Upload Photo
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Supported formats: JPG, PNG, WebP (Max 10 MB)
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {/* Drag-and-drop zone */}
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => !previewUrl && fileInputRef.current?.click()}
                  className={`relative rounded-xl border-2 border-dashed transition-all p-6 text-center cursor-pointer ${
                    dragActive
                      ? 'border-blue-500 bg-blue-50/50'
                      : previewUrl
                      ? 'border-slate-300 bg-slate-50 cursor-default'
                      : 'border-slate-300 hover:border-blue-400 bg-slate-50/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    className="hidden"
                    onChange={(e) => e.target.files && handleFile(e.target.files[0])}
                  />

                  {previewUrl ? (
                    <div className="relative group">
                      <img
                        src={previewUrl}
                        alt="Uploaded skin condition preview"
                        className="w-full max-h-72 object-contain rounded-lg mx-auto shadow-sm bg-slate-900/5"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClear();
                        }}
                        className="absolute top-2 right-2 bg-slate-900/75 hover:bg-slate-900 text-white p-1.5 rounded-full transition-all shadow"
                        title="Remove image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <div className="mt-3 flex items-center justify-between text-xs text-slate-500 px-1">
                        <span className="truncate max-w-[200px]">{selectedFile?.name}</span>
                        <span>{(selectedFile?.size / (1024 * 1024)).toFixed(2)} MB</span>
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 flex flex-col items-center">
                      <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">
                        Drag and drop your image here
                      </p>
                      <p className="text-xs text-slate-500 mt-1">or click to browse files</p>
                      <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-600">
                        <Info className="w-3.5 h-3.5 text-slate-400" />
                        Best results with clear, well-lit close-ups
                      </div>
                    </div>
                  )}
                </div>

                {/* Validation Error Message */}
                {validationError && (
                  <div className="mt-3 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{validationError}</span>
                  </div>
                )}

                {/* Action Controls */}
                <div className="mt-4 flex gap-2">
                  <Button
                    onClick={handleAnalyze}
                    disabled={!selectedFile || analyzing}
                    className={`flex-1 py-2.5 font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 ${
                      !selectedFile || analyzing
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow'
                    }`}
                  >
                    {analyzing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-white" />
                        Analyzing with PyTorch Model...
                      </>
                    ) : (
                      <>
                        <Activity className="w-4 h-4" />
                        Analyze Image
                      </>
                    )}
                  </Button>

                  {previewUrl && !analyzing && (
                    <Button
                      onClick={handleClear}
                      variant="outline"
                      className="px-3 border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Model Architecture & Supported Conditions Specs Card */}
            <Card className="border-slate-200 shadow-sm bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-slate-500" />
                  Supported Clinical Classes
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-600 space-y-2">
                <p className="text-slate-500">
                  Trained on verified dermatologist labels from the official Google SCIN dataset:
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    'Eczema',
                    'Allergic Contact Dermatitis',
                    'Urticaria (Hives)',
                    'Insect Bite',
                    'Folliculitis'
                  ].map((cls) => (
                    <span
                      key={cls}
                      className="px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-md text-slate-700 font-medium"
                    >
                      {cls}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* RIGHT COLUMN: Results & Next Steps (7 cols on lg) */}
          <div className="lg:col-span-7 space-y-6">
            {/* STATE 1: Empty / Initial State */}
            {!analyzing && !result && !apiError && (
              <Card className="border-slate-200 shadow-sm bg-white h-full min-h-[350px] flex flex-col justify-center items-center text-center p-8">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                  <Activity className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-800">
                  Ready for Skin Screening
                </h3>
                <p className="text-sm text-slate-500 max-w-md mt-2">
                  Upload an image on the left and click "Analyze Image" to receive preliminary condition probabilities, urgency tier, and safe clinical guidance.
                </p>
              </Card>
            )}

            {/* STATE 2: Loading State */}
            {analyzing && (
              <Card className="border-slate-200 shadow-sm bg-white p-8 flex flex-col items-center justify-center min-h-[350px] text-center">
                <div className="relative w-16 h-16 mb-4">
                  <div className="absolute inset-0 rounded-full border-4 border-blue-100 animate-pulse"></div>
                  <div className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent animate-spin"></div>
                  <Activity className="w-6 h-6 text-blue-600 absolute inset-0 m-auto" />
                </div>
                <h3 className="text-lg font-bold text-slate-800">
                  Evaluating Cutaneous Patterns...
                </h3>
                <p className="text-sm text-slate-500 max-w-sm mt-2">
                  Executing EfficientNet-B0 inference across 5 dermatologist-annotated rash categories.
                </p>
              </Card>
            )}

            {/* STATE 3: Error State */}
            {apiError && !analyzing && (
              <Card className="border-rose-200 bg-rose-50/50 p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-6 h-6 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold text-rose-900">Analysis Failed</h3>
                    <p className="text-sm text-rose-700 mt-1">{apiError}</p>
                    <div className="mt-4 flex gap-2">
                      <Button
                        onClick={handleAnalyze}
                        variant="outline"
                        className="bg-white border-rose-200 text-rose-800 hover:bg-rose-50 text-xs"
                      >
                        Try Again
                      </Button>
                      <Button
                        onClick={handleClear}
                        variant="outline"
                        className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 text-xs"
                      >
                        Upload Another Image
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* STATE 4: Successful Results State */}
            {result && !analyzing && (
              <div className="space-y-6">
                {/* Primary Leading Prediction */}
                <Card className="border-blue-200 bg-white shadow-sm overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4 text-white flex items-center justify-between">
                    <div>
                      <span className="text-xs uppercase font-bold tracking-wider text-blue-200">
                        Primary Model-Generated Possibility
                      </span>
                      <h2 className="text-2xl font-black mt-0.5">
                        {result.top_prediction}
                      </h2>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-blue-200 block">Model Score</span>
                      <span className="text-2xl font-black">
                        {result.confidence_percentage}%
                      </span>
                    </div>
                  </div>

                  <CardContent className="p-6 space-y-4">
                    {/* Clinical summary & Urgency */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Triage Assessment Tier
                      </span>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full border ${getUrgencyBadgeColor(
                          result.urgency_level
                        )}`}
                      >
                        {result.urgency_level}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {result.condition_summary}
                    </p>

                    {/* Safe Next Steps */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Safe Non-Prescriptive Next Steps
                      </h4>
                      <ul className="space-y-1.5">
                        {result.safe_next_steps?.map((step, idx) => (
                          <li
                            key={idx}
                            className="text-xs sm:text-sm text-slate-600 flex items-start gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Doctor Recommendation Action */}
                    <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-center justify-between">
                      <div className="text-xs text-slate-500">
                        Need a definitive physical diagnosis? Consult our verified doctors.
                      </div>
                      <Link
                        to="/find-doctor?specialty=Dermatologist"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-blue-500/20 w-full sm:w-auto"
                      >
                        <Stethoscope className="w-4 h-4" />
                        Find Dermatologist
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>

                {/* Ranked Possibilities Breakdown */}
                <Card className="border-slate-200 bg-white shadow-sm">
                  <CardHeader className="pb-3 border-b border-slate-100">
                    <CardTitle className="text-base font-bold text-slate-800 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-slate-500" />
                        Differential Screening Probabilities
                      </span>
                      <span className="text-xs font-normal text-slate-400">
                        Evaluated across all 5 classes
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    {result.ranked_possibilities?.map((item) => (
                      <div key={item.condition} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{item.condition}</span>
                          <span className="font-mono text-slate-600">
                            {item.confidence_percentage}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              item.condition === result.top_prediction
                                ? 'bg-blue-600'
                                : 'bg-slate-400'
                            }`}
                            style={{ width: `${Math.max(item.confidence_percentage, 2)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                    <p className="text-[11px] text-slate-400 mt-3 italic">
                      * Probabilities represent relative softmax outputs of the empirical model. They do not indicate disease severity or substitute for clinical histopathology.
                    </p>
                  </CardContent>
                </Card>

                {/* Reset / Analyze Another Image */}
                <div className="text-center">
                  <Button
                    onClick={handleClear}
                    variant="outline"
                    className="border-slate-300 text-slate-700 hover:bg-slate-100 px-6 py-2 rounded-xl text-xs font-semibold"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-2" />
                    Analyze Another Skin Image
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
