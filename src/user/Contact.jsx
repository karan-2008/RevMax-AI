import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

const Contact = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        subject: 'General Inquiry',
        message: ''
    });
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const { error: supabaseError } = await supabase
                .from('contact_inquiries')
                .insert([formData]);

            if (supabaseError) throw supabaseError;

            setSuccess(true);
            setFormData({ name: '', email: '', phone: '', subject: 'General Inquiry', message: '' });
        } catch (err) {
            setError('Failed to submit. Please try again or contact us directly.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const contactInfo = [
        { icon: 'location_on', label: 'Address', value: '123 Luxury Avenue, Downtown District', color: 'from-blue-500 to-cyan-500' },
        { icon: 'phone', label: 'Phone', value: '+1 (555) 123-4567', color: 'from-green-500 to-emerald-500' },
        { icon: 'mail', label: 'Email', value: 'reservations@revmaxhotels.com', color: 'from-purple-500 to-pink-500' },
        { icon: 'schedule', label: 'Hours', value: '24/7 Front Desk Available', color: 'from-orange-500 to-amber-500' },
    ];

    if (success) {
        return (
            <div className="flex items-center justify-center min-h-[500px]">
                <div className="text-center p-8 bg-[#1a202c] border border-slate-800 rounded-2xl max-w-md">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/20 flex items-center justify-center">
                        <span className="material-symbols-outlined text-emerald-400 text-3xl">check_circle</span>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Message Sent!</h2>
                    <p className="text-slate-400 mb-6">We'll get back to you within 24 hours.</p>
                    <button
                        onClick={() => setSuccess(false)}
                        className="px-6 py-2.5 rounded-xl bg-[#0d7ff2] hover:bg-blue-600 text-white font-semibold transition-colors"
                    >
                        Send Another Message
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full">
            {/* Page Header */}
            <div className="mb-8 lg:mb-12">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-4">Contact Us</h1>
                <p className="text-slate-400 text-base sm:text-lg max-w-2xl">
                    Have questions? We're here to help 24/7. Reach out and we'll respond as soon as possible.
                </p>
            </div>

            <div className="grid lg:grid-cols-5 gap-6 lg:gap-8">
                {/* Contact Form - Wider */}
                <div className="lg:col-span-3">
                    <div className="bg-[#1a202c] border border-slate-800 rounded-2xl p-5 sm:p-6 lg:p-8">
                        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <span className="material-symbols-outlined text-[#0d7ff2]">mail</span>
                            Send a Message
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1.5">Full Name *</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        required
                                        className="w-full h-11 px-4 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:outline-none transition-colors text-sm"
                                        placeholder="John Doe"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1.5">Email Address *</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        required
                                        className="w-full h-11 px-4 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:outline-none transition-colors text-sm"
                                        placeholder="john@example.com"
                                    />
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1.5">Phone Number</label>
                                    <input
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        className="w-full h-11 px-4 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:outline-none transition-colors text-sm"
                                        placeholder="+1 (555) 000-0000"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1.5">Subject *</label>
                                    <select
                                        name="subject"
                                        value={formData.subject}
                                        onChange={handleChange}
                                        required
                                        className="w-full h-11 px-4 rounded-xl bg-slate-800 border border-slate-700 text-white focus:border-[#0d7ff2] focus:outline-none transition-colors text-sm"
                                    >
                                        <option>General Inquiry</option>
                                        <option>Reservation Help</option>
                                        <option>Special Request</option>
                                        <option>Feedback</option>
                                        <option>Partnership</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm text-slate-400 mb-1.5">Message *</label>
                                <textarea
                                    name="message"
                                    value={formData.message}
                                    onChange={handleChange}
                                    required
                                    rows={4}
                                    className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:outline-none transition-colors resize-none text-sm"
                                    placeholder="How can we help you?"
                                />
                            </div>

                            {error && (
                                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 hover:from-blue-600 hover:to-[#0d7ff2] text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[#0d7ff2]/25 flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <span className="animate-spin material-symbols-outlined">progress_activity</span>
                                ) : (
                                    <>
                                        <span className="material-symbols-outlined">send</span>
                                        Send Message
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Contact Info Sidebar */}
                <div className="lg:col-span-2 space-y-4">
                    {contactInfo.map((info, idx) => (
                        <div
                            key={idx}
                            className="bg-[#1a202c] border border-slate-800 rounded-2xl p-4 sm:p-5 flex items-start gap-4 hover:border-slate-700 transition-colors"
                        >
                            <div className={`flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-r ${info.color} shrink-0`}>
                                <span className="material-symbols-outlined text-white text-xl">{info.icon}</span>
                            </div>
                            <div className="min-w-0">
                                <p className="text-slate-400 text-xs uppercase tracking-wider mb-1">{info.label}</p>
                                <p className="text-white font-semibold text-sm break-words">{info.value}</p>
                            </div>
                        </div>
                    ))}

                    {/* Map Placeholder */}
                    <div className="bg-[#1a202c] border border-slate-800 rounded-2xl overflow-hidden h-48 lg:h-56">
                        <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                            <div className="text-center">
                                <span className="material-symbols-outlined text-4xl text-slate-600 mb-2">map</span>
                                <p className="text-slate-500 text-sm">Interactive Map</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Contact;
