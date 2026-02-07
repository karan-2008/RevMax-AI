import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const CustomerAuth = () => {
    const navigate = useNavigate();
    const [mode, setMode] = useState('login'); // 'login', 'signup', 'verify', 'forgot'
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        name: '',
        phone: ''
    });

    const [showPassword, setShowPassword] = useState(false);

    // Check if user is already logged in
    useEffect(() => {
        const checkUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                navigate('/');
            }
        };
        checkUser();
    }, [navigate]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setMessage({ type: '', text: '' });
    };

    const handleSignUp = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        if (formData.password !== formData.confirmPassword) {
            setMessage({ type: 'error', text: 'Passwords do not match' });
            setLoading(false);
            return;
        }

        if (formData.password.length < 6) {
            setMessage({ type: 'error', text: 'Password must be at least 6 characters' });
            setLoading(false);
            return;
        }

        try {
            const { data, error } = await supabase.auth.signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    data: {
                        name: formData.name,
                        phone: formData.phone
                    },
                    emailRedirectTo: `${window.location.origin}/auth?verified=true`
                }
            });

            if (error) {
                setMessage({ type: 'error', text: error.message });
            } else if (data.user) {
                // Create profile entry
                await supabase.from('profiles').upsert({
                    id: data.user.id,
                    email: formData.email,
                    name: formData.name,
                    phone: formData.phone
                });

                setMode('verify');
                setMessage({
                    type: 'success',
                    text: 'Account created! Please check your email to verify your account.'
                });
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'An error occurred. Please try again.' });
        }

        setLoading(false);
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email: formData.email,
                password: formData.password
            });

            if (error) {
                if (error.message.includes('Email not confirmed')) {
                    setMessage({ type: 'error', text: 'Please verify your email before logging in. Check your inbox.' });
                } else {
                    setMessage({ type: 'error', text: error.message });
                }
            } else if (data.user) {
                setMessage({ type: 'success', text: 'Login successful!' });
                setTimeout(() => navigate('/'), 1000);
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'An error occurred. Please try again.' });
        }

        setLoading(false);
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
                redirectTo: `${window.location.origin}/auth?reset=true`
            });

            if (error) {
                setMessage({ type: 'error', text: error.message });
            } else {
                setMessage({ type: 'success', text: 'Password reset email sent! Check your inbox.' });
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'An error occurred. Please try again.' });
        }

        setLoading(false);
    };

    const resendVerification = async () => {
        setLoading(true);
        try {
            const { error } = await supabase.auth.resend({
                type: 'signup',
                email: formData.email
            });

            if (error) {
                setMessage({ type: 'error', text: error.message });
            } else {
                setMessage({ type: 'success', text: 'Verification email resent!' });
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'Failed to resend email.' });
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-[#101922] flex items-center justify-center p-4">
            {/* Background Effects */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-20 left-20 w-96 h-96 bg-[#0d7ff2]/20 rounded-full blur-3xl" />
                <div className="absolute bottom-20 right-20 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-md relative z-10">
                {/* Logo */}
                <Link to="/" className="flex items-center justify-center gap-3 mb-8">
                    <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-[#0d7ff2] to-teal-500">
                        <span className="material-symbols-outlined text-white text-2xl">hotel_class</span>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-white">RevMax AI</h1>
                        <p className="text-xs text-teal-400">Smart Hotel Booking</p>
                    </div>
                </Link>

                {/* Auth Card */}
                <div className="bg-[#1a202c] border border-slate-800 rounded-2xl p-8">
                    {/* Verification Pending State */}
                    {mode === 'verify' ? (
                        <div className="text-center">
                            <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                                <span className="material-symbols-outlined text-emerald-400 text-3xl">mark_email_read</span>
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-2">Check Your Email</h2>
                            <p className="text-slate-400 mb-4">
                                We've sent a verification link to<br />
                                <span className="text-white font-medium">{formData.email}</span>
                            </p>
                            <p className="text-sm text-slate-500 mb-6">
                                Click the link in your email to verify your account. Check your spam folder if you don't see it.
                            </p>
                            <button
                                onClick={resendVerification}
                                disabled={loading}
                                className="text-[#0d7ff2] hover:underline text-sm font-medium"
                            >
                                {loading ? 'Sending...' : 'Resend verification email'}
                            </button>
                            <div className="mt-6 pt-6 border-t border-slate-800">
                                <button
                                    onClick={() => setMode('login')}
                                    className="text-slate-400 hover:text-white text-sm"
                                >
                                    Already verified? Sign in
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Header */}
                            <div className="text-center mb-8">
                                <h2 className="text-2xl font-bold text-white mb-2">
                                    {mode === 'login' ? 'Welcome Back' : mode === 'signup' ? 'Create Account' : 'Reset Password'}
                                </h2>
                                <p className="text-slate-400 text-sm">
                                    {mode === 'login'
                                        ? 'Sign in to manage your bookings'
                                        : mode === 'signup'
                                            ? 'Sign up to book your stay'
                                            : 'Enter your email to reset password'}
                                </p>
                            </div>

                            {/* Message */}
                            {message.text && (
                                <div className={`flex items-center gap-2 p-4 rounded-xl mb-6 ${message.type === 'error'
                                        ? 'bg-red-500/10 border border-red-500/20 text-red-400'
                                        : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                                    }`}>
                                    <span className="material-symbols-outlined text-sm">
                                        {message.type === 'error' ? 'error' : 'check_circle'}
                                    </span>
                                    <span className="text-sm">{message.text}</span>
                                </div>
                            )}

                            {/* Forms */}
                            <form onSubmit={mode === 'login' ? handleLogin : mode === 'signup' ? handleSignUp : handleForgotPassword}>
                                {/* Sign Up Fields */}
                                {mode === 'signup' && (
                                    <div className="space-y-4 mb-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-400 mb-2">Full Name *</label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleChange}
                                                required
                                                placeholder="John Doe"
                                                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 outline-none transition-all"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-400 mb-2">Phone Number</label>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleChange}
                                                placeholder="+91 98765 43210"
                                                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 outline-none transition-all"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Email */}
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-slate-400 mb-2">Email Address *</label>
                                    <div className="relative">
                                        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">mail</span>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            required
                                            placeholder="you@example.com"
                                            className="w-full pl-12 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 outline-none transition-all"
                                        />
                                    </div>
                                </div>

                                {/* Password Fields */}
                                {mode !== 'forgot' && (
                                    <>
                                        <div className="mb-4">
                                            <label className="block text-sm font-medium text-slate-400 mb-2">Password *</label>
                                            <div className="relative">
                                                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">lock</span>
                                                <input
                                                    type={showPassword ? 'text' : 'password'}
                                                    name="password"
                                                    value={formData.password}
                                                    onChange={handleChange}
                                                    required
                                                    minLength={6}
                                                    placeholder="••••••••"
                                                    className="w-full pl-12 pr-12 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 outline-none transition-all"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                                                >
                                                    <span className="material-symbols-outlined text-xl">
                                                        {showPassword ? 'visibility_off' : 'visibility'}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>

                                        {mode === 'signup' && (
                                            <div className="mb-4">
                                                <label className="block text-sm font-medium text-slate-400 mb-2">Confirm Password *</label>
                                                <div className="relative">
                                                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">lock</span>
                                                    <input
                                                        type={showPassword ? 'text' : 'password'}
                                                        name="confirmPassword"
                                                        value={formData.confirmPassword}
                                                        onChange={handleChange}
                                                        required
                                                        placeholder="••••••••"
                                                        className="w-full pl-12 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 outline-none transition-all"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}

                                {/* Forgot Password Link */}
                                {mode === 'login' && (
                                    <div className="flex justify-end mb-6">
                                        <button
                                            type="button"
                                            onClick={() => setMode('forgot')}
                                            className="text-sm text-[#0d7ff2] hover:underline"
                                        >
                                            Forgot password?
                                        </button>
                                    </div>
                                )}

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 hover:from-blue-600 hover:to-[#0d7ff2] text-white font-bold shadow-lg shadow-[#0d7ff2]/25 disabled:opacity-50 transition-all"
                                >
                                    {loading ? (
                                        <>
                                            <span className="material-symbols-outlined animate-spin">progress_activity</span>
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            {mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
                                            <span className="material-symbols-outlined">arrow_forward</span>
                                        </>
                                    )}
                                </button>
                            </form>

                            {/* Toggle Mode */}
                            <div className="mt-6 pt-6 border-t border-slate-800 text-center">
                                {mode === 'login' ? (
                                    <p className="text-slate-400 text-sm">
                                        Don't have an account?{' '}
                                        <button onClick={() => setMode('signup')} className="text-[#0d7ff2] font-medium hover:underline">
                                            Sign up
                                        </button>
                                    </p>
                                ) : mode === 'signup' ? (
                                    <p className="text-slate-400 text-sm">
                                        Already have an account?{' '}
                                        <button onClick={() => setMode('login')} className="text-[#0d7ff2] font-medium hover:underline">
                                            Sign in
                                        </button>
                                    </p>
                                ) : (
                                    <button onClick={() => setMode('login')} className="text-slate-400 text-sm hover:text-white">
                                        ← Back to sign in
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Back to Home */}
                <div className="mt-6 text-center">
                    <Link to="/" className="inline-flex items-center gap-2 text-slate-400 hover:text-white text-sm">
                        <span className="material-symbols-outlined text-lg">arrow_back</span>
                        Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default CustomerAuth;
