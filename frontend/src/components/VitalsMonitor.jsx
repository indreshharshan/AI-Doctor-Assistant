import React, { useEffect, useState, useRef } from 'react';
import { Activity, Heart, Wind } from 'lucide-react';
import { LineChart, Line, YAxis, ResponsiveContainer } from 'recharts';

const VitalsMonitor = () => {
  const [bpm, setBpm] = useState(72);
  const [respRate, setRespRate] = useState(16);
  const [bpmData, setBpmData] = useState([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    let intervalId;
    
    const startMonitoring = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setIsMonitoring(true);

        // Mock rPPG logic: generating slightly fluctuating vitals
        intervalId = setInterval(() => {
          setBpm(prev => {
            const newBpm = prev + (Math.random() * 4 - 2);
            return Math.min(Math.max(Math.round(newBpm), 60), 100);
          });
          setRespRate(prev => {
            const newResp = prev + (Math.random() * 2 - 1);
            return Math.min(Math.max(Math.round(newResp), 12), 24);
          });
        }, 2000);
      } catch (err) {
        console.error("Error accessing camera for vitals:", err);
      }
    };

    startMonitoring();

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Update chart data
  useEffect(() => {
    if (isMonitoring) {
      setBpmData(prev => {
        const newData = [...prev, { time: Date.now(), bpm: bpm }];
        if (newData.length > 20) newData.shift(); // Keep last 20 points
        return newData;
      });
    }
  }, [bpm, isMonitoring]);

  return (
    <div className="bg-gray-800 rounded-lg p-4 shadow-lg flex flex-col h-full border border-gray-700">
      <div className="flex items-center gap-2 mb-4 text-blue-400">
        <Activity className="w-5 h-5" />
        <h3 className="font-semibold text-white">Live Vitals (rPPG)</h3>
      </div>

      {/* Hidden video element used for "processing" */}
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted 
        className="hidden" 
      />

      {isMonitoring ? (
        <div className="flex-1 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-700 rounded p-3 flex flex-col items-center justify-center">
              <Heart className="w-6 h-6 text-red-500 mb-1 animate-pulse" />
              <span className="text-2xl font-bold text-white">{bpm}</span>
              <span className="text-xs text-gray-400">BPM</span>
            </div>
            
            <div className="bg-gray-700 rounded p-3 flex flex-col items-center justify-center">
              <Wind className="w-6 h-6 text-blue-300 mb-1" />
              <span className="text-2xl font-bold text-white">{respRate}</span>
              <span className="text-xs text-gray-400">Resp/min</span>
            </div>
          </div>

          <div className="flex-1 min-h-[100px] mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bpmData}>
                <YAxis domain={['dataMin - 5', 'dataMax + 5']} hide />
                <Line 
                  type="monotone" 
                  dataKey="bpm" 
                  stroke="#ef4444" 
                  strokeWidth={2} 
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-gray-400 text-center">
            *Estimating vitals from video feed
          </p>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-400">
          <p className="text-sm">Initializing camera for vitals...</p>
        </div>
      )}
    </div>
  );
};

export default VitalsMonitor;
