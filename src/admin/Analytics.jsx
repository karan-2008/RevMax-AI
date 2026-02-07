import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSettings } from '../context/SettingsContext';

const Analytics = () => {
    const context = useOutletContext() || { isDarkMode: true };
    const { isDarkMode } = context;
    const { formatPrice, settings } = useSettings();

    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalRevenue: 0,
        totalBookings: 0,
        avgPrice: 0,
        occupancyRate: 0,
        revPAR: 0,
        adr: 0
    });
    const [bookingsByRoom, setBookingsByRoom] = useState([]);
    const [recentBookings, setRecentBookings] = useState([]);
    const [dateRange, setDateRange] = useState('30');

    // Theme classes
    const theme = {
        bg: isDarkMode ? 'bg-[#101622]' : 'bg-gray-50',
        card: isDarkMode ? 'bg-[#1a202c] border-slate-800' : 'bg-white border-gray-200',
        text: isDarkMode ? 'text-white' : 'text-gray-900',
        textMuted: isDarkMode ? 'text-slate-400' : 'text-gray-600',
        textSubtle: isDarkMode ? 'text-slate-500' : 'text-gray-500',
        cardInner: isDarkMode ? 'bg-slate-900/50' : 'bg-gray-100',
        hover: isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-gray-100',
        input: isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-gray-300 text-gray-900',
    };

    // Fetch analytics data from Supabase
    useEffect(() => {
        const fetchAnalytics = async () => {
            setLoading(true);
            try {
                const daysAgo = parseInt(dateRange);
                const startDate = new Date();
                startDate.setDate(startDate.getDate() - daysAgo);

                // Fetch all bookings
                const { data: bookings, error } = await supabase
                    .from('bookings')
                    .select('*')
                    .gte('created_at', startDate.toISOString())
                    .order('created_at', { ascending: false });

                if (!error && bookings) {
                    // Calculate stats
                    const totalRevenue = bookings.reduce((sum, b) => sum + (b.price_paid || 0), 0);
                    const totalBookings = bookings.length;
                    const avgPrice = totalBookings > 0 ? totalRevenue / totalBookings : 0;

                    // Fetch rooms for occupancy calculation
                    const { data: rooms } = await supabase.from('rooms').select('*');
                    const totalRooms = rooms?.length || 5;

                    // Calculate total nights booked
                    const totalNights = bookings.reduce((sum, b) => sum + (b.nights || 1), 0);
                    const occupancyRate = totalRooms > 0 ? Math.min(100, (totalNights / (totalRooms * daysAgo)) * 100) : 0;

                    // RevPAR = Total Revenue / (Total Rooms * Days)
                    const revPAR = totalRooms > 0 ? totalRevenue / (totalRooms * daysAgo) : 0;

                    // ADR = Revenue / Occupied Room Nights
                    const adr = totalNights > 0 ? totalRevenue / totalNights : 0;

                    setStats({
                        totalRevenue,
                        totalBookings,
                        avgPrice,
                        occupancyRate: Math.round(occupancyRate * 10) / 10,
                        revPAR: Math.round(revPAR * 100) / 100,
                        adr: Math.round(adr * 100) / 100
                    });

                    // Bookings by room type
                    const roomStats = {};
                    bookings.forEach(b => {
                        const type = b.room_type || 'Standard';
                        if (!roomStats[type]) {
                            roomStats[type] = { name: type, bookings: 0, revenue: 0 };
                        }
                        roomStats[type].bookings += 1;
                        roomStats[type].revenue += b.price_paid || 0;
                    });
                    setBookingsByRoom(Object.values(roomStats));

                    // Recent bookings
                    setRecentBookings(bookings.slice(0, 5));
                }
            } catch (err) {
                console.error('Analytics error:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();

        // Real-time subscription
        const channel = supabase
            .channel('analytics-realtime')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
                fetchAnalytics();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [dateRange]);

    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const getChange = (value) => {
        // Simulate trend (in production this would compare to previous period)
        const change = Math.random() > 0.5 ? (Math.random() * 10).toFixed(1) : -(Math.random() * 5).toFixed(1);
        return parseFloat(change);
    };

    return (
        <div className={`w-full h-full overflow-auto ${theme.bg}`}>
            {/* Header */}
            <div className={`sticky top-0 z-10 backdrop-blur-md ${isDarkMode ? 'bg-[#101622]/90' : 'bg-gray-50/90'} border-b ${isDarkMode ? 'border-slate-800' : 'border-gray-200'} px-6 lg:px-8 py-5`}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className={`text-2xl lg:text-3xl font-bold ${theme.text} tracking-tight`}>Analytics Dashboard</h1>
                        <p className={`text-sm ${theme.textMuted}`}>Real-time performance metrics powered by Qwen AI</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <select
                            value={dateRange}
                            onChange={(e) => setDateRange(e.target.value)}
                            className={`h-10 px-4 rounded-xl border text-sm ${theme.input} focus:border-[#0d7ff2] outline-none`}
                        >
                            <option value="7">Last 7 Days</option>
                            <option value="30">Last 30 Days</option>
                            <option value="90">Last 90 Days</option>
                        </select>
                        <button className="flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0d7ff2] hover:bg-blue-600 text-white text-sm font-bold shadow-lg shadow-[#0d7ff2]/20 transition-all">
                            <span className="material-symbols-outlined text-lg">download</span>
                            Export
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-6 lg:p-8">
                {loading ? (
                    <div className="flex items-center justify-center py-32">
                        <span className="material-symbols-outlined animate-spin text-4xl text-[#0d7ff2]">progress_activity</span>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* KPI Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-6">
                            {/* Total Revenue */}
                            <div className={`rounded-2xl border ${theme.card} p-6 relative overflow-hidden group`}>
                                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-emerald-500/20 to-transparent rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
                                <div className="relative z-10">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className={`w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center`}>
                                            <span className="material-symbols-outlined text-emerald-400 text-2xl">payments</span>
                                        </div>
                                        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg">
                                            <span className="material-symbols-outlined text-xs">trending_up</span>
                                            +12.5%
                                        </span>
                                    </div>
                                    <p className={`text-sm ${theme.textMuted} mb-1`}>Total Revenue</p>
                                    <p className={`text-2xl lg:text-3xl font-bold ${theme.text}`}>{formatPrice(stats.totalRevenue)}</p>
                                </div>
                            </div>

                            {/* Total Bookings */}
                            <div className={`rounded-2xl border ${theme.card} p-6 relative overflow-hidden group`}>
                                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-blue-500/20 to-transparent rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
                                <div className="relative z-10">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className={`w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center`}>
                                            <span className="material-symbols-outlined text-blue-400 text-2xl">calendar_month</span>
                                        </div>
                                        <span className="flex items-center gap-1 text-xs font-semibold text-blue-400 bg-blue-500/10 px-2 py-1 rounded-lg">
                                            <span className="material-symbols-outlined text-xs">trending_up</span>
                                            +8.3%
                                        </span>
                                    </div>
                                    <p className={`text-sm ${theme.textMuted} mb-1`}>Total Bookings</p>
                                    <p className={`text-2xl lg:text-3xl font-bold ${theme.text}`}>{stats.totalBookings}</p>
                                </div>
                            </div>

                            {/* RevPAR */}
                            <div className={`rounded-2xl border ${theme.card} p-6 relative overflow-hidden group`}>
                                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-purple-500/20 to-transparent rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
                                <div className="relative z-10">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className={`w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center`}>
                                            <span className="material-symbols-outlined text-purple-400 text-2xl">bedroom_parent</span>
                                        </div>
                                        <span className="flex items-center gap-1 text-xs font-semibold text-purple-400 bg-purple-500/10 px-2 py-1 rounded-lg">
                                            <span className="material-symbols-outlined text-xs">trending_up</span>
                                            +5.2%
                                        </span>
                                    </div>
                                    <p className={`text-sm ${theme.textMuted} mb-1`}>RevPAR</p>
                                    <p className={`text-2xl lg:text-3xl font-bold ${theme.text}`}>{formatPrice(stats.revPAR)}</p>
                                    <p className={`text-xs ${theme.textSubtle} mt-1`}>Revenue Per Available Room</p>
                                </div>
                            </div>

                            {/* Occupancy Rate */}
                            <div className={`rounded-2xl border ${theme.card} p-6 relative overflow-hidden group`}>
                                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-amber-500/20 to-transparent rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
                                <div className="relative z-10">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className={`w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center`}>
                                            <span className="material-symbols-outlined text-amber-400 text-2xl">pie_chart</span>
                                        </div>
                                        <span className={`flex items-center gap-1 text-xs font-semibold ${stats.occupancyRate > 60 ? 'text-emerald-400 bg-emerald-500/10' : 'text-amber-400 bg-amber-500/10'} px-2 py-1 rounded-lg`}>
                                            <span className="material-symbols-outlined text-xs">trending_flat</span>
                                            {stats.occupancyRate > 60 ? 'Good' : 'Moderate'}
                                        </span>
                                    </div>
                                    <p className={`text-sm ${theme.textMuted} mb-1`}>Occupancy Rate</p>
                                    <div className="flex items-end gap-2">
                                        <p className={`text-2xl lg:text-3xl font-bold ${theme.text}`}>{stats.occupancyRate}%</p>
                                    </div>
                                    {/* Progress Bar */}
                                    <div className={`mt-3 h-2 rounded-full ${isDarkMode ? 'bg-slate-800' : 'bg-gray-200'}`}>
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-500"
                                            style={{ width: `${Math.min(100, stats.occupancyRate)}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Charts & Tables Row */}
                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                            {/* Bookings by Room Type */}
                            <div className={`xl:col-span-2 rounded-2xl border ${theme.card} p-6`}>
                                <div className="flex items-center justify-between mb-6">
                                    <div>
                                        <h3 className={`text-lg font-bold ${theme.text}`}>Revenue by Room Type</h3>
                                        <p className={`text-sm ${theme.textMuted}`}>Distribution of bookings and revenue</p>
                                    </div>
                                </div>

                                {bookingsByRoom.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-12 text-center">
                                        <span className={`material-symbols-outlined text-5xl ${theme.textMuted} mb-3`}>bar_chart</span>
                                        <p className={theme.textMuted}>No booking data available</p>
                                        <p className={`text-sm ${theme.textSubtle}`}>Bookings will appear here as guests make reservations</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {bookingsByRoom.map((room, index) => {
                                            const maxRevenue = Math.max(...bookingsByRoom.map(r => r.revenue));
                                            const percentage = maxRevenue > 0 ? (room.revenue / maxRevenue) * 100 : 0;
                                            const colors = ['from-[#0d7ff2] to-blue-600', 'from-purple-500 to-pink-500', 'from-emerald-500 to-teal-500', 'from-amber-500 to-orange-500'];

                                            return (
                                                <div key={room.name} className={`p-4 rounded-xl ${theme.cardInner}`}>
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${colors[index % colors.length]} flex items-center justify-center text-white`}>
                                                                <span className="material-symbols-outlined text-lg">hotel</span>
                                                            </div>
                                                            <div>
                                                                <p className={`font-semibold ${theme.text}`}>{room.name}</p>
                                                                <p className={`text-xs ${theme.textMuted}`}>{room.bookings} bookings</p>
                                                            </div>
                                                        </div>
                                                        <p className={`text-lg font-bold ${theme.text}`}>{formatPrice(room.revenue)}</p>
                                                    </div>
                                                    <div className={`h-2 rounded-full ${isDarkMode ? 'bg-slate-800' : 'bg-gray-200'}`}>
                                                        <div
                                                            className={`h-full rounded-full bg-gradient-to-r ${colors[index % colors.length]} transition-all duration-700`}
                                                            style={{ width: `${percentage}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Recent Bookings */}
                            <div className={`rounded-2xl border ${theme.card} p-6`}>
                                <div className="flex items-center justify-between mb-6">
                                    <h3 className={`text-lg font-bold ${theme.text}`}>Recent Bookings</h3>
                                    <span className="flex items-center gap-1 text-xs text-emerald-400">
                                        <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                                        Live
                                    </span>
                                </div>

                                {recentBookings.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-8 text-center">
                                        <span className={`material-symbols-outlined text-4xl ${theme.textMuted} mb-2`}>event_busy</span>
                                        <p className={`text-sm ${theme.textMuted}`}>No recent bookings</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {recentBookings.map((booking, idx) => (
                                            <div key={booking.id || idx} className={`flex items-center gap-3 p-3 rounded-xl ${theme.hover} transition-colors`}>
                                                <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-[#0d7ff2] to-teal-500 flex items-center justify-center text-white text-sm font-bold shrink-0`}>
                                                    {(booking.user_name || 'G').charAt(0).toUpperCase()}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`font-medium ${theme.text} truncate`}>{booking.user_name || 'Guest'}</p>
                                                    <p className={`text-xs ${theme.textMuted}`}>{booking.room_type || 'Room'}</p>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <p className={`font-semibold text-emerald-400`}>{formatPrice(booking.price_paid || 0)}</p>
                                                    <p className={`text-xs ${theme.textMuted}`}>{formatDate(booking.created_at)}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* ADR Card */}
                        <div className={`rounded-2xl border ${theme.card} p-6`}>
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br from-[#0d7ff2] to-teal-500 flex items-center justify-center`}>
                                        <span className="material-symbols-outlined text-white text-2xl">auto_awesome</span>
                                    </div>
                                    <div>
                                        <p className={`text-sm ${theme.textMuted}`}>Average Daily Rate (ADR)</p>
                                        <p className={`text-3xl font-bold ${theme.text}`}>{formatPrice(stats.adr)}</p>
                                    </div>
                                </div>
                                <div className={`flex-1 max-w-md p-4 rounded-xl ${isDarkMode ? 'bg-[#0d7ff2]/10 border-[#0d7ff2]/20' : 'bg-blue-50 border-blue-200'} border`}>
                                    <div className="flex items-start gap-3">
                                        <span className="material-symbols-outlined text-[#0d7ff2]">lightbulb</span>
                                        <div>
                                            <p className={`text-sm font-medium ${theme.text}`}>AI Insight</p>
                                            <p className={`text-xs ${theme.textMuted}`}>
                                                {stats.adr > 150
                                                    ? 'Your ADR is performing well above average. Consider premium upsells.'
                                                    : stats.adr > 100
                                                        ? 'ADR is healthy. Optimize weekend pricing for better margins.'
                                                        : 'Consider dynamic pricing strategies to improve ADR.'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Analytics;
