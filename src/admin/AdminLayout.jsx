import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSettings } from '../context/SettingsContext';

const AdminLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { formatPrice } = useSettings();
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(() => {
        const saved = localStorage.getItem('adminTheme');
        return saved ? saved === 'dark' : true;
    });
    const [showNotifications, setShowNotifications] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [activeFilter, setActiveFilter] = useState('all');

    // Get current user
    const [currentUser] = useState(() => {
        try {
            const auth = localStorage.getItem('adminAuth');
            return auth ? JSON.parse(auth) : { name: 'Admin', role: 'admin' };
        } catch {
            return { name: 'Admin', role: 'admin' };
        }
    });

    // Fetch notifications from bookings
    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const { data: bookings, error } = await supabase
                    .from('bookings')
                    .select('*')
                    .order('created_at', { ascending: false })
                    .limit(20);

                if (!error && bookings) {
                    const notifs = bookings.map(booking => ({
                        id: booking.id,
                        type: 'booking',
                        title: `New Booking`,
                        subtitle: booking.room_type,
                        message: `${booking.user_name} booked for ${booking.price_paid}`,
                        price: booking.price_paid,
                        guestName: booking.user_name,
                        roomType: booking.room_type,
                        time: booking.created_at,
                        read: false
                    }));
                    setNotifications(notifs);
                    setUnreadCount(notifs.filter(n => !n.read).length);
                }
            } catch (err) {
                console.error('Error fetching notifications:', err);
            }
        };

        fetchNotifications();

        // Real-time subscription
        const channel = supabase
            .channel('notifications-channel')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bookings' }, (payload) => {
                const newNotif = {
                    id: payload.new.id,
                    type: 'booking',
                    title: 'New Booking',
                    subtitle: payload.new.room_type,
                    message: `${payload.new.user_name} booked for ${payload.new.price_paid}`,
                    price: payload.new.price_paid,
                    guestName: payload.new.user_name,
                    roomType: payload.new.room_type,
                    time: payload.new.created_at,
                    read: false
                };
                setNotifications(prev => [newNotif, ...prev.slice(0, 19)]);
                setUnreadCount(prev => prev + 1);

                // Play sound notification
                try {
                    const audio = new Audio('/notification.mp3');
                    audio.volume = 0.3;
                    audio.play().catch(() => { });
                } catch { }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    useEffect(() => {
        localStorage.setItem('adminTheme', isDarkMode ? 'dark' : 'light');
        document.documentElement.classList.toggle('light-mode', !isDarkMode);
    }, [isDarkMode]);

    const handleLogout = () => {
        localStorage.removeItem('adminAuth');
        navigate('/login');
    };

    const toggleTheme = () => setIsDarkMode(prev => !prev);

    const markAsRead = (id) => {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
    };

    const markAllRead = () => {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setUnreadCount(0);
    };

    const deleteNotification = (id) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    const clearAllNotifications = () => {
        setNotifications([]);
        setUnreadCount(0);
    };

    const formatTime = (timeStr) => {
        const date = new Date(timeStr);
        const now = new Date();
        const diff = now - date;

        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const isActive = (path) => location.pathname === path;

    const navItems = [
        { path: '/admin', icon: 'edit_square', label: 'Input', fill: true },
        { path: '/admin/recommendations', icon: 'lightbulb', label: 'Recommendations' },
        { path: '/admin/analytics', icon: 'analytics', label: 'Analytics' },
        { path: '/admin/bookings', icon: 'calendar_month', label: 'Bookings' },
        { path: '/admin/settings', icon: 'settings', label: 'Settings' },
        { path: '/admin/ai-agent', icon: 'psychology', label: 'AI Agent', special: true },
    ];

    const filteredNotifications = activeFilter === 'all'
        ? notifications
        : notifications.filter(n => n.type === activeFilter);

    const themeClasses = {
        bg: isDarkMode ? 'bg-[#101622]' : 'bg-gray-50',
        sidebar: isDarkMode ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-gray-200',
        text: isDarkMode ? 'text-white' : 'text-gray-900',
        textMuted: isDarkMode ? 'text-slate-400' : 'text-gray-500',
        border: isDarkMode ? 'border-slate-800' : 'border-gray-200',
        card: isDarkMode ? 'bg-slate-800/30' : 'bg-gray-100',
        hover: isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-gray-100',
    };

    const roleColors = {
        'owner': 'from-amber-500 to-orange-500',
        'admin': 'from-purple-500 to-pink-500',
        'editor': 'from-blue-500 to-cyan-500'
    };

    return (
        <div className={`flex h-screen w-full overflow-hidden ${themeClasses.bg}`}>
            {/* Sidebar Navigation */}
            <aside className={`flex flex-col justify-between border-r ${themeClasses.sidebar} transition-all duration-300 ${sidebarCollapsed ? 'w-20' : 'w-72'}`}>
                <div className="flex flex-col gap-6 p-4">
                    {/* Logo */}
                    <div className={`flex items-center gap-3 ${sidebarCollapsed ? 'justify-center' : 'px-2'}`}>
                        {sidebarCollapsed ? (
                            <div className="flex items-center justify-center rounded-xl bg-gradient-to-br from-[#0d7ff2] to-teal-500 p-2.5">
                                <span className="material-symbols-outlined text-white" style={{ fontSize: '24px' }}>hotel_class</span>
                            </div>
                        ) : (
                            <>
                                <img
                                    src="/logo.png"
                                    alt="RevMax AI"
                                    className="h-12 w-auto object-contain"
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                        e.target.nextSibling.style.display = 'flex';
                                    }}
                                />
                                <div className="hidden items-center gap-3">
                                    <div className="flex items-center justify-center rounded-xl bg-gradient-to-br from-[#0d7ff2] to-teal-500 p-2.5">
                                        <span className="material-symbols-outlined text-white" style={{ fontSize: '24px' }}>hotel_class</span>
                                    </div>
                                    <div>
                                        <h1 className={`text-lg font-bold ${themeClasses.text} tracking-tight`}>RevMax AI</h1>
                                        <p className={`text-xs ${themeClasses.textMuted} font-medium`}>Dynamic Pricing Engine</p>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Navigation */}
                    <nav className="flex flex-col gap-1">
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`group flex items-center gap-3 rounded-xl px-3 py-3 transition-all ${item.special
                                        ? isActive(item.path)
                                            ? 'bg-gradient-to-r from-purple-500 to-[#0d7ff2] text-white shadow-lg shadow-purple-500/20'
                                            : `${isDarkMode ? 'bg-gradient-to-r from-purple-500/10 to-[#0d7ff2]/10 text-purple-400 border border-purple-500/20' : 'bg-purple-50 text-purple-600 border border-purple-200'} hover:from-purple-500/20 hover:to-[#0d7ff2]/20`
                                        : isActive(item.path)
                                            ? 'bg-gradient-to-r from-[#0d7ff2] to-[#0d7ff2]/80 text-white shadow-lg shadow-[#0d7ff2]/20'
                                            : `${themeClasses.textMuted} ${themeClasses.hover}`
                                    } ${sidebarCollapsed ? 'justify-center' : ''}`}
                                title={sidebarCollapsed ? item.label : ''}
                            >
                                <span
                                    className={`material-symbols-outlined ${item.special && !isActive(item.path) ? 'text-purple-400' : ''}`}
                                    style={{
                                        fontSize: '22px',
                                        fontVariationSettings: isActive(item.path) && item.fill ? "'FILL' 1" : "'FILL' 0"
                                    }}
                                >
                                    {item.icon}
                                </span>
                                {!sidebarCollapsed && (
                                    <span className={`text-sm ${isActive(item.path) ? 'font-semibold' : 'font-medium'}`}>
                                        {item.label}
                                    </span>
                                )}
                                {item.special && !sidebarCollapsed && (
                                    <span className="ml-auto text-[10px] font-bold bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded">NEW</span>
                                )}
                            </Link>
                        ))}
                    </nav>

                    {/* AI Status */}
                    {!sidebarCollapsed && (
                        <div className={`bg-gradient-to-br from-[#0d7ff2]/10 to-teal-500/10 border ${isDarkMode ? 'border-[#0d7ff2]/20' : 'border-blue-200'} rounded-xl p-4 mt-2`}>
                            <div className="flex items-center gap-2 mb-2">
                                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className={`text-sm font-semibold ${themeClasses.text}`}>Qwen AI Active</span>
                            </div>
                            <p className={`text-xs ${themeClasses.textMuted}`}>Dynamic pricing engine running with 99.9% uptime.</p>
                        </div>
                    )}
                </div>

                {/* Bottom Section */}
                <div className={`flex flex-col gap-3 border-t ${themeClasses.border} p-4`}>
                    <button
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className={`flex items-center justify-center w-full py-2 rounded-lg ${themeClasses.textMuted} ${themeClasses.hover} transition-colors`}
                    >
                        <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                            {sidebarCollapsed ? 'chevron_right' : 'chevron_left'}
                        </span>
                    </button>

                    {!sidebarCollapsed && (
                        <Link
                            to="/"
                            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 ${themeClasses.textMuted} ${themeClasses.hover} transition-colors`}
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>home</span>
                            <span className="text-sm font-medium">Back to Home</span>
                        </Link>
                    )}

                    {/* User Profile */}
                    <div className={`flex items-center gap-3 p-2 rounded-xl ${themeClasses.card} ${sidebarCollapsed ? 'justify-center' : ''}`}>
                        <div className={`relative h-10 w-10 overflow-hidden rounded-full bg-gradient-to-br ${roleColors[currentUser.role] || roleColors.admin} flex items-center justify-center text-white font-bold shrink-0`}>
                            {(currentUser.name || 'A').charAt(0).toUpperCase()}
                        </div>
                        {!sidebarCollapsed && (
                            <>
                                <div className="flex flex-col flex-1 min-w-0">
                                    <p className={`text-sm font-semibold ${themeClasses.text} truncate`}>{currentUser.name || 'Admin'}</p>
                                    <p className={`text-xs ${themeClasses.textMuted} capitalize`}>{currentUser.role || 'Admin'}</p>
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className={`${themeClasses.textMuted} hover:text-red-400 transition-colors`}
                                    title="Logout"
                                >
                                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>logout</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className={`flex-1 flex flex-col h-full overflow-hidden relative ${themeClasses.bg}`}>
                {/* Top Bar */}
                <header className={`flex items-center justify-between h-16 px-6 lg:px-8 border-b ${themeClasses.border} ${isDarkMode ? 'bg-[#101622]/95' : 'bg-white/95'} backdrop-blur-sm shrink-0`}>
                    <div className="flex items-center gap-4">
                        <h1 className={`text-xl font-bold ${themeClasses.text}`}>
                            {navItems.find(item => isActive(item.path))?.label || 'Dashboard'}
                        </h1>
                        <span className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-200'} border text-emerald-${isDarkMode ? '400' : '600'} text-xs font-medium`}>
                            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Live
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Notification Button */}
                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className={`flex items-center justify-center w-10 h-10 rounded-xl border ${isDarkMode ? 'border-slate-700 text-slate-400 hover:text-white hover:border-slate-600' : 'border-gray-200 text-gray-500 hover:text-gray-900 hover:border-gray-300'} transition-colors relative`}
                            >
                                <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>notifications</span>
                                {unreadCount > 0 && (
                                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center animate-pulse">
                                        {unreadCount > 9 ? '9+' : unreadCount}
                                    </span>
                                )}
                            </button>
                        </div>

                        {/* Theme Toggle */}
                        <button
                            onClick={toggleTheme}
                            className={`flex items-center justify-center w-10 h-10 rounded-xl border ${isDarkMode ? 'border-slate-700 text-slate-400 hover:text-white hover:border-slate-600' : 'border-gray-200 text-gray-500 hover:text-gray-900 hover:border-gray-300'} transition-colors`}
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>
                                {isDarkMode ? 'light_mode' : 'dark_mode'}
                            </span>
                        </button>
                    </div>
                </header>

                {/* Content Area */}
                <div className="flex-1 overflow-auto">
                    <Outlet context={{ isDarkMode, themeClasses }} />
                </div>
            </main>

            {/* Enhanced Notification Panel - Slide Out */}
            {showNotifications && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
                        onClick={() => setShowNotifications(false)}
                    />

                    {/* Panel */}
                    <div className={`fixed right-0 top-0 h-full w-full max-w-md ${isDarkMode ? 'bg-[#1a202c]' : 'bg-white'} border-l ${themeClasses.border} shadow-2xl z-50 flex flex-col animate-slideIn`}>
                        {/* Header */}
                        <div className={`flex items-center justify-between p-5 border-b ${themeClasses.border}`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl ${isDarkMode ? 'bg-[#0d7ff2]/20' : 'bg-blue-100'} flex items-center justify-center`}>
                                    <span className="material-symbols-outlined text-[#0d7ff2]">notifications</span>
                                </div>
                                <div>
                                    <h2 className={`font-bold ${themeClasses.text}`}>Notifications</h2>
                                    <p className={`text-xs ${themeClasses.textMuted}`}>{unreadCount} unread</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowNotifications(false)}
                                className={`p-2 rounded-lg ${themeClasses.hover} ${themeClasses.textMuted}`}
                            >
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        {/* Filter Tabs */}
                        <div className={`flex gap-2 p-4 border-b ${themeClasses.border}`}>
                            {[
                                { id: 'all', label: 'All', icon: 'inbox' },
                                { id: 'booking', label: 'Bookings', icon: 'hotel' },
                            ].map(filter => (
                                <button
                                    key={filter.id}
                                    onClick={() => setActiveFilter(filter.id)}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeFilter === filter.id
                                        ? 'bg-[#0d7ff2] text-white'
                                        : `${themeClasses.textMuted} ${themeClasses.hover}`
                                        }`}
                                >
                                    <span className="material-symbols-outlined text-lg">{filter.icon}</span>
                                    {filter.label}
                                </button>
                            ))}
                        </div>

                        {/* Actions Bar */}
                        <div className={`flex items-center justify-between px-4 py-3 border-b ${themeClasses.border}`}>
                            <button
                                onClick={markAllRead}
                                className="text-[#0d7ff2] text-sm font-medium hover:underline flex items-center gap-1"
                            >
                                <span className="material-symbols-outlined text-sm">done_all</span>
                                Mark all read
                            </button>
                            <button
                                onClick={clearAllNotifications}
                                className={`${themeClasses.textMuted} text-sm hover:text-red-400 flex items-center gap-1`}
                            >
                                <span className="material-symbols-outlined text-sm">delete_sweep</span>
                                Clear all
                            </button>
                        </div>

                        {/* Notifications List */}
                        <div className="flex-1 overflow-auto">
                            {filteredNotifications.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-64 text-center">
                                    <div className={`w-16 h-16 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-gray-100'} flex items-center justify-center mb-4`}>
                                        <span className={`material-symbols-outlined text-3xl ${themeClasses.textMuted}`}>notifications_off</span>
                                    </div>
                                    <p className={`font-medium ${themeClasses.text}`}>No notifications</p>
                                    <p className={`text-sm ${themeClasses.textMuted}`}>You're all caught up!</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/50">
                                    {filteredNotifications.map((notif) => (
                                        <div
                                            key={notif.id}
                                            className={`group p-4 ${themeClasses.hover} transition-colors ${!notif.read ? (isDarkMode ? 'bg-[#0d7ff2]/5' : 'bg-blue-50/50') : ''}`}
                                        >
                                            <div className="flex gap-4">
                                                {/* Icon */}
                                                <div className={`w-12 h-12 rounded-xl shrink-0 flex items-center justify-center ${notif.type === 'booking'
                                                    ? 'bg-emerald-500/20 text-emerald-400'
                                                    : notif.type === 'ai'
                                                        ? 'bg-[#0d7ff2]/20 text-[#0d7ff2]'
                                                        : 'bg-amber-500/20 text-amber-400'
                                                    }`}>
                                                    <span className="material-symbols-outlined">
                                                        {notif.type === 'booking' ? 'hotel' : notif.type === 'ai' ? 'auto_awesome' : 'info'}
                                                    </span>
                                                </div>

                                                {/* Content */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div>
                                                            <p className={`font-semibold ${themeClasses.text}`}>{notif.title}</p>
                                                            <p className={`text-sm ${themeClasses.textMuted}`}>{notif.subtitle}</p>
                                                        </div>
                                                        {!notif.read && (
                                                            <span className="w-2 h-2 rounded-full bg-[#0d7ff2] shrink-0 mt-2" />
                                                        )}
                                                    </div>

                                                    {notif.type === 'booking' && (
                                                        <div className={`mt-2 p-3 rounded-lg ${isDarkMode ? 'bg-slate-800/50' : 'bg-gray-100'}`}>
                                                            <div className="flex items-center justify-between">
                                                                <div className="flex items-center gap-2">
                                                                    <span className={`material-symbols-outlined text-sm ${themeClasses.textMuted}`}>person</span>
                                                                    <span className={`text-sm ${themeClasses.text}`}>{notif.guestName}</span>
                                                                </div>
                                                                <span className="text-emerald-400 font-bold">{formatPrice(notif.price)}</span>
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="flex items-center justify-between mt-3">
                                                        <span className={`text-xs ${themeClasses.textMuted}`}>{formatTime(notif.time)}</span>
                                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                            {!notif.read && (
                                                                <button
                                                                    onClick={() => markAsRead(notif.id)}
                                                                    className={`p-1.5 rounded-lg ${themeClasses.hover} ${themeClasses.textMuted} hover:text-[#0d7ff2]`}
                                                                    title="Mark as read"
                                                                >
                                                                    <span className="material-symbols-outlined text-sm">done</span>
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={() => deleteNotification(notif.id)}
                                                                className={`p-1.5 rounded-lg ${themeClasses.hover} ${themeClasses.textMuted} hover:text-red-400`}
                                                                title="Delete"
                                                            >
                                                                <span className="material-symbols-outlined text-sm">delete</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className={`p-4 border-t ${themeClasses.border}`}>
                            <Link
                                to="/admin/bookings"
                                onClick={() => setShowNotifications(false)}
                                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 text-white font-medium text-sm"
                            >
                                <span className="material-symbols-outlined text-lg">calendar_month</span>
                                View All Bookings
                            </Link>
                        </div>
                    </div>
                </>
            )}

            <style jsx>{`
                @keyframes slideIn {
                    from { transform: translateX(100%); }
                    to { transform: translateX(0); }
                }
                .animate-slideIn {
                    animation: slideIn 0.3s ease-out;
                }
            `}</style>
        </div>
    );
};

export default AdminLayout;
