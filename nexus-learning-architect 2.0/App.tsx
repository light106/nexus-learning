import React, { useState, useEffect } from 'react';
import InputForm from './components/InputForm';
import RoadmapTimeline from './components/RoadmapTimeline';
import RoadmapStats from './components/RoadmapStats';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import { generateRoadmap } from './services/geminiService';
import { RoadmapData, RoadmapRequest } from './types';
import { BrainCircuit, Github, Download, LogOut, User as UserIcon, Loader2, Share2, FileDown, Check, Link as LinkIcon } from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const App: React.FC = () => {
  const { user, logout, isLoading: authLoading } = useAuth();
  const [roadmapData, setRoadmapData] = useState<RoadmapData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  
  // State for sharing
  const [currentRequest, setCurrentRequest] = useState<RoadmapRequest | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Parse URL params for shared links
    const params = new URLSearchParams(window.location.search);
    const topicsParam = params.get('topics');
    if (topicsParam) {
      const request: RoadmapRequest = {
        topics: topicsParam.split(',').map(t => t.trim()),
        experienceLevel: params.get('experience') || 'Intermediate',
        startDate: params.get('startDate') || '2026-01-01',
        endDate: params.get('endDate') || '2026-12-31',
        hoursPerWeek: parseInt(params.get('hours') || '10'),
      };
      setCurrentRequest(request);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult: any) => {
        setDeferredPrompt(null);
      });
    }
  };

  const handleGenerate = async (topics: string[], experience: string, startDate: string, endDate: string, hoursPerWeek: number) => {
    setIsLoading(true);
    setError(null);
    setRoadmapData(null);
    // Update current request state for sharing purposes
    setCurrentRequest({
      topics,
      experienceLevel: experience,
      startDate,
      endDate,
      hoursPerWeek
    });

    try {
      const data = await generateRoadmap(
        topics,
        startDate,
        endDate,
        experience,
        hoursPerWeek
      );
      setRoadmapData(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred. Please check your network and API Key.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleHomeClick = () => {
    setRoadmapData(null);
    setError(null);
    setCurrentRequest(null);
    // Clear URL params without reload
    window.history.pushState({}, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShare = () => {
    if (!currentRequest) return;
    
    const params = new URLSearchParams();
    params.set('topics', currentRequest.topics.join(','));
    params.set('experience', currentRequest.experienceLevel);
    params.set('startDate', currentRequest.startDate);
    params.set('endDate', currentRequest.endDate);
    params.set('hours', currentRequest.hoursPerWeek.toString());
    
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    
    navigator.clipboard.writeText(url).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const handleDownloadPDF = async () => {
    const element = document.getElementById('roadmap-content');
    if (!element) return;
    
    setIsDownloading(true);
    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      
      const ratio = pdfWidth / imgWidth;
      const imgHeightScaled = imgHeight * ratio;
      
      const pdfCustom = new jsPDF('p', 'mm', [pdfWidth, Math.max(pdfHeight, imgHeightScaled + 20)]);
      
      pdfCustom.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeightScaled);
      pdfCustom.save(`Nexus-Roadmap-${new Date().toISOString().split('T')[0]}.pdf`);
      
    } catch (err) {
      console.error('PDF generation failed', err);
      setError('Failed to generate PDF. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const Footer = () => (
    <footer className="border-t border-blue-100 bg-white py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 text-center space-y-3">
        <p className="text-slate-600 font-medium text-sm md:text-base">
          Developed by{' '}
          <a 
            href="https://shadmansakib.onrender.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-slate-900 font-bold hover:text-blue-600 transition-colors"
          >
            Engr. Shadman Sakib
          </a>
        </p>
        <p className="text-slate-500 text-xs md:text-sm">
          Programmer, EMIS cell,{' '}
          <a 
            href="https://www.dshe.gov.bd/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 underline decoration-blue-200 hover:decoration-blue-600 underline-offset-2 transition-colors"
          >
            DSHE
          </a>
        </p>
      </div>
    </footer>
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  // Auth Layout (Login/Register)
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden">
        <nav className="border-b border-blue-100 bg-white/90 backdrop-blur-md sticky top-0 z-50 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-8 h-8 text-blue-600" />
                <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-cyan-600">
                  Nexus Learning
                </span>
              </div>
            </div>
          </div>
        </nav>
        <main className="flex-grow flex items-center justify-center p-4">
          <div className="w-full">
            <div className="text-center mb-8">
              <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 mb-4 tracking-tight">
                Master the Future
              </h1>
              <p className="text-slate-600 max-w-xl mx-auto text-justify px-2">
                Join Nexus Learning Architect to build personalized, AI-driven curricula for advanced technologies.
              </p>
            </div>
            {isRegistering ? (
              <RegisterPage onSwitchToLogin={() => setIsRegistering(false)} />
            ) : (
              <LoginPage onSwitchToRegister={() => setIsRegistering(true)} />
            )}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Main App Layout (Authenticated)
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden">
      {/* Navigation / Header */}
      <nav className="border-b border-blue-100 bg-white/90 backdrop-blur-md sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            {/* Home Button / Logo */}
            <button 
              onClick={handleHomeClick}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity focus:outline-none"
              aria-label="Go to Home"
            >
              <BrainCircuit className="w-8 h-8 text-blue-600" />
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-cyan-600">
                Nexus Learning
              </span>
            </button>

            <div className="flex items-center gap-4">
              {deferredPrompt && (
                <button
                  onClick={handleInstallClick}
                  className="hidden sm:flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  Install App
                </button>
              )}
              
               <a 
                 href="https://github.com" 
                 target="_blank" 
                 rel="noopener noreferrer"
                 className="text-slate-500 hover:text-slate-900 transition-colors p-1"
               >
                 <Github className="w-5 h-5" />
               </a>

              <div className="flex items-center gap-3 pl-3 sm:pl-6 border-l border-slate-200">
                <div className="hidden md:flex flex-col items-end mr-1">
                  <span className="text-sm font-semibold text-slate-900">{user.name}</span>
                  <span className="text-xs text-slate-500">{user.email}</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold border border-blue-200">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <button
                  onClick={logout}
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        
        {/* Header Text - Only show on Home */}
        {!roadmapData && !isLoading && (
          <div className="text-center mb-10 md:mb-16 animate-fade-in-up">
            <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 tracking-tight leading-tight">
              Master the Future of Tech
            </h1>
            <p className="text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed px-2">
              Generate a personalized, AI-driven curriculum for your custom timeline covering 
              <strong> Cybersecurity, Generative AI, Digital Transformation, Nexus Tech</strong>, and more. 
              Structured learning, tailored to your pace.
            </p>
          </div>
        )}

        {/* Input Form */}
        {!roadmapData && (
          <div className="flex justify-center mb-12">
            <InputForm 
              onSubmit={handleGenerate} 
              isLoading={isLoading} 
              initialValues={currentRequest || undefined}
            />
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg text-center mb-8 shadow-sm">
            {error}
          </div>
        )}

        {/* Roadmap Display */}
        {roadmapData && (
          <div className="animate-fade-in-up space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-blue-100 pb-6 gap-6">
               <div className="w-full">
                  <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-3">Personalized Learning Protocol</h2>
                  <p className="text-slate-600 max-w-4xl leading-relaxed text-justify">
                    {roadmapData.summary}
                  </p>
               </div>
               
               {/* Action Buttons */}
               <div className="flex flex-wrap gap-3 w-full md:w-auto">
                 <button
                   onClick={handleShare}
                   className="flex items-center justify-center gap-2 bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 px-4 py-2.5 rounded-lg transition-colors shadow-sm text-sm font-medium"
                 >
                   {isCopied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                   {isCopied ? 'Copied!' : 'Share Link'}
                 </button>

                 <button
                   onClick={handleDownloadPDF}
                   disabled={isDownloading}
                   className="flex items-center justify-center gap-2 bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 px-4 py-2.5 rounded-lg transition-colors shadow-sm text-sm font-medium disabled:opacity-50"
                 >
                   {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
                   {isDownloading ? 'Saving...' : 'Save PDF'}
                 </button>

                 <button 
                  onClick={handleHomeClick}
                  className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg transition-colors shadow-sm text-sm font-medium"
                 >
                   Generate New
                 </button>
               </div>
            </div>
            
            {/* ID for PDF capture */}
            <div id="roadmap-content" className="bg-slate-50 p-4 md:p-6 -m-2 md:-m-4 rounded-xl">
              <RoadmapStats items={roadmapData.items} totalHours={roadmapData.totalHours} />
              
              <div className="mt-8 md:mt-12">
                <h3 className="text-xl md:text-2xl font-bold text-slate-900 mb-8 pl-4 border-l-4 border-blue-600">
                  Curriculum Timeline
                </h3>
                <RoadmapTimeline items={roadmapData.items} />
              </div>
            </div>

          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default App;