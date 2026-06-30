import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, Hexagon, ArrowRight, AlertCircle } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('psm@betopia.io');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Demo convenience login helper
  const handleQuickLogin = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#090d16] text-white overflow-hidden px-4">
      {/* Background Glowing Orbs */}
      <div className="absolute inset-0 z-0">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
      </div>

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md glass-panel p-8 rounded-2xl border border-white/10 shadow-2xl transition-all duration-300">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative w-14 h-14 flex items-center justify-center bg-primary/10 border border-primary/30 rounded-xl text-primary mb-3">
            <Hexagon className="w-10 h-10 stroke-[1.5]" />
            <span className="absolute font-bold text-lg">B</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-1.5">
            Betopia<span className="text-primary font-light">Limited</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider font-semibold">Partner Portal</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-xs text-red-400 mb-6">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              required
              className="w-full pl-11 pr-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-sm text-gray-200 placeholder-gray-500 transition-all duration-200"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              className="w-full pl-11 pr-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-sm text-gray-200 placeholder-gray-500 transition-all duration-200"
            />
          </div>

          <div className="flex items-center justify-between text-xs text-gray-400 pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" className="accent-primary rounded" defaultChecked />
              <span>Remember me</span>
            </label>
            <a href="#" className="hover:text-primary transition-colors duration-150">Forgot password?</a>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-[#00d8e6] hover:to-[#0088ff] text-gray-950 font-bold rounded-xl shadow-lg shadow-primary/20 cursor-pointer active:scale-[0.98] transition-all duration-150 mt-6 disabled:opacity-50"
          >
            <span>{loading ? 'Signing In...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="mt-8 pt-6 border-t border-gray-800/60">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold text-center mb-3">Quick Demo Access</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleQuickLogin('psm@betopia.io')}
              className="px-2 py-1.5 bg-gray-900 hover:bg-gray-800 border border-gray-800/80 rounded-lg text-[10px] font-semibold text-gray-300 cursor-pointer transition-colors duration-150"
            >
              PSM Manager
            </button>
            <button
              onClick={() => handleQuickLogin('partner@betopia.io')}
              className="px-2 py-1.5 bg-gray-900 hover:bg-gray-800 border border-gray-800/80 rounded-lg text-[10px] font-semibold text-gray-300 cursor-pointer transition-colors duration-150"
            >
              Partner Agent
            </button>
            <button
              onClick={() => handleQuickLogin('client@betopia.io')}
              className="px-2 py-1.5 bg-gray-900 hover:bg-gray-800 border border-gray-800/80 rounded-lg text-[10px] font-semibold text-gray-300 cursor-pointer transition-colors duration-150"
            >
              Client Portal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
