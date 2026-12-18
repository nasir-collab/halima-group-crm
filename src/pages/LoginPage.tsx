import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEMO_USERS, ROLE_META } from '@/data/demoAccounts';
import { useAppStore } from '@/store/useAppStore';
import { Modal } from '@/components/ui/Primitives';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Globe, Sparkles, MapPin, Building2, Smartphone } from 'lucide-react';
import Swal from 'sweetalert2';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, language, setLanguage } = useAppStore();
  const [email, setEmail] = useState('admin@halimagroup.com');
  const [password, setPassword] = useState('HalimaDemo@2026');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [selectedDemoId, setSelectedDemoId] = useState(DEMO_USERS[0].id);

  // Forgot password + 6-digit OTP simulation
  const [otpOpen, setOtpOpen] = useState(false);
  const [otpStep, setOtpStep] = useState<'email' | 'otp' | 'reset'>('email');
  const [resetEmail, setResetEmail] = useState('admin@halimagroup.com');
  const [otpCode, setOtpCode] = useState('');
  const [newPass, setNewPass] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = DEMO_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) || DEMO_USERS[0];
    login(user);
    const target = ROLE_META[user.role].defaultRoute;
    navigate(target);
  };

  const handleQuickRoleLogin = (userId: string) => {
    const user = DEMO_USERS.find((u) => u.id === userId) || DEMO_USERS[0];
    setSelectedDemoId(user.id);
    setEmail(user.email);
    login(user);
    navigate(ROLE_META[user.role].defaultRoute);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F6FA]">
      {/* Left Branded Red Hero Panel */}
      <div className="lg:w-[48%] bg-gradient-to-br from-[#ED1C24] via-[#C4141B] to-[#8B0E14] text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-white/5 blur-2xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-black/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="bg-white rounded-2xl px-5 py-3 shadow-xl border border-white/60 inline-flex items-center">
            <img
              src="/assets/brand/halima-logo-original.png"
              alt="Halima Group"
              className="h-12 sm:h-14 w-auto object-contain"
            />
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-widest bg-white/15 px-3 py-1.5 rounded-full border border-white/20">
            Bangladesh Distribution ERP
          </span>
        </div>

        <div className="relative z-10 my-10 space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-white/80 mb-2">
              {language === 'bn' ? 'হালিমা গ্রুপ এন্টারপ্রাইজ সিআরএম' : 'Enterprise CRM & Distribution Platform'}
            </p>
            <h1 className="text-3xl lg:text-4xl font-extrabold leading-tight">
              {language === 'bn'
                ? 'স্মার্ট ডিস্ট্রিবিউশন ও ডিলার ম্যানেজমেন্ট সিস্টেম'
                : 'Unifying Nationwide Distribution, Sales & WhatsApp Fan Club'}
            </h1>
            <p className="text-sm text-white/85 mt-3 max-w-lg leading-relaxed">
              Manage 8 divisions, 100+ distributors, 1,500+ retailers, FIFO batch inventory, BDT financial ledgers,
              fleet deliveries, and automated WhatsApp Fan Club loyalty from one connected platform.
            </p>
          </div>

          {/* Product & Network Showcase Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/15">
              <Building2 className="w-5 h-5 mb-2 text-white" />
              <p className="text-lg font-extrabold">64/30</p>
              <p className="text-[11px] text-white/80">District Coverage & 50 Territories</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/15">
              <Smartphone className="w-5 h-5 mb-2 text-white" />
              <p className="text-lg font-extrabold">200+ SKUs</p>
              <p className="text-[11px] text-white/80">Chargers, Power Banks, LED & Mobiles</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/15">
              <MapPin className="w-5 h-5 mb-2 text-white" />
              <p className="text-lg font-extrabold">10,000+</p>
              <p className="text-[11px] text-white/80">WhatsApp Fan Club Members</p>
            </div>
          </div>

          {/* Distribution Hierarchy Illustration */}
          <div className="bg-black/20 rounded-xl p-4 border border-white/15">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/75 mb-2.5">
              Connected Bangladesh Channel Flow
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-2.5 py-1 rounded-md bg-white text-[#ED1C24]">Halima Group HQ</span>
              <span>→</span>
              <span className="px-2.5 py-1 rounded-md bg-white/15">5 Central Depots</span>
              <span>→</span>
              <span className="px-2.5 py-1 rounded-md bg-white/15">100 Distributors</span>
              <span>→</span>
              <span className="px-2.5 py-1 rounded-md bg-white/15">1,500 Retailers</span>
              <span>→</span>
              <span className="px-2.5 py-1 rounded-md bg-[#25D366] text-white">WhatsApp Fan Club</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-white/75 border-t border-white/15 pt-4">
          <span>Halima Siraj Tower, Cumilla-3500, Bangladesh</span>
          <span>https://halimagroup.com</span>
        </div>
      </div>

      {/* Right Login & One-Click Role Selector */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#172033]">Sign in to Enterprise CRM</h2>
              <p className="text-xs text-slate-500 mt-0.5">Interactive Client Presentation Prototype (12-hr Demo Session)</p>
            </div>
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Globe className="w-3.5 h-3.5 text-brand" />
              {language === 'en' ? 'English' : 'বাংলা'}
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                  placeholder="admin@halimagroup.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-slate-300 text-brand focus:ring-brand"
                />
                Remember me (12h demo session)
              </label>
              <button
                type="button"
                onClick={() => {
                  setOtpStep('email');
                  setOtpOpen(true);
                }}
                className="font-semibold text-brand hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-sm shadow-brand/30 transition-colors"
            >
              Sign In to Portal
            </button>
          </form>

          {/* One-Click Demo Role Switcher */}
          <div className="border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#172033]">
                <Sparkles className="w-3.5 h-3.5 text-brand" /> One-Click Demo Accounts (All 14 Roles)
              </span>
              <span className="text-[11px] text-slate-400">Click any role to enter</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto pr-1">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleQuickRoleLogin(u.id)}
                  className={`text-left px-2.5 py-2 rounded-lg border text-xs transition-all ${
                    selectedDemoId === u.id
                      ? 'border-brand bg-brand-light text-brand-dark'
                      : 'border-slate-200 hover:border-brand/50 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="font-bold truncate">{ROLE_META[u.role].label}</div>
                  <div className="text-[10px] text-slate-500 truncate">{u.name}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="text-center text-[11px] text-slate-400 pt-1">
            © {new Date().getFullYear()} Halima Group Bangladesh. Demo Prototype — Mock IndexedDB Layer.
          </div>
        </div>
      </div>

      {/* Simulated 6-Digit OTP Password Reset */}
      <Modal
        open={otpOpen}
        onClose={() => setOtpOpen(false)}
        title="Password Reset (6-Digit OTP Simulation)"
        subtitle="Simulated authentication flow — no external email or SMS is dispatched"
        maxWidth="max-w-md"
      >
        {otpStep === 'email' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600">Enter your registered Halima Group email to receive a simulated 6-digit OTP.</p>
            <input
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <button
              onClick={() => {
                setOtpCode('482910');
                setOtpStep('otp');
              }}
              className="w-full py-2 rounded-lg bg-brand text-white text-xs font-bold"
            >
              Send Simulated OTP
            </button>
          </div>
        )}
        {otpStep === 'otp' && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              Simulated OTP Code: <strong className="font-mono">482910</strong>
            </div>
            <input
              type="text"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="w-full px-3 py-2 text-sm font-mono tracking-widest border border-slate-200 rounded-lg text-center"
            />
            <button
              onClick={() => {
                if (otpCode.length === 6) setOtpStep('reset');
              }}
              className="w-full py-2 rounded-lg bg-brand text-white text-xs font-bold"
            >
              Verify OTP
            </button>
          </div>
        )}
        {otpStep === 'reset' && (
          <div className="space-y-4">
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Enter new demo password"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <button
              onClick={() => {
                setOtpOpen(false);
                Swal.fire('Password Reset (Demo)', 'Demo password updated for current session.', 'success');
              }}
              className="w-full py-2 rounded-lg bg-brand text-white text-xs font-bold"
            >
              Update Password
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
