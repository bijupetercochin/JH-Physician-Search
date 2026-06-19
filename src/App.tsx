import React, { useState, useEffect } from 'react';
import { Stethoscope, LogIn, LogOut, FileSpreadsheet, ShieldCheck, Activity } from 'lucide-react';
import { InputSection } from './components/InputSection';
import { ProcessingStatus } from './components/ProcessingStatus';
import { ResultsTable } from './components/ResultsTable';
import { Chatbot } from './components/Chatbot';
import { extractPhysicianBatch } from './services/geminiService';
import { PhysicianData } from './types';
import { auth, signInWithGoogle, logout, logSearch, getSearchLogs } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import * as XLSX from 'xlsx';

import { SignIn } from './components/SignIn';
import { Dashboard } from './components/Dashboard';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [totalNames, setTotalNames] = useState(0);
  const [processedCount, setProcessedCount] = useState(0);
  const [results, setResults] = useState<PhysicianData[]>([]);
  const [showDashboard, setShowDashboard] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isProcessing && startTime) {
      interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isProcessing, startTime]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = async () => {
    await logout();
    setShowDashboard(false);
  };

  const handleProcess = async (names: string[], projectName: string) => {
    if (!user) {
      return;
    }

    setIsProcessing(true);
    setStartTime(Date.now());
    setElapsedTime(0);
    setTotalNames(names.length);
    setProcessedCount(0);
    setResults([]);
    setQuotaExceeded(false);

    // Initialize an array to hold results in order
    const orderedResults: (PhysicianData | null)[] = new Array(names.length).fill(null);

    const batchSize = 1;
    const batches: string[][] = [];
    for (let i = 0; i < names.length; i += batchSize) {
      batches.push(names.slice(i, i + batchSize));
    }

    let hasQuotaError = false;
    const concurrencyLimit = 5;
    for (let i = 0; i < batches.length; i += concurrencyLimit) {
      if (hasQuotaError) break;

      const currentBatches = batches.slice(i, i + concurrencyLimit);
      const startIndex = i;
      
      await Promise.all(currentBatches.map(async (batch, batchIdxInCurrent) => {
        const globalIdx = startIndex + batchIdxInCurrent;
        try {
          const batchResults = await extractPhysicianBatch(batch);
          
          // Store results at their original indices
          if (batchResults.length > 0) {
            orderedResults[globalIdx] = batchResults[0];
          }
          
          setProcessedCount((prev) => prev + 1);
          // Update results state with all currently available results, in order
          setResults(() => orderedResults.filter((r): r is PhysicianData => r !== null));
        } catch (err) {
          if (err instanceof Error && err.message === 'QUOTA_EXCEEDED') {
            hasQuotaError = true;
            setQuotaExceeded(true);
            setIsProcessing(false);
          }
        }
      }));
    }

    // Log the search after completion
    const finalResults = orderedResults.filter((r): r is PhysicianData => r !== null);
    const verifiedCount = finalResults.filter(r => r.emailStatus === 'direct').length;
    const totalEmailsCount = finalResults.filter(r => r.emailStatus !== 'none').length;
    const npiCount = finalResults.filter(r => r.npi && r.npi.trim() !== '').length;
    
    await logSearch({
      recordsSearched: names.length,
      userEmail: user.email || 'unknown',
      verifiedEmailsFound: verifiedCount,
      totalEmailsFound: totalEmailsCount,
      npiFound: npiCount,
      projectName: projectName
    });

    setIsProcessing(false);
  };

  const isAdmin = user?.email === 'biju.petercochin@gmail.com';

  const handleClear = () => {
    setTotalNames(0);
    setProcessedCount(0);
    setResults([]);
    setStartTime(null);
    setElapsedTime(0);
    setQuotaExceeded(false);
  };

  return (
    <AnimatePresence mode="wait">
      {!user ? (
        <motion.div
          key="signin"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <SignIn onLogin={handleLogin} />
        </motion.div>
      ) : (
        <motion.div
          key="app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="min-h-screen bg-gradient-to-br from-sky-50 to-sky-200 text-slate-900 font-sans flex flex-col"
        >
          {/* Header */}
          <header className="bg-white/80 backdrop-blur-md border-b border-sky-100 sticky top-0 z-40 shadow-sm">
            <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-sm">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight">Physician Info Extractor</h1>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">AI-Powered Research Engine</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                {isAdmin && (
                  <div className="flex items-center gap-2 pr-4 border-r border-sky-100">
                    <button 
                      onClick={() => setShowDashboard(true)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-all shadow-sm active:scale-95"
                    >
                      <Activity className="w-4 h-4" />
                      <span>Dashboard</span>
                    </button>
                  </div>
                )}
                
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:block">
                    <div className="flex items-center gap-2 justify-end">
                      {isAdmin && (
                        <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-700 text-[8px] font-black uppercase rounded tracking-widest border border-indigo-200">
                          Admin
                        </span>
                      )}
                      <p className="text-xs font-bold text-slate-900">{user.displayName}</p>
                    </div>
                    <p className="text-[10px] text-slate-500">{user.email}</p>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-all"
                    title="Logout"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center gap-3 ml-2 border-l border-sky-100 pl-4">
                  <span className="text-xl font-black text-indigo-600 tracking-tighter">
                    Hitech Digital Solutions
                  </span>
                </div>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            {quotaExceeded && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-200 p-6 rounded-2xl flex flex-col items-center text-center gap-3 shadow-sm"
              >
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-600">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-red-900">Search Quota Exceeded</h3>
                  <p className="text-sm text-red-600 font-medium max-w-lg">
                    You have reached the free tier limits for the AI extraction engine today. 
                    The remaining searches have been paused. Please try again tomorrow or contact the administrator.
                  </p>
                </div>
                <button 
                  onClick={() => setQuotaExceeded(false)}
                  className="mt-2 px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-all shadow-md active:scale-95"
                >
                  Dismiss Message
                </button>
              </motion.div>
            )}

            <InputSection onProcess={handleProcess} onClear={handleClear} isProcessing={isProcessing} />
            
            {(isProcessing || totalNames > 0) && (
              <ProcessingStatus 
                total={totalNames} 
                processed={processedCount} 
                isComplete={!isProcessing && processedCount === totalNames} 
                elapsedTime={elapsedTime}
              />
            )}

            {results.length > 0 && (
              <ResultsTable data={results} />
            )}
          </main>

          {/* Footer */}
          <footer className="w-full py-6 text-center mt-auto">
            <p className="text-xs text-slate-600 font-medium">
              Developed and Maintained by Biju Peter | Hitech Digital Solutions
            </p>
          </footer>

          {/* Chatbot */}
          <Chatbot contextData={results} />

          {/* Dashboard Modal */}
          {showDashboard && isAdmin && (
            <Dashboard onClose={() => setShowDashboard(false)} isAdmin={isAdmin} />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}



