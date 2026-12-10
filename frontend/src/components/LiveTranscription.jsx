import React, { useEffect, useState, useRef } from 'react';
import { Mic, MicOff } from 'lucide-react';

const LiveTranscription = ({ onTranscriptUpdate }) => {
  const [isListening, setIsListening] = useState(false);
  const [currentText, setCurrentText] = useState("");
  const [fullTranscript, setFullTranscript] = useState("");
  const recognitionRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    // Initialize Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          setFullTranscript(prev => {
            const updated = prev + finalTranscript;
            if (onTranscriptUpdate) onTranscriptUpdate(updated);
            return updated;
          });
        }
        
        setCurrentText(interimTranscript);
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        if (event.error === 'not-allowed') {
          setIsListening(false);
        }
      };

      recognition.onend = () => {
        // Auto-restart if we are still supposed to be listening
        if (isListening) {
          try {
            recognition.start();
          } catch(e) {
            console.error("Failed to restart recognition", e);
          }
        }
      };

      recognitionRef.current = recognition;
    } else {
      console.warn("Speech recognition not supported in this browser.");
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [isListening, onTranscriptUpdate]);

  // Auto scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [fullTranscript, currentText]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
      } catch (e) {
         console.error("Recognition already started");
      }
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 shadow-lg flex flex-col h-full border border-gray-700">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-white flex items-center gap-2">
          {isListening ? (
            <Mic className="w-4 h-4 text-green-400 animate-pulse" />
          ) : (
            <MicOff className="w-4 h-4 text-red-400" />
          )}
          Live Transcription
        </h3>
        <button 
          onClick={toggleListening}
          className={`text-xs px-2 py-1 rounded ${isListening ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'}`}
        >
          {isListening ? 'Stop' : 'Start'}
        </button>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 bg-gray-900 rounded p-3 overflow-y-auto min-h-[120px] max-h-[200px]"
      >
        {fullTranscript === "" && currentText === "" && (
          <p className="text-gray-500 text-sm italic">
            {isListening ? "Listening..." : "Click Start to begin transcribing..."}
          </p>
        )}
        <p className="text-sm text-gray-300 whitespace-pre-wrap">
          {fullTranscript}
          <span className="text-gray-500 italic">{currentText}</span>
        </p>
      </div>
    </div>
  );
};

export default LiveTranscription;
