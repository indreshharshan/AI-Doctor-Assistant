import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, Loader } from 'lucide-react';
import VitalsMonitor from './VitalsMonitor';
import LiveTranscription from './LiveTranscription';
import PostCallSummary from './PostCallSummary';
import { generatePrescriptionFromTranscript } from '../services/aiService';
import HeroBreadcrumbs from './HeroBreadcrumbs';

const VideoCall = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const jitsiContainerRef = useRef(null);
  const [jitsiApi, setJitsiApi] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  
  // AI Feature States
  const [transcript, setTranscript] = useState("");
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState(null);

  useEffect(() => {
    let mounted = true;

    const initializeVideoCall = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (!jitsiContainerRef.current) {
          throw new Error('Video container not available');
        }

        if (!window.JitsiMeetExternalAPI) {
          await loadJitsiScript();
        }

        if (!mounted) return;

        const domain = 'meet.jit.si';
        const options = {
          roomName: roomId || `consultation-${Date.now()}`,
          width: '100%',
          height: '100%',
          parentNode: jitsiContainerRef.current,
          configOverwrite: {
            prejoinPageEnabled: false,
            startWithAudioMuted: false,
            startWithVideoMuted: false,
          },
          interfaceConfigOverwrite: {
            TOOLBAR_BUTTONS: [
              'microphone', 'camera', 'hangup', 'chat', 'raisehand'
            ],
          },
        };

        const api = new window.JitsiMeetExternalAPI(domain, options);

        api.addEventListener('readyToClose', () => {
          if (mounted) {
            handleCallEnded();
          }
        });

        api.addEventListener('audioMuteStatusChanged', ({ muted }) => {
          if (mounted) setIsAudioMuted(muted);
        });

        api.addEventListener('videoMuteStatusChanged', ({ muted }) => {
          if (mounted) setIsVideoMuted(muted);
        });

        if (mounted) {
          setJitsiApi(api);
          setIsLoading(false);
        }

      } catch (err) {
        console.error('Video call initialization error:', err);
        if (mounted) {
          setError('Failed to initialize video call. Please try again.');
          setIsLoading(false);
        }
      }
    };

    const loadJitsiScript = () => {
      return new Promise((resolve, reject) => {
        if (window.JitsiMeetExternalAPI) {
          resolve();
          return;
        }

        const script = document.createElement('script');
        script.src = 'https://meet.jit.si/external_api.js';
        script.async = true;
        
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load Jitsi script'));

        const head = document.head || document.getElementsByTagName('head')[0];
        if (head) {
          head.appendChild(script);
        } else {
          reject(new Error('Cannot find document head'));
        }
      });
    };

    initializeVideoCall();

    return () => {
      mounted = false;
      if (jitsiApi) {
        try {
          jitsiApi.dispose();
        } catch (err) {
          console.warn('Error disposing Jitsi API:', err);
        }
      }
    };
  }, [roomId]);

  const handleCallEnded = async () => {
    // Instead of navigating away immediately, generate AI notes
    setIsGeneratingSummary(true);
    
    try {
      const generatedData = await generatePrescriptionFromTranscript(transcript);
      setSummaryData(generatedData);
      setShowSummary(true);
    } catch (err) {
      console.error("Failed to generate summary", err);
      // Fallback if AI fails
      navigate('/telemedicine');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const endCall = () => {
    if (jitsiApi) {
      try {
        jitsiApi.executeCommand('hangup');
      } catch (err) {
        console.warn('Error ending call:', err);
      }
    }
    handleCallEnded();
  };

  const handleSummarySave = (finalData) => {
    console.log("Saved summary to DB:", finalData);
    // In a real app, save to Supabase here
    setShowSummary(false);
    navigate('/telemedicine');
  };

  const handleSummaryClose = () => {
    setShowSummary(false);
    navigate('/telemedicine');
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white">
          <h1 className="text-3xl font-bold mb-4 text-red-400">Video Call Error</h1>
          <p className="mb-6">{error}</p>
          <button 
            onClick={() => navigate('/telemedicine')}
            className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600"
          >
            Back to Telemedicine
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 relative">
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        <HeroBreadcrumbs isDark={true} className="mb-4 rounded-lg overflow-hidden border border-gray-800" />
        {/* Header */}
        <div className="bg-gray-800 rounded-t-lg px-6 py-4 flex justify-between items-center shadow-md">
          <h1 className="text-xl font-semibold text-white">
            Video Consultation - Room: {roomId || 'Default'}
          </h1>
          <button
            onClick={endCall}
            disabled={isGeneratingSummary}
            className={`px-4 py-2 rounded-lg text-white flex items-center gap-2 ${
              isGeneratingSummary ? 'bg-gray-600 cursor-not-allowed' : 'bg-red-500 hover:bg-red-600'
            }`}
          >
            {isGeneratingSummary ? (
              <><Loader className="w-4 h-4 animate-spin" /> Generating AI Notes...</>
            ) : (
              <><PhoneOff className="w-4 h-4" /> End Call</>
            )}
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-4 mt-4 h-[700px]">
          {/* Main Video Area */}
          <div className="flex-1 bg-gray-800 rounded-lg shadow-xl overflow-hidden relative border border-gray-700">
            {isLoading && (
              <div className="absolute inset-0 bg-gray-800 flex items-center justify-center z-10">
                <div className="text-center text-white">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                  <p>Connecting to video call...</p>
                </div>
              </div>
            )}
            <div ref={jitsiContainerRef} className="w-full h-full bg-gray-900" />
          </div>

          {/* AI Features Sidebar */}
          <div className="w-full lg:w-80 flex flex-col gap-4">
            <div className="flex-1 min-h-[300px]">
              <VitalsMonitor />
            </div>
            <div className="flex-1 min-h-[300px]">
              <LiveTranscription onTranscriptUpdate={setTranscript} />
            </div>
          </div>
        </div>
      </div>

      {/* Post Call Summary Modal */}
      {showSummary && (
        <PostCallSummary 
          summaryData={summaryData} 
          onClose={handleSummaryClose}
          onSave={handleSummarySave}
        />
      )}
    </div>
  );
};

export default VideoCall;
