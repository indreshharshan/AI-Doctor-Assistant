import React, { useState } from 'react';
import { FileText, Save, X } from 'lucide-react';

const PostCallSummary = ({ summaryData, onClose, onSave }) => {
  const [editableNotes, setEditableNotes] = useState(summaryData?.notes || "");
  const [editablePrescription, setEditablePrescription] = useState(
    summaryData?.prescription?.join('\n') || ""
  );

  if (!summaryData) return null;

  const handleSave = () => {
    onSave({
      ...summaryData,
      notes: editableNotes,
      prescription: editablePrescription.split('\n').filter(p => p.trim() !== "")
    });
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col border border-gray-700">
        
        {/* Header */}
        <div className="bg-gray-900 px-6 py-4 border-b border-gray-700 flex justify-between items-center sticky top-0 z-10">
          <div className="flex items-center gap-2 text-blue-400">
            <FileText className="w-6 h-6" />
            <h2 className="text-xl font-bold text-white">AI Consultation Summary</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 flex-1">
          {/* Symptoms & Diagnosis */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-sm font-semibold text-gray-400 mb-2 uppercase">Detected Symptoms</h3>
              <ul className="list-disc list-inside text-white text-sm space-y-1">
                {summaryData.symptoms?.map((symptom, i) => (
                  <li key={i}>{symptom}</li>
                ))}
              </ul>
            </div>
            
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <h3 className="text-sm font-semibold text-gray-400 mb-2 uppercase">AI Diagnosis</h3>
              <p className="text-white font-medium">{summaryData.diagnosis}</p>
            </div>
          </div>

          {/* Edit Prescription */}
          <div>
            <h3 className="text-sm font-semibold text-gray-400 mb-2 flex justify-between items-center uppercase">
              Prescription
              <span className="text-xs text-blue-400 font-normal normal-case">Edit below</span>
            </h3>
            <textarea
              value={editablePrescription}
              onChange={(e) => setEditablePrescription(e.target.value)}
              className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 min-h-[100px] text-sm"
              placeholder="Enter prescription details, one per line..."
            />
          </div>

          {/* Edit Notes */}
          <div>
            <h3 className="text-sm font-semibold text-gray-400 mb-2 flex justify-between items-center uppercase">
              Clinical Notes
              <span className="text-xs text-blue-400 font-normal normal-case">Edit below</span>
            </h3>
            <textarea
              value={editableNotes}
              onChange={(e) => setEditableNotes(e.target.value)}
              className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 min-h-[100px] text-sm"
              placeholder="Enter clinical notes..."
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-900 px-6 py-4 border-t border-gray-700 flex justify-end gap-3 sticky bottom-0">
          <button 
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-gray-300 hover:bg-gray-800 transition-colors"
          >
            Discard
          </button>
          <button 
            onClick={handleSave}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors font-medium shadow-lg shadow-blue-900/20"
          >
            <Save className="w-4 h-4" />
            Save to Patient Record
          </button>
        </div>
        
      </div>
    </div>
  );
};

export default PostCallSummary;
