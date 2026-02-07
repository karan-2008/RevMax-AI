import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSettings } from '../context/SettingsContext';

const Bookings = () => {
    const { isDarkMode } = useOutletContext() || { isDarkMode: true };
    const { formatPrice } = useSettings();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedBooking, setSelectedBooking] = useState(null);

    // Theme classes
    const theme = {
        bg: isDarkMode ? 'bg-[#101622]' : 'bg-gray-50',
        card: isDarkMode ? 'bg-[#1a202c] border-slate-800' : 'bg-white border-gray-200',
        text: isDarkMode ? 'text-white' : 'text-gray-900',
        textMuted: isDarkMode ? 'text-slate-400' : 'text-gray-600',
        textSubtle: isDarkMode ? 'text-slate-500' : 'text-gray-500',
        input: isDarkMode ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400',
        tableHeader: isDarkMode ? 'bg-slate-900/50 text-slate-500' : 'bg-gray-50 text-gray-500',
        tableRow: isDarkMode ? 'hover:bg-slate-800/50 border-slate-800' : 'hover:bg-gray-50 border-gray-200',
        button: isDarkMode ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800' : 'border-gray-300 text-gray-600 hover:text-gray-900 hover:bg-gray-100',
    };

    // Fetch real bookings from Supabase
    useEffect(() => {
        const fetchBookings = async () => {
            try {
                const { data, error } = await supabase
                    .from('bookings')
                    .select('*')
                    .order('created_at', { ascending: false });

                if (!error && data) {
                    // Transform the data to match our display format
                    const formattedBookings = data.map((booking, index) => ({
                        id: booking.id || `BK${String(index + 1).padStart(3, '0')}`,
                        displayId: `BK${String(index + 1).padStart(3, '0')}`,
                        guest: booking.user_name || 'Guest',
                        email: booking.email || 'N/A',
                        phone: booking.phone || 'N/A',
                        room: booking.room_type || 'Standard Room',
                        roomNumber: String(100 + (index % 50)),
                        checkIn: booking.date || new Date().toISOString().split('T')[0],
                        checkOut: booking.checkout_date || calculateCheckout(booking.date, booking.nights || 1),
                        nights: booking.nights || 1,
                        price: booking.price_paid || 0,
                        status: booking.status || 'confirmed',
                        paymentStatus: booking.payment_status || 'paid',
                        specialRequests: booking.special_requests || '',
                        createdAt: booking.created_at,
                    }));
                    setBookings(formattedBookings);
                }
            } catch (err) {
                console.error('Error fetching bookings:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchBookings();

        // Subscribe to real-time updates
        const channel = supabase
            .channel('bookings-realtime')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
                fetchBookings();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const calculateCheckout = (checkIn, nights) => {
        if (!checkIn) return '';
        const date = new Date(checkIn);
        date.setDate(date.getDate() + nights);
        return date.toISOString().split('T')[0];
    };

    const getStatusBadge = (status) => {
        const badges = {
            confirmed: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', ring: 'ring-emerald-500/20' },
            pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', ring: 'ring-yellow-500/20' },
            'checked-in': { bg: 'bg-blue-500/10', text: 'text-blue-500', ring: 'ring-blue-500/20' },
            cancelled: { bg: 'bg-red-500/10', text: 'text-red-500', ring: 'ring-red-500/20' },
        };
        return badges[status] || badges.pending;
    };

    const getPaymentBadge = (status) => {
        const badges = {
            paid: { bg: 'bg-emerald-500/10', text: 'text-emerald-500' },
            pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-500' },
            refunded: { bg: 'bg-slate-500/10', text: 'text-slate-500' },
        };
        return badges[status] || badges.pending;
    };

    const filteredBookings = bookings.filter(booking => {
        const matchesSearch =
            booking.guest.toLowerCase().includes(searchTerm.toLowerCase()) ||
            booking.displayId.toLowerCase().includes(searchTerm.toLowerCase()) ||
            booking.room.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || booking.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const downloadCSV = () => {
        const headers = ['ID', 'Guest', 'Email', 'Phone', 'Room', 'Room #', 'Check-In', 'Check-Out', 'Nights', 'Price', 'Status', 'Payment', 'Special Requests'];
        const csvData = filteredBookings.map(b => [
            b.displayId, b.guest, b.email, b.phone, b.room, b.roomNumber, b.checkIn, b.checkOut, b.nights, formatPrice(b.price), b.status, b.paymentStatus, b.specialRequests
        ]);

        const csvContent = [headers, ...csvData].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `bookings_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    const totalRevenue = filteredBookings.reduce((sum, b) => b.status !== 'cancelled' ? sum + b.price : sum, 0);
    const confirmedCount = filteredBookings.filter(b => b.status === 'confirmed' || b.status === 'checked-in').length;

    return (
        <div className={`flex-1 overflow-y-auto ${theme.bg}`}>
            {/* Page Header */}
            <div className={`sticky top-0 z-10 ${isDarkMode ? 'bg-[#101622]/90' : 'bg-gray-50/90'} backdrop-blur-md border-b ${isDarkMode ? 'border-slate-800' : 'border-gray-200'} px-6 py-5`}>
                <div className="flex flex-wrap items-end justify-between gap-4 max-w-[1400px] mx-auto">
                    <div className="flex flex-col gap-1">
                        <div className={`flex items-center gap-2 ${theme.textMuted} text-sm font-medium mb-1`}>
                            <span>Dashboard</span>
                            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                            <span className={theme.text}>Bookings</span>
                        </div>
                        <h1 className={`text-2xl md:text-3xl font-bold ${theme.text} tracking-tight`}>Booking Management</h1>
                        <p className={`${theme.textMuted} text-sm`}>Real-time booking history from your hotel</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={downloadCSV}
                            className="flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0d7ff2] hover:bg-blue-600 text-white text-sm font-bold shadow-lg shadow-[#0d7ff2]/20 transition-all active:scale-95"
                        >
                            <span className="material-symbols-outlined text-[20px]">download</span>
                            <span>Download CSV</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="p-6 md:p-8 max-w-[1400px] mx-auto flex flex-col gap-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className={`rounded-xl border ${theme.card} p-4`}>
                        <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-[#0d7ff2]/20 p-2 text-[#0d7ff2]">
                                <span className="material-symbols-outlined">calendar_month</span>
                            </div>
                            <div>
                                <p className={`text-sm ${theme.textMuted}`}>Total Bookings</p>
                                <p className={`text-xl font-bold ${theme.text}`}>{filteredBookings.length}</p>
                            </div>
                        </div>
                    </div>
                    <div className={`rounded-xl border ${theme.card} p-4`}>
                        <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-emerald-500/20 p-2 text-emerald-500">
                                <span className="material-symbols-outlined">check_circle</span>
                            </div>
                            <div>
                                <p className={`text-sm ${theme.textMuted}`}>Confirmed</p>
                                <p className={`text-xl font-bold ${theme.text}`}>{confirmedCount}</p>
                            </div>
                        </div>
                    </div>
                    <div className={`rounded-xl border ${theme.card} p-4`}>
                        <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-amber-500/20 p-2 text-amber-500">
                                <span className="material-symbols-outlined">schedule</span>
                            </div>
                            <div>
                                <p className={`text-sm ${theme.textMuted}`}>Pending</p>
                                <p className={`text-xl font-bold ${theme.text}`}>{filteredBookings.filter(b => b.status === 'pending').length}</p>
                            </div>
                        </div>
                    </div>
                    <div className={`rounded-xl border ${theme.card} p-4`}>
                        <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-purple-500/20 p-2 text-purple-500">
                                <span className="material-symbols-outlined">payments</span>
                            </div>
                            <div>
                                <p className={`text-sm ${theme.textMuted}`}>Revenue</p>
                                <p className={`text-xl font-bold ${theme.text}`}>{formatPrice(totalRevenue)}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filters */}
                <div className={`rounded-xl border ${theme.card} p-4 flex flex-wrap gap-4 items-center`}>
                    <div className="flex-1 min-w-[250px] relative">
                        <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${theme.textMuted} material-symbols-outlined text-[20px]`}>search</span>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search by guest name, booking ID, or room..."
                            className={`w-full h-10 pl-10 pr-4 rounded-lg border text-sm focus:border-[#0d7ff2] focus:outline-none focus:ring-1 focus:ring-[#0d7ff2] ${theme.input}`}
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className={`h-10 px-4 rounded-lg border text-sm focus:border-[#0d7ff2] focus:outline-none ${theme.input}`}
                    >
                        <option value="all">All Status</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="pending">Pending</option>
                        <option value="checked-in">Checked In</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>

                {/* Bookings Table */}
                <div className={`rounded-xl border ${theme.card} overflow-hidden`}>
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <span className="animate-spin material-symbols-outlined text-4xl text-[#0d7ff2]">progress_activity</span>
                        </div>
                    ) : filteredBookings.length === 0 ? (
                        <div className="text-center py-20">
                            <span className={`material-symbols-outlined text-6xl ${isDarkMode ? 'text-slate-600' : 'text-gray-400'} mb-4`}>event_busy</span>
                            <h3 className={`text-xl font-bold ${theme.text} mb-2`}>No Bookings Yet</h3>
                            <p className={theme.textMuted}>Bookings from the home page will appear here in real-time.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className={`text-xs uppercase ${theme.tableHeader} sticky top-0`}>
                                    <tr>
                                        <th className="px-6 py-4 font-semibold">Booking ID</th>
                                        <th className="px-6 py-4 font-semibold">Guest</th>
                                        <th className="px-6 py-4 font-semibold">Room</th>
                                        <th className="px-6 py-4 font-semibold">Check-In</th>
                                        <th className="px-6 py-4 font-semibold">Check-Out</th>
                                        <th className="px-6 py-4 font-semibold">Nights</th>
                                        <th className="px-6 py-4 font-semibold">Price</th>
                                        <th className="px-6 py-4 font-semibold">Status</th>
                                        <th className="px-6 py-4 font-semibold">Payment</th>
                                        <th className="px-6 py-4 font-semibold text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-gray-200'}`}>
                                    {filteredBookings.map((booking) => {
                                        const statusBadge = getStatusBadge(booking.status);
                                        const paymentBadge = getPaymentBadge(booking.paymentStatus);
                                        return (
                                            <tr key={booking.id} className={`${theme.tableRow} transition-colors cursor-pointer`} onClick={() => setSelectedBooking(booking)}>
                                                <td className={`px-6 py-4 font-mono font-medium text-[#0d7ff2]`}>{booking.displayId}</td>
                                                <td className="px-6 py-4">
                                                    <div>
                                                        <p className={`font-medium ${theme.text}`}>{booking.guest}</p>
                                                        <p className={`text-xs ${theme.textMuted}`}>{booking.email}</p>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div>
                                                        <p className={theme.text}>{booking.room}</p>
                                                        <p className={`text-xs ${theme.textMuted}`}>#{booking.roomNumber}</p>
                                                    </div>
                                                </td>
                                                <td className={`px-6 py-4 ${theme.text}`}>{booking.checkIn}</td>
                                                <td className={`px-6 py-4 ${theme.text}`}>{booking.checkOut}</td>
                                                <td className={`px-6 py-4 ${theme.text} text-center`}>{booking.nights}</td>
                                                <td className={`px-6 py-4 font-semibold ${theme.text}`}>{formatPrice(booking.price)}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusBadge.bg} ${statusBadge.text} ${statusBadge.ring}`}>
                                                        {booking.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${paymentBadge.bg} ${paymentBadge.text}`}>
                                                        {booking.paymentStatus}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <button className={`p-2 rounded-lg ${theme.button} border transition-colors`}>
                                                        <span className="material-symbols-outlined text-[18px]">visibility</span>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Booking Detail Sheet */}
            {selectedBooking && (
                <div className="fixed inset-0 z-50 flex items-center justify-end">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSelectedBooking(null)} />
                    <div className={`relative w-full max-w-lg h-full ${isDarkMode ? 'bg-[#1a202c]' : 'bg-white'} shadow-2xl overflow-y-auto`}>
                        <div className={`sticky top-0 flex items-center justify-between p-6 border-b ${isDarkMode ? 'border-slate-800 bg-[#1a202c]' : 'border-gray-200 bg-white'}`}>
                            <div>
                                <h2 className={`text-xl font-bold ${theme.text}`}>Booking Details</h2>
                                <p className={`text-sm ${theme.textMuted}`}>{selectedBooking.displayId}</p>
                            </div>
                            <button onClick={() => setSelectedBooking(null)} className={`p-2 rounded-lg ${theme.button} border`}>
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        <div className="p-6 flex flex-col gap-6">
                            {/* Guest Info */}
                            <div>
                                <h3 className={`text-sm font-semibold uppercase tracking-wider ${theme.textMuted} mb-3`}>Guest Information</h3>
                                <div className={`rounded-xl border ${isDarkMode ? 'border-slate-800 bg-slate-900/50' : 'border-gray-200 bg-gray-50'} p-4 space-y-3`}>
                                    <div className="flex items-center gap-3">
                                        <div className={`size-12 rounded-full ${isDarkMode ? 'bg-slate-800' : 'bg-gray-200'} flex items-center justify-center ${theme.textMuted}`}>
                                            <span className="material-symbols-outlined text-2xl">person</span>
                                        </div>
                                        <div>
                                            <p className={`font-semibold ${theme.text}`}>{selectedBooking.guest}</p>
                                            <p className={`text-sm ${theme.textMuted}`}>{selectedBooking.email}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className={`material-symbols-outlined text-sm ${theme.textMuted}`}>phone</span>
                                        <span className={`text-sm ${theme.text}`}>{selectedBooking.phone}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Room Info */}
                            <div>
                                <h3 className={`text-sm font-semibold uppercase tracking-wider ${theme.textMuted} mb-3`}>Room Details</h3>
                                <div className={`rounded-xl border ${isDarkMode ? 'border-slate-800 bg-slate-900/50' : 'border-gray-200 bg-gray-50'} p-4 space-y-3`}>
                                    <div className="flex justify-between">
                                        <span className={theme.textMuted}>Room Type</span>
                                        <span className={`font-medium ${theme.text}`}>{selectedBooking.room}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className={theme.textMuted}>Room Number</span>
                                        <span className={`font-medium ${theme.text}`}>#{selectedBooking.roomNumber}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Stay Info */}
                            <div>
                                <h3 className={`text-sm font-semibold uppercase tracking-wider ${theme.textMuted} mb-3`}>Stay Information</h3>
                                <div className={`rounded-xl border ${isDarkMode ? 'border-slate-800 bg-slate-900/50' : 'border-gray-200 bg-gray-50'} p-4 space-y-3`}>
                                    <div className="flex justify-between">
                                        <span className={theme.textMuted}>Check-In</span>
                                        <span className={`font-medium ${theme.text}`}>{selectedBooking.checkIn}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className={theme.textMuted}>Check-Out</span>
                                        <span className={`font-medium ${theme.text}`}>{selectedBooking.checkOut}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className={theme.textMuted}>Nights</span>
                                        <span className={`font-medium ${theme.text}`}>{selectedBooking.nights}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Payment Info */}
                            <div>
                                <h3 className={`text-sm font-semibold uppercase tracking-wider ${theme.textMuted} mb-3`}>Payment</h3>
                                <div className={`rounded-xl border ${isDarkMode ? 'border-slate-800 bg-slate-900/50' : 'border-gray-200 bg-gray-50'} p-4 space-y-3`}>
                                    <div className="flex justify-between">
                                        <span className={theme.textMuted}>Total Amount</span>
                                        <span className={`text-xl font-bold ${theme.text}`}>{formatPrice(selectedBooking.price)}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className={theme.textMuted}>Payment Status</span>
                                        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${getPaymentBadge(selectedBooking.paymentStatus).bg} ${getPaymentBadge(selectedBooking.paymentStatus).text}`}>
                                            {selectedBooking.paymentStatus}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Special Requests */}
                            {selectedBooking.specialRequests && (
                                <div>
                                    <h3 className={`text-sm font-semibold uppercase tracking-wider ${theme.textMuted} mb-3`}>Special Requests</h3>
                                    <div className={`rounded-xl border ${isDarkMode ? 'border-slate-800 bg-slate-900/50' : 'border-gray-200 bg-gray-50'} p-4`}>
                                        <p className={`text-sm ${theme.text}`}>{selectedBooking.specialRequests}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Bookings;
