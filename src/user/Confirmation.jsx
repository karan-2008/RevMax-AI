import React from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';

const Confirmation = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const booking = location.state?.booking;

    if (!booking) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">error</span>
                    <h3 className="text-xl font-bold text-white mb-2">No Booking Found</h3>
                    <p className="text-slate-400 mb-6">Unable to find booking details.</p>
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

    const room = booking.room;
    const checkInDate = new Date(booking.checkIn);
    const checkOutDate = new Date(checkInDate);
    checkOutDate.setDate(checkOutDate.getDate() + booking.nights);

    const formatDate = (date) => {
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const formatDateForICS = (date) => {
        return date.toISOString().replace(/-|:|\.\d{3}/g, '').slice(0, 15) + 'Z';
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

    const handleDownloadReceipt = () => {
        const receiptContent = `
═══════════════════════════════════════════════════════════════
                    REVMAX HOTELS - BOOKING RECEIPT
═══════════════════════════════════════════════════════════════

Confirmation Number: ${booking.confirmationNumber}
Status: CONFIRMED

───────────────────────────────────────────────────────────────
                         GUEST DETAILS
───────────────────────────────────────────────────────────────
Guest Name: ${booking.name}
Email: ${booking.email}
Phone: ${booking.phone || 'N/A'}

───────────────────────────────────────────────────────────────
                         ROOM DETAILS
───────────────────────────────────────────────────────────────
Room Type: ${room.room_type}
Check-in: ${formatDate(checkInDate)} (From 3:00 PM)
Check-out: ${formatDate(checkOutDate)} (Until 11:00 AM)
Duration: ${booking.nights} Night(s)

───────────────────────────────────────────────────────────────
                        PAYMENT SUMMARY
───────────────────────────────────────────────────────────────
Room Rate: $${room.current_ai_price || room.base_price}/night
Total Nights: ${booking.nights}
Subtotal: $${(room.current_ai_price || room.base_price) * booking.nights}
Service Fee: $${Math.round((room.current_ai_price || room.base_price) * booking.nights * 0.1)}
Taxes: $${Math.round((room.current_ai_price || room.base_price) * booking.nights * 0.08)}

TOTAL PAID: $${booking.totalPrice}

═══════════════════════════════════════════════════════════════
                      HOTEL INFORMATION
═══════════════════════════════════════════════════════════════
RevMax Hotels
123 Luxury Avenue, Downtown District, NY 10001
Phone: +1 (555) 123-4567
Email: reservations@revmaxhotels.com

───────────────────────────────────────────────────────────────
Thank you for choosing RevMax Hotels!
We look forward to welcoming you.
═══════════════════════════════════════════════════════════════

Generated on: ${new Date().toLocaleString()}
        `.trim();

        const blob = new Blob([receiptContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `RevMax_Receipt_${booking.confirmationNumber}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleAddToCalendar = () => {
        const startDate = formatDateForICS(checkInDate);
        const endDate = formatDateForICS(checkOutDate);

        const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//RevMax Hotels//Booking//EN
BEGIN:VEVENT
DTSTART:${startDate}
DTEND:${endDate}
SUMMARY:RevMax Hotels - ${room.room_type}
DESCRIPTION:Booking Confirmation: ${booking.confirmationNumber}\\nGuest: ${booking.name}\\nRoom: ${room.room_type}\\nCheck-in: 3:00 PM\\nCheck-out: 11:00 AM\\nTotal: $${booking.totalPrice}
LOCATION:RevMax Hotels, 123 Luxury Avenue, Downtown District, NY 10001
STATUS:CONFIRMED
UID:${booking.confirmationNumber}@revmaxhotels.com
END:VEVENT
END:VCALENDAR`.trim();

        const blob = new Blob([icsContent], { type: 'text/calendar' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `RevMax_Booking_${booking.confirmationNumber}.ics`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="min-h-[calc(100vh-80px)] w-full flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
            <div className="w-full max-w-6xl">
                {/* Success Header */}
                <div className="text-center mb-10">
                    <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20 mb-6 animate-pulse">
                        <span className="material-symbols-outlined text-6xl text-emerald-400">check_circle</span>
                    </div>
                    <h1 className="text-4xl lg:text-5xl font-bold text-white mb-3">Booking Confirmed!</h1>
                    <p className="text-slate-400 text-lg max-w-xl mx-auto">
                        Your reservation has been successfully processed. A confirmation email has been sent to{' '}
                        <span className="text-white font-medium">{booking.email}</span>
                    </p>
                </div>

                <div className="grid lg:grid-cols-3 gap-6 lg:gap-8">
                    {/* Main Confirmation Card - Takes 2 columns */}
                    <div className="lg:col-span-2 bg-[#1a202c] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
                        {/* Confirmation Number Banner */}
                        <div className="bg-gradient-to-r from-[#0d7ff2]/20 via-teal-600/10 to-[#0d7ff2]/20 p-6 lg:p-8 border-b border-slate-800">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-[#0d7ff2]/20">
                                        <span className="material-symbols-outlined text-[#0d7ff2] text-3xl">confirmation_number</span>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-400 uppercase tracking-wider font-medium">Confirmation Number</p>
                                        <p className="text-2xl lg:text-3xl font-bold text-white tracking-wide">{booking.confirmationNumber}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                                    <span className="size-2.5 rounded-full bg-emerald-400 animate-pulse" />
                                    <span className="text-sm font-semibold text-emerald-400">Confirmed</span>
                                </div>
                            </div>
                        </div>

                        {/* Room Preview */}
                        <div className="p-6 lg:p-8 border-b border-slate-800">
                            <div className="flex flex-col sm:flex-row gap-6">
                                <div className="w-full sm:w-48 h-36 rounded-2xl overflow-hidden flex-shrink-0">
                                    <img
                                        src={getRoomImage()}
                                        alt={room.room_type}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-2xl font-bold text-white mb-2">{room.room_type}</h3>
                                    <div className="flex items-center gap-4 text-sm text-slate-400 mb-3">
                                        <span className="flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-sm">bed</span>
                                            1 King Bed
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-sm">person</span>
                                            2 Guests
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {['wifi', 'restaurant', 'local_parking', 'ac_unit'].map((icon, idx) => (
                                            <span key={idx} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-xs flex items-center gap-1.5">
                                                <span className="material-symbols-outlined text-xs">{icon}</span>
                                                {icon === 'wifi' ? 'Free WiFi' : icon === 'restaurant' ? 'Breakfast' : icon === 'ac_unit' ? 'A/C' : 'Parking'}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Booking Details Grid */}
                        <div className="p-6 lg:p-8 border-b border-slate-800">
                            <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-2">
                                <span className="material-symbols-outlined text-[#0d7ff2] text-lg">calendar_month</span>
                                Stay Details
                            </h4>
                            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                <div className="p-4 rounded-2xl bg-slate-800/30">
                                    <p className="text-xs text-slate-500 mb-1">Check-in</p>
                                    <p className="text-lg text-white font-semibold">{formatDate(checkInDate)}</p>
                                    <p className="text-sm text-slate-400">From 3:00 PM</p>
                                </div>
                                <div className="p-4 rounded-2xl bg-slate-800/30">
                                    <p className="text-xs text-slate-500 mb-1">Check-out</p>
                                    <p className="text-lg text-white font-semibold">{formatDate(checkOutDate)}</p>
                                    <p className="text-sm text-slate-400">Until 11:00 AM</p>
                                </div>
                                <div className="p-4 rounded-2xl bg-slate-800/30">
                                    <p className="text-xs text-slate-500 mb-1">Guest Name</p>
                                    <p className="text-lg text-white font-semibold">{booking.name}</p>
                                </div>
                                <div className="p-4 rounded-2xl bg-slate-800/30">
                                    <p className="text-xs text-slate-500 mb-1">Duration</p>
                                    <p className="text-lg text-white font-semibold">{booking.nights} Night{booking.nights > 1 ? 's' : ''}</p>
                                </div>
                            </div>
                        </div>

                        {/* Payment Summary */}
                        <div className="p-6 lg:p-8 bg-gradient-to-r from-slate-900/50 to-slate-800/30">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs text-slate-500 mb-1">Total Amount Paid</p>
                                    <p className="text-4xl font-bold text-white">${booking.totalPrice}</p>
                                </div>
                                <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                                    <span className="material-symbols-outlined text-emerald-400 text-2xl">verified</span>
                                    <span className="text-emerald-400 font-semibold">Payment Complete</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar - Actions & Support */}
                    <div className="space-y-6">
                        {/* Action Buttons */}
                        <div className="bg-[#1a202c] border border-slate-800 rounded-3xl p-6 shadow-xl">
                            <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Quick Actions</h4>
                            <div className="space-y-3">
                                <button
                                    onClick={handleDownloadReceipt}
                                    className="w-full flex items-center justify-center gap-3 h-14 rounded-2xl border border-slate-700 text-slate-300 hover:text-white hover:border-[#0d7ff2] hover:bg-[#0d7ff2]/10 font-medium transition-all group"
                                >
                                    <span className="material-symbols-outlined group-hover:scale-110 transition-transform">download</span>
                                    Download Receipt
                                </button>
                                <button
                                    onClick={handleAddToCalendar}
                                    className="w-full flex items-center justify-center gap-3 h-14 rounded-2xl border border-slate-700 text-slate-300 hover:text-white hover:border-teal-500 hover:bg-teal-500/10 font-medium transition-all group"
                                >
                                    <span className="material-symbols-outlined group-hover:scale-110 transition-transform">calendar_add_on</span>
                                    Add to Calendar
                                </button>
                            </div>
                        </div>

                        {/* Back to Home */}
                        <Link
                            to="/"
                            className="block w-full text-center py-4 rounded-2xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 text-white font-semibold hover:from-blue-600 hover:to-[#0d7ff2] transition-all shadow-lg shadow-[#0d7ff2]/25"
                        >
                            <span className="flex items-center justify-center gap-2">
                                <span className="material-symbols-outlined">arrow_back</span>
                                Browse More Rooms
                            </span>
                        </Link>

                        {/* Support Info */}
                        <div className="bg-[#1a202c] border border-slate-800 rounded-3xl p-6 text-center">
                            <span className="material-symbols-outlined text-4xl text-slate-600 mb-3">support_agent</span>
                            <p className="text-slate-400 text-sm mb-2">Need help with your booking?</p>
                            <a href="mailto:support@revmaxhotels.com" className="text-[#0d7ff2] hover:text-blue-400 font-medium text-sm transition-colors">
                                support@revmaxhotels.com
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Confirmation;
