import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSettings } from '../context/SettingsContext';

const BookingForm = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const room = location.state?.room;
    const { formatPrice, getCurrencySymbol } = useSettings();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        checkIn: '',
        nights: 1,
    });
    const [loading, setLoading] = useState(false);

    if (!room) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">error</span>
                    <h3 className="text-xl font-bold text-white mb-2">No Room Selected</h3>
                    <p className="text-slate-400 mb-6">Please select a room to book.</p>
                    <button
                        onClick={() => navigate('/')}
                        className="px-6 py-3 rounded-lg bg-[#0d7ff2] hover:bg-blue-600 text-white font-semibold transition-colors"
                    >
                        Browse Rooms
                    </button>
                </div>
            </div>
        );
    }

    const price = room.current_ai_price || room.base_price;
    const totalPrice = price * formData.nights;
    const serviceFee = Math.round(totalPrice * 0.1);
    const taxes = Math.round(totalPrice * 0.08);
    const grandTotal = totalPrice + serviceFee + taxes;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const { error: bookingError } = await supabase.from('bookings').insert({
                user_name: formData.name,
                email: formData.email,
                room_type: room.room_type,
                date: formData.checkIn,
                price_paid: grandTotal,
                status: 'confirmed',
            });

            if (bookingError) throw bookingError;

            await supabase
                .from('rooms')
                .update({ available_rooms: room.available_rooms - 1 })
                .eq('id', room.id);

            navigate('/confirmation', {
                state: {
                    booking: {
                        ...formData,
                        room,
                        totalPrice: grandTotal,
                        checkIn: formData.checkIn,
                        nights: formData.nights,
                        confirmationNumber: `RMX${Date.now().toString(36).toUpperCase()}`,
                    },
                },
            });
        } catch (error) {
            console.error('Booking error:', error);
            alert('Failed to complete booking. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const getRoomImage = () => {
        if (room.room_type.toLowerCase().includes('deluxe')) {
            return 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80';
        }
        if (room.room_type.toLowerCase().includes('family')) {
            return 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80';
        }
        return 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80';
    };

    return (
        <div className="min-h-[calc(100vh-80px)] w-full flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
            {/* Full Width Container */}
            <div className="w-full max-w-6xl">
                <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
                    {/* Left Column - Room Preview */}
                    <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-black/50 h-[300px] lg:h-auto lg:min-h-[600px]">
                        <img
                            src={getRoomImage()}
                            alt={room.room_type}
                            className="absolute inset-0 w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

                        {/* Back Button */}
                        <button
                            onClick={() => navigate('/')}
                            className="absolute top-6 left-6 z-10 flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm font-medium hover:bg-white/20 transition-all"
                        >
                            <span className="material-symbols-outlined text-lg">arrow_back</span>
                            Back to Rooms
                        </button>

                        {/* Room Info Overlay */}
                        <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-8">
                            <div className="flex items-center gap-2 mb-3">
                                <span className="px-3 py-1 rounded-full bg-[#0d7ff2]/20 backdrop-blur-sm border border-[#0d7ff2]/30 text-[#0d7ff2] text-xs font-bold uppercase tracking-wider">
                                    AI Optimized Price
                                </span>
                            </div>
                            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3">{room.room_type}</h2>
                            <div className="flex flex-wrap items-center gap-4 text-sm text-white/80 mb-4">
                                <span className="flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-base">bed</span>
                                    1 King Bed
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-base">aspect_ratio</span>
                                    45 m²
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-base">person</span>
                                    2 Guests
                                </span>
                            </div>
                            <div className="flex items-center gap-4">
                                <span className="text-4xl font-bold text-white">{formatPrice(price)}</span>
                                <span className="text-white/60">/night</span>
                                {room.base_price > price && (
                                    <div className="flex items-center gap-2">
                                        <span className="text-white/40 line-through">{formatPrice(room.base_price)}</span>
                                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                                            Save {formatPrice(room.base_price - price)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Amenities */}
                            <div className="flex flex-wrap gap-2 mt-4">
                                {['wifi', 'ac_unit', 'tv', 'room_service', 'local_parking'].map((icon, idx) => (
                                    <span key={idx} className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center text-white/70">
                                        <span className="material-symbols-outlined text-lg">{icon}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Booking Form */}
                    <div className="bg-[#1a202c] border border-slate-800 rounded-3xl shadow-2xl shadow-black/30 overflow-hidden">
                        <div className="p-6 lg:p-8 border-b border-slate-800">
                            <h3 className="text-2xl font-bold text-white mb-1">Complete Your Booking</h3>
                            <p className="text-slate-400 text-sm">Fill in your details to reserve this room</p>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 lg:p-8 flex flex-col gap-6">
                            {/* Guest Details */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                                    <span className="material-symbols-outlined text-[#0d7ff2] text-lg">person</span>
                                    Guest Details
                                </h4>

                                <div>
                                    <label className="block text-sm font-medium text-slate-300 mb-2">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full h-12 px-4 rounded-xl bg-slate-800/50 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 focus:outline-none transition-all"
                                        placeholder="John Doe"
                                    />
                                </div>

                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
                                        <input
                                            type="email"
                                            required
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="w-full h-12 px-4 rounded-xl bg-slate-800/50 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 focus:outline-none transition-all"
                                            placeholder="john@email.com"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-300 mb-2">Phone</label>
                                        <input
                                            type="tel"
                                            value={formData.phone}
                                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                            className="w-full h-12 px-4 rounded-xl bg-slate-800/50 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 focus:outline-none transition-all"
                                            placeholder="+1 234 567 890"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Stay Details */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                                    <span className="material-symbols-outlined text-[#0d7ff2] text-lg">calendar_month</span>
                                    Stay Details
                                </h4>

                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-300 mb-2">Check-in Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={formData.checkIn}
                                            onChange={(e) => setFormData({ ...formData, checkIn: e.target.value })}
                                            min={new Date().toISOString().split('T')[0]}
                                            className="w-full h-12 px-4 rounded-xl bg-slate-800/50 border border-slate-700 text-white focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 focus:outline-none transition-all [color-scheme:dark]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-300 mb-2">Number of Nights</label>
                                        <select
                                            value={formData.nights}
                                            onChange={(e) => setFormData({ ...formData, nights: parseInt(e.target.value) })}
                                            className="w-full h-12 px-4 rounded-xl bg-slate-800/50 border border-slate-700 text-white focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 focus:outline-none transition-all"
                                        >
                                            {[1, 2, 3, 4, 5, 6, 7, 14, 21, 28].map(n => (
                                                <option key={n} value={n}>{n} night{n > 1 ? 's' : ''}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Price Breakdown */}
                            <div className="bg-slate-800/30 rounded-2xl p-5 space-y-3">
                                <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Price Summary</h4>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-400">{formatPrice(price)} × {formData.nights} night{formData.nights > 1 ? 's' : ''}</span>
                                    <span className="text-white font-medium">{formatPrice(totalPrice)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-400">Service fee</span>
                                    <span className="text-white">{formatPrice(serviceFee)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-400">Taxes</span>
                                    <span className="text-white">{formatPrice(taxes)}</span>
                                </div>
                                <div className="h-px bg-slate-700 my-2" />
                                <div className="flex justify-between items-center">
                                    <span className="text-white font-semibold">Total</span>
                                    <span className="text-2xl font-bold text-white">{formatPrice(grandTotal)}</span>
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full h-14 flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 hover:from-blue-600 hover:to-[#0d7ff2] text-white font-bold text-lg disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-xl shadow-[#0d7ff2]/25 active:scale-[0.98]"
                            >
                                {loading ? (
                                    <>
                                        <span className="animate-spin material-symbols-outlined">progress_activity</span>
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <span className="material-symbols-outlined">lock</span>
                                        Confirm & Pay {formatPrice(grandTotal)}
                                    </>
                                )}
                            </button>

                            {/* Trust Badges */}
                            <div className="flex items-center justify-center gap-6 text-xs text-slate-500">
                                <span className="flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-sm text-emerald-400">verified</span>
                                    Secure Payment
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-sm text-emerald-400">event_available</span>
                                    Instant Confirmation
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-sm text-emerald-400">block</span>
                                    Free Cancellation
                                </span>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BookingForm;
