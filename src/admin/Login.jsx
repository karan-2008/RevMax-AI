import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const Login = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    // Rotating background images for visual engagement
    const bgImages = [
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
        'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
        'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
    ];

    // Rotate background images
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentImageIndex((prev) => (prev + 1) % bgImages.length);
        }, 6000);
        return () => clearInterval(interval);
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Validate against admin_users table
            const { data: adminUser, error: fetchError } = await supabase
                .from('admin_users')
                .select('*')
                .eq('email', email.toLowerCase())
                .single();

            if (fetchError || !adminUser) {
                setError('Access denied. You are not authorized to access this panel.');
                setLoading(false);
                return;
            }

            // Verify password using pgcrypto
            const { data: passwordCheck, error: passError } = await supabase.rpc('verify_admin_password', {
                user_email: email.toLowerCase(),
                user_password: password
            });

            if (passError || !passwordCheck) {
                setError('Invalid email or password.');
                setLoading(false);
                return;
            }

            // Update last login
            await supabase
                .from('admin_users')
                .update({ last_login: new Date().toISOString() })
                .eq('email', email.toLowerCase());

            // Store auth in localStorage
            localStorage.setItem('adminAuth', JSON.stringify({
                id: adminUser.id,
                email: adminUser.email,
                name: adminUser.name,
                role: adminUser.role,
                isAdmin: true,
                loginTime: Date.now()
            }));

            navigate('/admin');
        } catch (err) {
            console.error('Login error:', err);
            setError('An error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const features = [
        { icon: 'auto_awesome', label: 'AI-Powered Pricing', desc: 'Dynamic rates that adapt to demand' },
        { icon: 'analytics', label: 'Real-time Analytics', desc: 'Live performance dashboards' },
        { icon: 'trending_up', label: 'Revenue Growth', desc: 'Maximize your earnings' },
    ];

    return (
        <div className="bg-[#0a0f14] font-sans text-white overflow-hidden min-h-screen w-full flex">
            {/* Left Panel - Hero Image with Enhanced Animations */}
            <div className="hidden lg:flex lg:w-[55%] relative h-screen flex-col justify-between p-10 overflow-hidden">
                {/* Animated Background Images */}
                {bgImages.map((img, idx) => (
                    <div
                        key={idx}
                        className={`absolute inset-0 z-0 transition-opacity duration-1000 ${idx === currentImageIndex ? 'opacity-100' : 'opacity-0'}`}
                    >
                        <div
                            className="absolute inset-0 bg-cover bg-center scale-105 animate-slow-zoom"
                            style={{ backgroundImage: `url('${img}')` }}
                        />
                    </div>
                ))}

                {/* Gradient Overlays */}
                <div className="absolute inset-0 z-[1] bg-gradient-to-br from-[#0d7ff2]/60 via-[#0a0f14]/70 to-purple-900/50" />
                <div className="absolute inset-0 z-[1] bg-gradient-to-t from-[#0a0f14] via-transparent to-transparent opacity-95" />
                <div className="absolute inset-0 z-[1] bg-gradient-to-r from-transparent to-[#0a0f14]/50" />

                {/* Animated Floating Orbs */}
                <div className="absolute top-10 left-10 w-80 h-80 bg-[#0d7ff2]/30 rounded-full blur-[100px] animate-float" />
                <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/25 rounded-full blur-[100px] animate-float-delayed" />
                <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-teal-500/20 rounded-full blur-[80px] animate-float-slow" />

                {/* Content Overlay */}
                <div className="relative z-10">
                    <div className="mb-6">
                        <img
                            src="/logo.png"
                            alt="RevMax AI"
                            className="h-24 w-auto object-contain drop-shadow-2xl"
                        />
                    </div>
                </div>

                <div className="relative z-10 max-w-xl">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 mb-6">
                        <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                        <span className="text-white/80 text-sm font-medium">AI Engine Active</span>
                    </div>

                    <h2 className="text-5xl xl:text-6xl font-black text-white leading-[1.1] mb-6 tracking-tight">
                        Intelligent
                        <span className="block bg-gradient-to-r from-[#0d7ff2] via-purple-400 to-teal-400 bg-clip-text text-transparent animate-gradient">
                            Revenue
                        </span>
                        <span className="block">Management</span>
                    </h2>
                    <p className="text-white/60 text-lg leading-relaxed max-w-md">
                        Harness AI to optimize pricing, forecast demand, and maximize your hotel's revenue potential.
                    </p>

                    {/* Feature Cards */}
                    <div className="grid gap-3 mt-8">
                        {features.map((feature, idx) => (
                            <div
                                key={idx}
                                className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 transition-all group"
                            >
                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0d7ff2] to-purple-500 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined text-white">{feature.icon}</span>
                                </div>
                                <div>
                                    <h4 className="text-white font-bold">{feature.label}</h4>
                                    <p className="text-white/50 text-sm">{feature.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="relative z-10">
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <span className="size-2.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-white/60 text-sm font-medium">System Online</span>
                        </div>
                        <div className="h-4 w-px bg-white/20" />
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-white/40 text-lg">verified_user</span>
                            <span className="text-white/60 text-sm">Enterprise Security</span>
                        </div>
                        <div className="h-4 w-px bg-white/20" />
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-white/40 text-lg">speed</span>
                            <span className="text-white/60 text-sm">99.9% Uptime</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Panel - Login Form */}
            <div className="w-full lg:w-[45%] flex items-center justify-center p-6 lg:p-12 relative bg-[#0a0f14]">
                {/* Subtle Background Effects */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-40 -right-40 w-96 h-96 bg-[#0d7ff2]/5 rounded-full blur-3xl" />
                    <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
                    {/* Grid pattern */}
                    <div className="absolute inset-0 opacity-[0.02]" style={{
                        backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)',
                        backgroundSize: '30px 30px'
                    }} />
                </div>

                <div className="w-full max-w-md relative z-10">
                    {/* Mobile Logo */}
                    <div className="lg:hidden flex items-center justify-center mb-10">
                        <img src="/logo.png" alt="RevMax AI" className="h-16 w-auto object-contain drop-shadow-xl" />
                    </div>

                    {/* Login Header */}
                    <div className="text-center mb-10">
                        <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-[#0d7ff2] via-blue-500 to-purple-600 mb-6 shadow-2xl shadow-[#0d7ff2]/40">
                            <span className="material-symbols-outlined text-white text-4xl">shield_person</span>
                            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-500 rounded-full border-4 border-[#0a0f14] flex items-center justify-center">
                                <span className="material-symbols-outlined text-white text-xs">check</span>
                            </div>
                        </div>
                        <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3 tracking-tight">Welcome Back</h2>
                        <p className="text-slate-500 text-lg">
                            Sign in to access your dashboard
                        </p>
                    </div>

                    {/* Login Form */}
                    <form onSubmit={handleLogin} className="space-y-5">
                        {error && (
                            <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 animate-shake backdrop-blur-sm">
                                <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center shrink-0">
                                    <span className="material-symbols-outlined">error</span>
                                </div>
                                <span className="text-sm font-medium">{error}</span>
                            </div>
                        )}

                        {/* Email Input */}
                        <div className="space-y-2">
                            <label className="block text-sm font-semibold text-slate-300">Email Address</label>
                            <div className="relative group">
                                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-[#0d7ff2] transition-colors">
                                    mail
                                </span>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="admin@revmax.ai"
                                    className="w-full bg-slate-900/80 border-2 border-slate-800 focus:border-[#0d7ff2] focus:ring-4 focus:ring-[#0d7ff2]/20 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-600 outline-none transition-all"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div className="space-y-2">
                            <label className="block text-sm font-semibold text-slate-300">Password</label>
                            <div className="relative group">
                                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-[#0d7ff2] transition-colors">
                                    lock
                                </span>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    className="w-full bg-slate-900/80 border-2 border-slate-800 focus:border-[#0d7ff2] focus:ring-4 focus:ring-[#0d7ff2]/20 rounded-xl py-4 pl-12 pr-14 text-white placeholder-slate-600 outline-none transition-all"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-white transition-colors p-1"
                                >
                                    <span className="material-symbols-outlined text-xl">
                                        {showPassword ? 'visibility_off' : 'visibility'}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading || !email || !password}
                            className="group relative w-full flex items-center justify-center gap-3 py-4 rounded-xl bg-gradient-to-r from-[#0d7ff2] via-blue-500 to-purple-600 hover:from-blue-600 hover:via-[#0d7ff2] hover:to-blue-600 text-white font-bold text-lg shadow-2xl shadow-[#0d7ff2]/40 hover:shadow-[#0d7ff2]/60 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 overflow-hidden"
                        >
                            <span className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/25 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                            {loading ? (
                                <>
                                    <span className="material-symbols-outlined animate-spin">progress_activity</span>
                                    <span>Authenticating...</span>
                                </>
                            ) : (
                                <>
                                    <span>Sign In</span>
                                    <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                                </>
                            )}
                        </button>
                    </form>

                    {/* Footer Links */}
                    <div className="mt-10 text-center">
                        <Link to="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-[#0d7ff2] transition-colors text-sm font-medium group">
                            <span className="material-symbols-outlined text-lg group-hover:-translate-x-1 transition-transform">arrow_back</span>
                            Back to Main Website
                        </Link>
                    </div>

                    {/* Security Info */}
                    <div className="mt-10 flex items-center justify-center gap-6 text-slate-600 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-sm">verified_user</span>
                            <span>Secure Login</span>
                        </div>
                        <div className="h-4 w-px bg-slate-800" />
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-sm">lock</span>
                            <span>SSL Encrypted</span>
                        </div>
                        <div className="h-4 w-px bg-slate-800" />
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-sm">fingerprint</span>
                            <span>2FA Ready</span>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    20%, 60% { transform: translateX(-5px); }
                    40%, 80% { transform: translateX(5px); }
                }
                .animate-shake {
                    animation: shake 0.5s ease-in-out;
                }
                @keyframes float {
                    0%, 100% { transform: translateY(0px) scale(1); }
                    50% { transform: translateY(-30px) scale(1.05); }
                }
                .animate-float {
                    animation: float 8s ease-in-out infinite;
                }
                .animate-float-delayed {
                    animation: float 10s ease-in-out infinite 2s;
                }
                .animate-float-slow {
                    animation: float 12s ease-in-out infinite 4s;
                }
                @keyframes slow-zoom {
                    0% { transform: scale(1.05); }
                    100% { transform: scale(1.15); }
                }
                .animate-slow-zoom {
                    animation: slow-zoom 20s ease-out forwards;
                }
                @keyframes gradient {
                    0%, 100% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                }
                .animate-gradient {
                    background-size: 200% 200%;
                    animation: gradient 4s ease infinite;
                }
            `}</style>
        </div>
    );
};

export default Login;
