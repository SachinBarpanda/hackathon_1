import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, Mic, MicOff, Shield, User, Database, Activity, ChevronRight, Upload, Play, Pause, BarChart3 } from 'lucide-react';

// Appwrite Configuration
const APPWRITE_CONFIG = {
  endpoint: 'https://cloud.appwrite.io/v1', // Replace with your Appwrite endpoint
  projectId: '68cd3794000cd757d657', // Replace with your project ID
  databaseId: 'threat_analysis_db',
  collectionId: 'threat_records',
  bucketId: 'audio_files'
};

// Stepfun AI Configuration
const STEPFUN_CONFIG = {
  apiKey: 'YOUR_STEPFUN_API_KEY', // Replace with your Stepfun API key
  endpoint: 'https://api.stepfun.com/v1', // Replace with actual endpoint
  model: 'step-1-8k' // Or your preferred model
};

// Initialize Appwrite (Mock implementation - replace with actual SDK)
class AppwriteService {
  constructor(config) {
    this.config = config;
    // In production, initialize Appwrite SDK here
    console.log('Appwrite initialized with:', config);
  }

  async createDocument(data) {
    // Mock implementation - replace with actual Appwrite SDK call
    const document = {
      $id: Date.now().toString(),
      ...data,
      $createdAt: new Date().toISOString()
    };
    console.log('Document created:', document);
    return document;
  }

  async listDocuments(queries = []) {
    // Mock implementation
    return {
      documents: [],
      total: 0
    };
  }

  async uploadFile(file) {
    // Mock implementation
    return {
      $id: Date.now().toString(),
      name: file.name,
      size: file.size
    };
  }
}

const appwrite = new AppwriteService(APPWRITE_CONFIG);

// Role and Rank definitions
const ROLES = {
  FIELD_OPERATIVE: { name: 'Field Operative', level: 1, responsibilities: ['Reconnaissance', 'Initial threat assessment'] },
  TEAM_LEAD: { name: 'Team Lead', level: 2, responsibilities: ['Tactical decisions', 'Team coordination'] },
  COMMANDER: { name: 'Commander', level: 3, responsibilities: ['Strategic planning', 'Resource allocation'] },
  DIRECTOR: { name: 'Director', level: 4, responsibilities: ['Policy decisions', 'High-level threat management'] }
};

