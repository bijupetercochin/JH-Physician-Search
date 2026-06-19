import React from 'react';
import { LogIn, ShieldCheck, Stethoscope, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

interface SignInProps {
  onLogin: () => void;
}

export function SignIn({ onLogin }: SignInProps) {
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-slate-950">
      {/* Branding on Top Right */}
      <div className="absolute top-8 right-8 z-20">
        <span className="text-xl font-black text-white tracking-tighter opacity-80">
          Hitech Digital Solutions
        </span>
      </div>

      {/* Background Decorative Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-sky-600/20 rounded-full blur-[120px] animate-pulse delay-700" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-md px-6 relative z-10"
      >
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-[2.5rem] shadow-2xl space-y-8">
          {/* Logo Section */}
          <div className="text-center space-y-4">
            <motion.div 
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="w-20 h-20 bg-gradient-to-tr from-indigo-600 to-sky-500 rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-indigo-500/20"
            >
              <Stethoscope className="w-10 h-10 text-white" />
            </motion.div>
            <div className="space-y-1">
              <h1 className="text-3xl font-bold text-white tracking-tight">Welcome Back</h1>
              <p className="text-slate-400 text-sm font-medium">Physician Info Extractor</p>
            </div>
          </div>

          {/* Features/Info */}
          <div className="space-y-4">
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
              <div className="p-2 bg-indigo-500/10 rounded-lg">
                <ShieldCheck className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-200">Secure Access</h3>
                <p className="text-xs text-slate-400 mt-0.5">Your search history and data are protected with enterprise-grade security.</p>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="space-y-4">
            <button 
              onClick={onLogin}
              className="group w-full flex items-center justify-between px-6 py-4 bg-white text-slate-950 rounded-2xl font-bold hover:bg-slate-100 transition-all shadow-xl active:scale-[0.98]"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center group-hover:bg-white transition-colors">
                  <img 
                    src="https://www.google.com/favicon.ico" 
                    alt="Google" 
                    className="w-4 h-4"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <span>Sign in with Google</span>
              </div>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            
            <p className="text-[10px] text-center text-slate-500 uppercase tracking-widest font-semibold">
              Powered by Hitech Digital Solutions
            </p>
          </div>
        </div>

        {/* Footer Info */}
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-center mt-8 text-slate-500 text-xs"
        >
          Developed and maintained by Biju Peter | Hitech Digital Solutions
        </motion.p>
      </motion.div>
    </div>
  );
}