const ThreatAnalysisApp = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [threatLevel, setThreatLevel] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedRole, setSelectedRole] = useState('FIELD_OPERATIVE');
  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [audioUrl, setAudioUrl] = useState(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Start/Stop Recording
  const toggleRecording = async () => {
    if (!isRecording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          audioChunksRef.current.push(event.data);
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          setAudioBlob(blob);
          setAudioUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
      } catch (err) {
        console.error('Error accessing microphone:', err);
        alert('Please allow microphone access to record audio');
      }
    } else {
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
      }
    }
  };

  // Handle file upload
  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file && file.type.startsWith('audio/')) {
      setAudioBlob(file);
      setAudioUrl(URL.createObjectURL(file));
    }
  };

  // Analyze audio with Stepfun AI
  const analyzeAudio = async () => {
    if (!audioBlob) {
      alert('Please record or upload audio first');
      return;
    }

    setIsAnalyzing(true);

    try {
      // Convert audio to base64 for API call
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      
      reader.onloadend = async () => {
        const base64Audio = reader.result.split(',')[1];
        
        // Mock API call to Stepfun - replace with actual API integration
        // In production, you'd send the audio to Stepfun for transcription and analysis
        const mockAnalysis = await simulateStepfunAnalysis(base64Audio, selectedRole);
        
        setThreatLevel(mockAnalysis);
        
        // Store in Appwrite
        const document = await appwrite.createDocument({
          audioFileId: Date.now().toString(),
          role: selectedRole,
          roleLevel: ROLES[selectedRole].level,
          threatLevel: mockAnalysis.level,
          threatScore: mockAnalysis.score,
          category: mockAnalysis.category,
          transcript: mockAnalysis.transcript,
          analysis: mockAnalysis.analysis,
          timestamp: new Date().toISOString()
        });
        
        setAnalysisHistory([document, ...analysisHistory]);
        
        // Upload audio file to Appwrite storage
        if (audioBlob instanceof File) {
          await appwrite.uploadFile(audioBlob);
        } else {
          const audioFile = new File([audioBlob], `recording_${Date.now()}.wav`, { type: 'audio/wav' });
          await appwrite.uploadFile(audioFile);
        }
      };
    } catch (error) {
      console.error('Analysis error:', error);
      alert('Error analyzing audio. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Simulate Stepfun AI analysis (replace with actual API call)
  const simulateStepfunAnalysis = async (audioData, role) => {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Generate mock threat analysis based on role context
    const roleContext = ROLES[role];
    const randomScore = Math.random() * 10;
    
    let level, category;
    if (randomScore < 3.3) {
      level = 'LOW';
      category = 'Routine Communication';
    } else if (randomScore < 6.6) {
      level = 'MEDIUM';
      category = 'Suspicious Activity';
    } else {
      level = 'HIGH';
      category = 'Critical Threat';
    }
    
    return {
      level,
      score: parseFloat(randomScore.toFixed(1)),
      category,
      transcript: "This is a simulated transcript. In production, Stepfun AI would provide actual speech-to-text.",
      analysis: `Analysis considering ${roleContext.name} responsibilities: ${roleContext.responsibilities.join(', ')}. Detected ${category.toLowerCase()} with confidence score ${(Math.random() * 100).toFixed(1)}%.`,
      recommendations: generateRecommendations(level, role)
    };
  };

  // Generate role-specific recommendations
  const generateRecommendations = (threatLevel, role) => {
    const roleData = ROLES[role];
    const baseRecommendations = {
      LOW: ['Continue monitoring', 'Document for records'],
      MEDIUM: ['Increase surveillance', 'Alert next level', 'Prepare response team'],
      HIGH: ['Immediate action required', 'Escalate to command', 'Deploy resources']
    };
    
    return baseRecommendations[threatLevel].map(rec => 
      `${rec} (${roleData.name} protocol)`
    );
  };

  // Get threat color
  const getThreatColor = (level) => {
    switch(level) {
      case 'LOW': return 'bg-green-500';
      case 'MEDIUM': return 'bg-yellow-500';
      case 'HIGH': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-8 h-8 text-blue-400" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              AI Threat Analysis System
            </h1>
          </div>
          <p className="text-gray-400">Powered by Stepfun AI • Connected to Appwrite</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Control Panel */}
          <div className="lg:col-span-2 space-y-6">
            {/* Role Selection */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-400" />
                Operator Profile
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(ROLES).map(([key, role]) => (
                  <button
                    key={key}
                    onClick={() => setSelectedRole(key)}
                    className={`p-4 rounded-lg border transition-all ${
                      selectedRole === key 
                        ? 'bg-blue-600/20 border-blue-500 shadow-lg shadow-blue-500/20' 
                        : 'bg-slate-700/30 border-slate-600 hover:bg-slate-700/50'
                    }`}
                  >
                    <div className="text-left">
                      <div className="font-semibold">{role.name}</div>
                      <div className="text-xs text-gray-400 mt-1">Level {role.level}</div>
                    </div>
                  </button>
                ))}
              </div>
              {selectedRole && (
                <div className="mt-4 p-3 bg-slate-700/30 rounded-lg">
                  <div className="text-sm text-gray-400">Responsibilities:</div>
                  <ul className="text-sm mt-1">
                    {ROLES[selectedRole].responsibilities.map((resp, idx) => (
                      <li key={idx} className="flex items-center gap-1">
                        <ChevronRight className="w-3 h-3 text-blue-400" />
                        {resp}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Audio Input */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5 text-green-400" />
                Audio Input
              </h2>
              
              <div className="flex gap-4 mb-6">
                <button
                  onClick={toggleRecording}
                  className={`flex-1 py-4 px-6 rounded-xl font-semibold transition-all flex items-center justify-center gap-3 ${
                    isRecording 
                      ? 'bg-red-600 hover:bg-red-700 shadow-lg shadow-red-500/30 animate-pulse' 
                      : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/30'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="w-5 h-5" />
                      Stop Recording
                    </>
                  ) : (
                    <>
                      <Mic className="w-5 h-5" />
                      Start Recording
                    </>
                  )}
                </button>

                <label className="flex-1 py-4 px-6 rounded-xl font-semibold bg-slate-700 hover:bg-slate-600 transition-all flex items-center justify-center gap-3 cursor-pointer">
                  <Upload className="w-5 h-5" />
                  Upload Audio
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {audioUrl && (
                <div className="mb-4 p-4 bg-slate-700/30 rounded-lg">
                  <div className="text-sm text-gray-400 mb-2">Audio Ready</div>
                  <audio controls src={audioUrl} className="w-full" />
                </div>
              )}

              <button
                onClick={analyzeAudio}
                disabled={!audioBlob || isAnalyzing}
                className={`w-full py-4 px-6 rounded-xl font-semibold transition-all flex items-center justify-center gap-3 ${
                  !audioBlob || isAnalyzing
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                    : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg'
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <BarChart3 className="w-5 h-5" />
                    Analyze Threat Level
                  </>
                )}
              </button>
            </div>

            {/* Threat Analysis Results */}
            {threatLevel && (
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-400" />
                  Analysis Results
                </h2>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm text-gray-400">Threat Level</div>
                      <div className={`inline-block px-4 py-2 rounded-lg font-bold text-lg mt-1 ${getThreatColor(threatLevel.level)}`}>
                        {threatLevel.level}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-400">Threat Score</div>
                      <div className="text-3xl font-bold">{threatLevel.score}/10</div>
                    </div>
                  </div>

                  <div className="h-4 bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ${getThreatColor(threatLevel.level)}`}
                      style={{ width: `${threatLevel.score * 10}%` }}
                    />
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="text-sm text-gray-400 mb-1">Category</div>
                      <div className="text-lg">{threatLevel.category}</div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-400 mb-1">Transcript</div>
                      <div className="p-3 bg-slate-700/30 rounded-lg text-sm">
                        {threatLevel.transcript}
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-400 mb-1">AI Analysis</div>
                      <div className="p-3 bg-slate-700/30 rounded-lg text-sm">
                        {threatLevel.analysis}
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-400 mb-1">Recommendations</div>
                      <ul className="space-y-1">
                        {threatLevel.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <ChevronRight className="w-4 h-4 text-blue-400 mt-0.5" />
                            <span className="text-sm">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* History Panel */}
          <div className="lg:col-span-1">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700 sticky top-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Database className="w-5 h-5 text-purple-400" />
                Recent Analyses
              </h2>
              
              {analysisHistory.length === 0 ? (
                <div className="text-gray-500 text-center py-8">
                  No analysis history yet
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {analysisHistory.map((item, idx) => (
                    <div key={item.$id} className="p-3 bg-slate-700/30 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${getThreatColor(item.threatLevel)}`}>
                          {item.threatLevel}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(item.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-sm text-gray-300">Score: {item.threatScore}/10</div>
                      <div className="text-xs text-gray-400 mt-1">{item.category}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        Operator: {ROLES[item.role].name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Configuration Notice */}
        <div className="mt-8 p-4 bg-yellow-900/20 border border-yellow-700/50 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
            <div className="text-sm">
              <div className="font-semibold text-yellow-400 mb-1">Configuration Required</div>
              <div className="text-gray-300">
                To use this app in production:
                <ol className="mt-2 space-y-1 list-decimal list-inside">
                  <li>Replace APPWRITE_CONFIG with your Appwrite credentials</li>
                  <li>Replace STEPFUN_CONFIG with your Stepfun AI API credentials</li>
                  <li>Install Appwrite SDK: npm install appwrite</li>
                  <li>Implement actual Stepfun AI API calls for audio transcription and analysis</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ThreatAnalysisApp;