import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { supabase } from '../lib/supabase';

const Settings = () => {
    const context = useOutletContext();
    const isDarkMode = context?.isDarkMode ?? true;
    const { settings: globalSettings, updateSettings, formatPrice } = useSettings();

    // Get current admin user from localStorage
    const [currentUser] = useState(() => {
        try {
            const auth = localStorage.getItem('adminAuth');
            return auth ? JSON.parse(auth) : { role: 'admin' };
        } catch {
            return { role: 'admin' };
        }
    });

    const isOwner = currentUser.role === 'owner';

    // Active tab
    const [activeTab, setActiveTab] = useState('profile');

    // Toast notification state
    const [toast, setToast] = useState({ show: false, message: '', type: '' });
    const [saving, setSaving] = useState(false);

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
    };

    // Profile State
    const [profile, setProfile] = useState(() => {
        try {
            const saved = localStorage.getItem('revmax_profile');
            return saved ? JSON.parse(saved) : {
                name: currentUser.name || 'Admin User',
                email: currentUser.email || 'admin@revmax.ai',
                phone: '',
                role: currentUser.role || 'admin'
            };
        } catch {
            return { name: 'Admin User', email: 'admin@revmax.ai', phone: '', role: 'admin' };
        }
    });

    // Team Members from Supabase
    const [teamMembers, setTeamMembers] = useState([]);
    const [loadingTeam, setLoadingTeam] = useState(true);
    const [showAddMember, setShowAddMember] = useState(false);
    const [newMember, setNewMember] = useState({ name: '', email: '', phone: '', role: 'editor' });
    const [addingMember, setAddingMember] = useState(false);

    // AI Settings
    const [aiSettings, setAiSettings] = useState({
        aggressiveness: globalSettings.ai_aggressiveness || 'balanced',
        priceFloor: globalSettings.price_floor || 80,
        priceCeiling: globalSettings.price_ceiling || 500,
        autoApply: globalSettings.auto_apply || false
    });

    // General Settings
    const [generalSettings, setGeneralSettings] = useState({
        hotelName: globalSettings.hotel_name || 'RevMax Hotels',
        currency: globalSettings.currency || 'USD',
        timezone: globalSettings.timezone || 'Asia/Kolkata'
    });

    // Fetch team members
    useEffect(() => {
        const fetchTeam = async () => {
            const { data, error } = await supabase
                .from('admin_users')
                .select('*')
                .order('created_at', { ascending: true });

            if (!error && data) {
                setTeamMembers(data);
            }
            setLoadingTeam(false);
        };
        fetchTeam();
    }, []);

    // Sync settings from context
    useEffect(() => {
        setAiSettings({
            aggressiveness: globalSettings.ai_aggressiveness || 'balanced',
            priceFloor: globalSettings.price_floor || 80,
            priceCeiling: globalSettings.price_ceiling || 500,
            autoApply: globalSettings.auto_apply || false
        });
        setGeneralSettings({
            hotelName: globalSettings.hotel_name || 'RevMax Hotels',
            currency: globalSettings.currency || 'USD',
            timezone: globalSettings.timezone || 'Asia/Kolkata'
        });
    }, [globalSettings]);

    const handleProfileSave = () => {
        localStorage.setItem('revmax_profile', JSON.stringify(profile));
        showToast('Profile saved successfully!');
    };

    const handleAISave = async () => {
        setSaving(true);
        const success = await updateSettings({
            ai_aggressiveness: aiSettings.aggressiveness,
            price_floor: aiSettings.priceFloor,
            price_ceiling: aiSettings.priceCeiling,
            auto_apply: aiSettings.autoApply,
        });
        setSaving(false);
        showToast(success ? 'AI settings saved!' : 'Failed to save', success ? 'success' : 'error');
    };

    const handleGeneralSave = async () => {
        setSaving(true);
        const success = await updateSettings({
            hotel_name: generalSettings.hotelName,
            currency: generalSettings.currency,
            timezone: generalSettings.timezone,
        });
        setSaving(false);
        showToast(success ? 'General settings saved!' : 'Failed to save', success ? 'success' : 'error');
    };

    const addTeamMember = async () => {
        if (!newMember.name || !newMember.email) {
            showToast('Name and email are required', 'error');
            return;
        }

        setAddingMember(true);

        // Generate a temporary password
        const tempPassword = Math.random().toString(36).slice(-8) + '_Rev';

        const { data, error } = await supabase
            .from('admin_users')
            .insert({
                name: newMember.name,
                email: newMember.email.toLowerCase(),
                phone: newMember.phone,
                role: newMember.role,
                password_hash: tempPassword, // Will be hashed by trigger
                status: 'pending'
            })
            .select()
            .single();

        if (error) {
            showToast('Failed to add member: ' + error.message, 'error');
        } else {
            setTeamMembers([...teamMembers, data]);

            // Send confirmation email via Supabase Edge Function (simulated)
            try {
                await supabase.functions.invoke('send-team-invite', {
                    body: {
                        email: newMember.email,
                        name: newMember.name,
                        role: newMember.role,
                        tempPassword: tempPassword,
                        invitedBy: currentUser.name
                    }
                });
            } catch (e) {
                console.log('Email notification skipped:', e);
            }

            showToast(`Invitation sent to ${newMember.email}!`);
            setNewMember({ name: '', email: '', phone: '', role: 'editor' });
            setShowAddMember(false);
        }

        setAddingMember(false);
    };

    const removeMember = async (member) => {
        if (member.role === 'owner') {
            showToast('Cannot remove owner', 'error');
            return;
        }

        const { error } = await supabase
            .from('admin_users')
            .delete()
            .eq('id', member.id);

        if (!error) {
            setTeamMembers(teamMembers.filter(m => m.id !== member.id));
            showToast('Member removed');
        } else {
            showToast('Failed to remove member', 'error');
        }
    };

    const roleColors = {
        'owner': 'from-amber-500 to-orange-500',
        'admin': 'from-purple-500 to-pink-500',
        'editor': 'from-blue-500 to-cyan-500'
    };

    const roleBadgeColors = {
        'owner': isDarkMode ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-amber-100 text-amber-700 border-amber-200',
        'admin': isDarkMode ? 'bg-purple-500/20 text-purple-400 border-purple-500/30' : 'bg-purple-100 text-purple-700 border-purple-200',
        'editor': isDarkMode ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' : 'bg-blue-100 text-blue-700 border-blue-200'
    };

    // Theme classes
    const theme = {
        bg: isDarkMode ? 'bg-[#101622]' : 'bg-gray-50',
        card: isDarkMode ? 'bg-[#1a202c] border-slate-800' : 'bg-white border-gray-200',
        cardInner: isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-gray-50 border-gray-200',
        text: isDarkMode ? 'text-white' : 'text-gray-900',
        textMuted: isDarkMode ? 'text-slate-400' : 'text-gray-500',
        textSubtle: isDarkMode ? 'text-slate-500' : 'text-gray-400',
        input: isDarkMode ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400',
        button: isDarkMode ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800' : 'border-gray-300 text-gray-600 hover:text-gray-900 hover:bg-gray-100',
        hover: isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-gray-100',
        divider: isDarkMode ? 'border-slate-800' : 'border-gray-200',
    };

    const tabs = [
        { id: 'profile', label: 'Profile', icon: 'person' },
        { id: 'team', label: 'Team Access', icon: 'group' },
        { id: 'ai', label: 'AI Configuration', icon: 'auto_awesome' },
        { id: 'general', label: 'General', icon: 'settings' },
    ];

    return (
        <div className={`w-full h-full ${theme.bg}`}>
            {/* Toast Notification */}
            {toast.show && (
                <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border ${toast.type === 'error'
                        ? 'bg-red-500/10 border-red-500/20 text-red-400'
                        : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    } backdrop-blur-xl animate-slideIn`}>
                    <span className="material-symbols-outlined">
                        {toast.type === 'error' ? 'error' : 'check_circle'}
                    </span>
                    <span className="font-medium">{toast.message}</span>
                </div>
            )}

            <div className="flex h-full">
                {/* Left Sidebar - Tabs */}
                <div className={`w-64 shrink-0 border-r ${theme.divider} p-6`}>
                    <div className="mb-8">
                        <h1 className={`text-2xl font-bold ${theme.text}`}>Settings</h1>
                        <p className={`text-sm ${theme.textMuted} mt-1`}>Manage your preferences</p>
                    </div>

                    <nav className="space-y-1">
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${activeTab === tab.id
                                        ? 'bg-gradient-to-r from-[#0d7ff2] to-[#0d7ff2]/80 text-white shadow-lg shadow-[#0d7ff2]/20'
                                        : `${theme.textMuted} ${theme.hover}`
                                    }`}
                            >
                                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>{tab.icon}</span>
                                <span className="font-medium">{tab.label}</span>
                            </button>
                        ))}
                    </nav>

                    {/* User Info */}
                    <div className={`mt-8 p-4 rounded-xl ${theme.cardInner} border`}>
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${roleColors[currentUser.role] || roleColors.admin} flex items-center justify-center text-white font-bold text-sm`}>
                                {(currentUser.name || 'A').charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className={`text-sm font-semibold ${theme.text} truncate`}>{currentUser.name || 'Admin'}</p>
                                <p className={`text-xs ${theme.textMuted} capitalize`}>{currentUser.role || 'Admin'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 overflow-auto p-8">
                    <div className="max-w-4xl">
                        {/* Profile Tab */}
                        {activeTab === 'profile' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className={`text-xl font-bold ${theme.text}`}>Profile Settings</h2>
                                        <p className={`text-sm ${theme.textMuted}`}>Manage your personal information</p>
                                    </div>
                                </div>

                                <div className={`rounded-2xl border ${theme.card} p-6`}>
                                    <div className="flex items-center gap-6 mb-8">
                                        <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${roleColors[profile.role] || roleColors.admin} flex items-center justify-center text-white text-2xl font-bold`}>
                                            {profile.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                        </div>
                                        <div>
                                            <h3 className={`text-lg font-semibold ${theme.text}`}>{profile.name}</h3>
                                            <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border capitalize mt-1 ${roleBadgeColors[profile.role] || roleBadgeColors.admin}`}>
                                                {profile.role}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid gap-6">
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Full Name</label>
                                            <input
                                                type="text"
                                                value={profile.name}
                                                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                                                className={`w-full px-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 outline-none transition-all`}
                                            />
                                        </div>

                                        <div className="grid md:grid-cols-2 gap-6">
                                            <div>
                                                <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Email Address</label>
                                                <input
                                                    type="email"
                                                    value={profile.email}
                                                    disabled
                                                    className={`w-full px-4 py-3 rounded-xl border ${theme.input} opacity-60 cursor-not-allowed`}
                                                />
                                            </div>
                                            <div>
                                                <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Phone Number</label>
                                                <input
                                                    type="tel"
                                                    value={profile.phone}
                                                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                                                    placeholder="+91 98765 43210"
                                                    className={`w-full px-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] focus:ring-2 focus:ring-[#0d7ff2]/20 outline-none transition-all`}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-end mt-8">
                                        <button
                                            onClick={handleProfileSave}
                                            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 hover:from-blue-600 hover:to-[#0d7ff2] text-white font-semibold transition-all shadow-lg shadow-[#0d7ff2]/25"
                                        >
                                            <span className="material-symbols-outlined text-lg">save</span>
                                            Save Profile
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Team Tab */}
                        {activeTab === 'team' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className={`text-xl font-bold ${theme.text}`}>Team Access</h2>
                                        <p className={`text-sm ${theme.textMuted}`}>Manage who has access to the admin panel</p>
                                    </div>
                                    {isOwner && (
                                        <button
                                            onClick={() => setShowAddMember(true)}
                                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 text-white font-medium text-sm shadow-lg shadow-[#0d7ff2]/25"
                                        >
                                            <span className="material-symbols-outlined text-lg">person_add</span>
                                            Add Member
                                        </button>
                                    )}
                                </div>

                                {/* Add Member Modal */}
                                {showAddMember && (
                                    <div className={`rounded-2xl border-2 border-dashed ${isDarkMode ? 'border-[#0d7ff2]/30 bg-[#0d7ff2]/5' : 'border-blue-300 bg-blue-50'} p-6`}>
                                        <h3 className={`font-semibold ${theme.text} mb-4`}>Add New Team Member</h3>
                                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                                            <input
                                                type="text"
                                                placeholder="Full Name *"
                                                value={newMember.name}
                                                onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                                                className={`px-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] outline-none`}
                                            />
                                            <input
                                                type="email"
                                                placeholder="Email Address *"
                                                value={newMember.email}
                                                onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                                                className={`px-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] outline-none`}
                                            />
                                            <input
                                                type="tel"
                                                placeholder="Phone Number"
                                                value={newMember.phone}
                                                onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                                                className={`px-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] outline-none`}
                                            />
                                            <select
                                                value={newMember.role}
                                                onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                                                className={`px-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] outline-none`}
                                            >
                                                <option value="editor">Editor</option>
                                                <option value="admin">Admin</option>
                                            </select>
                                        </div>
                                        <div className="flex justify-end gap-3">
                                            <button
                                                onClick={() => setShowAddMember(false)}
                                                className={`px-4 py-2.5 rounded-xl border ${theme.button} font-medium text-sm`}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                onClick={addTeamMember}
                                                disabled={addingMember}
                                                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 text-white font-medium text-sm"
                                            >
                                                {addingMember ? (
                                                    <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                                                ) : (
                                                    <span className="material-symbols-outlined text-lg">send</span>
                                                )}
                                                Send Invitation
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Team List */}
                                <div className={`rounded-2xl border ${theme.card} divide-y ${theme.divider}`}>
                                    {loadingTeam ? (
                                        <div className="p-8 text-center">
                                            <span className="material-symbols-outlined animate-spin text-3xl text-[#0d7ff2]">progress_activity</span>
                                        </div>
                                    ) : teamMembers.length === 0 ? (
                                        <div className="p-8 text-center">
                                            <span className={`material-symbols-outlined text-4xl ${theme.textMuted}`}>group_off</span>
                                            <p className={`mt-2 ${theme.textMuted}`}>No team members found</p>
                                        </div>
                                    ) : (
                                        teamMembers.map((member) => (
                                            <div key={member.id} className={`flex items-center justify-between p-5 ${theme.hover} transition-colors`}>
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${roleColors[member.role] || roleColors.editor} flex items-center justify-center text-white font-bold`}>
                                                        {member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className={`font-semibold ${theme.text}`}>{member.name}</p>
                                                        <p className={`text-sm ${theme.textMuted}`}>{member.email}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${roleBadgeColors[member.role] || roleBadgeColors.editor}`}>
                                                        {member.role}
                                                    </span>
                                                    {member.status === 'pending' && (
                                                        <span className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-400 text-xs">Pending</span>
                                                    )}
                                                    {isOwner && member.role !== 'owner' && (
                                                        <button
                                                            onClick={() => removeMember(member)}
                                                            className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
                                                        >
                                                            <span className="material-symbols-outlined text-lg">delete</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {!isOwner && (
                                    <div className={`flex items-center gap-3 p-4 rounded-xl ${isDarkMode ? 'bg-amber-500/10 border-amber-500/20' : 'bg-amber-50 border-amber-200'} border`}>
                                        <span className="material-symbols-outlined text-amber-400">info</span>
                                        <p className={`text-sm ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                                            Only the owner can add or remove team members.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* AI Tab */}
                        {activeTab === 'ai' && (
                            <div className="space-y-6">
                                <div>
                                    <h2 className={`text-xl font-bold ${theme.text}`}>Qwen AI Configuration</h2>
                                    <p className={`text-sm ${theme.textMuted}`}>Configure how the AI manages pricing recommendations</p>
                                </div>

                                <div className={`rounded-2xl border ${theme.card} p-6 space-y-8`}>
                                    {/* Pricing Aggressiveness */}
                                    <div>
                                        <label className={`block text-sm font-semibold ${theme.text} mb-4`}>Pricing Strategy</label>
                                        <div className="grid grid-cols-3 gap-3">
                                            {['conservative', 'balanced', 'aggressive'].map((mode) => (
                                                <button
                                                    key={mode}
                                                    onClick={() => setAiSettings({ ...aiSettings, aggressiveness: mode })}
                                                    className={`p-4 rounded-xl border-2 transition-all ${aiSettings.aggressiveness === mode
                                                            ? 'border-[#0d7ff2] bg-[#0d7ff2]/10'
                                                            : `${theme.divider} ${theme.hover}`
                                                        }`}
                                                >
                                                    <span className={`material-symbols-outlined text-2xl mb-2 ${aiSettings.aggressiveness === mode ? 'text-[#0d7ff2]' : theme.textMuted
                                                        }`}>
                                                        {mode === 'conservative' ? 'shield' : mode === 'balanced' ? 'balance' : 'trending_up'}
                                                    </span>
                                                    <p className={`font-semibold capitalize ${aiSettings.aggressiveness === mode ? 'text-[#0d7ff2]' : theme.text}`}>
                                                        {mode}
                                                    </p>
                                                    <p className={`text-xs ${theme.textMuted} mt-1`}>
                                                        {mode === 'conservative' ? 'Stable pricing' : mode === 'balanced' ? 'Smart optimization' : 'Max revenue'}
                                                    </p>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Price Boundaries */}
                                    <div className="grid md:grid-cols-2 gap-6">
                                        <div>
                                            <label className={`block text-sm font-semibold ${theme.text} mb-2`}>
                                                Price Floor ({globalSettings.currency || 'USD'})
                                            </label>
                                            <p className={`text-xs ${theme.textMuted} mb-3`}>Minimum price AI can suggest</p>
                                            <div className="relative">
                                                <span className={`absolute left-4 top-1/2 -translate-y-1/2 ${theme.textMuted}`}>
                                                    {globalSettings.currency === 'INR' ? '₹' : globalSettings.currency === 'EUR' ? '€' : '$'}
                                                </span>
                                                <input
                                                    type="number"
                                                    value={aiSettings.priceFloor}
                                                    onChange={(e) => setAiSettings({ ...aiSettings, priceFloor: parseInt(e.target.value) || 0 })}
                                                    className={`w-full pl-10 pr-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] outline-none`}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className={`block text-sm font-semibold ${theme.text} mb-2`}>
                                                Price Ceiling ({globalSettings.currency || 'USD'})
                                            </label>
                                            <p className={`text-xs ${theme.textMuted} mb-3`}>Maximum price AI can suggest</p>
                                            <div className="relative">
                                                <span className={`absolute left-4 top-1/2 -translate-y-1/2 ${theme.textMuted}`}>
                                                    {globalSettings.currency === 'INR' ? '₹' : globalSettings.currency === 'EUR' ? '€' : '$'}
                                                </span>
                                                <input
                                                    type="number"
                                                    value={aiSettings.priceCeiling}
                                                    onChange={(e) => setAiSettings({ ...aiSettings, priceCeiling: parseInt(e.target.value) || 0 })}
                                                    className={`w-full pl-10 pr-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] outline-none`}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Auto Apply Toggle */}
                                    <div className={`flex items-center justify-between p-5 rounded-xl ${theme.cardInner} border`}>
                                        <div className="flex items-center gap-4">
                                            <div className={`w-12 h-12 rounded-xl ${aiSettings.autoApply ? 'bg-emerald-500/20' : 'bg-slate-500/20'} flex items-center justify-center`}>
                                                <span className={`material-symbols-outlined ${aiSettings.autoApply ? 'text-emerald-400' : theme.textMuted}`}>
                                                    auto_awesome
                                                </span>
                                            </div>
                                            <div>
                                                <p className={`font-semibold ${theme.text}`}>Auto-Apply Recommendations</p>
                                                <p className={`text-sm ${theme.textMuted}`}>Automatically update prices based on AI suggestions</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setAiSettings({ ...aiSettings, autoApply: !aiSettings.autoApply })}
                                            className={`relative w-14 h-7 rounded-full transition-colors ${aiSettings.autoApply ? 'bg-emerald-500' : isDarkMode ? 'bg-slate-700' : 'bg-gray-300'}`}
                                        >
                                            <div className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all shadow ${aiSettings.autoApply ? 'left-8' : 'left-1'}`} />
                                        </button>
                                    </div>

                                    <div className="flex justify-end">
                                        <button
                                            onClick={handleAISave}
                                            disabled={saving}
                                            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 text-white font-semibold shadow-lg shadow-[#0d7ff2]/25"
                                        >
                                            {saving ? (
                                                <span className="material-symbols-outlined animate-spin">progress_activity</span>
                                            ) : (
                                                <span className="material-symbols-outlined">save</span>
                                            )}
                                            Save AI Settings
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* General Tab */}
                        {activeTab === 'general' && (
                            <div className="space-y-6">
                                <div>
                                    <h2 className={`text-xl font-bold ${theme.text}`}>General Settings</h2>
                                    <p className={`text-sm ${theme.textMuted}`}>Configure your hotel and display preferences</p>
                                </div>

                                <div className={`rounded-2xl border ${theme.card} p-6 space-y-6`}>
                                    <div>
                                        <label className={`block text-sm font-semibold ${theme.text} mb-2`}>Hotel Name</label>
                                        <input
                                            type="text"
                                            value={generalSettings.hotelName}
                                            onChange={(e) => setGeneralSettings({ ...generalSettings, hotelName: e.target.value })}
                                            className={`w-full px-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] outline-none`}
                                        />
                                    </div>

                                    <div className="grid md:grid-cols-2 gap-6">
                                        <div>
                                            <label className={`block text-sm font-semibold ${theme.text} mb-2`}>Currency</label>
                                            <select
                                                value={generalSettings.currency}
                                                onChange={(e) => setGeneralSettings({ ...generalSettings, currency: e.target.value })}
                                                className={`w-full px-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] outline-none`}
                                            >
                                                <option value="USD">USD ($)</option>
                                                <option value="EUR">EUR (€)</option>
                                                <option value="GBP">GBP (£)</option>
                                                <option value="INR">INR (₹)</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className={`block text-sm font-semibold ${theme.text} mb-2`}>Timezone</label>
                                            <select
                                                value={generalSettings.timezone}
                                                onChange={(e) => setGeneralSettings({ ...generalSettings, timezone: e.target.value })}
                                                className={`w-full px-4 py-3 rounded-xl border ${theme.input} focus:border-[#0d7ff2] outline-none`}
                                            >
                                                <option value="Asia/Kolkata">India (IST)</option>
                                                <option value="America/New_York">Eastern (EST)</option>
                                                <option value="America/Los_Angeles">Pacific (PST)</option>
                                                <option value="Europe/London">London (GMT)</option>
                                                <option value="Europe/Paris">Paris (CET)</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="flex justify-end">
                                        <button
                                            onClick={handleGeneralSave}
                                            disabled={saving}
                                            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 text-white font-semibold shadow-lg shadow-[#0d7ff2]/25"
                                        >
                                            {saving ? (
                                                <span className="material-symbols-outlined animate-spin">progress_activity</span>
                                            ) : (
                                                <span className="material-symbols-outlined">save</span>
                                            )}
                                            Save General Settings
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style jsx>{`
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                .animate-slideIn {
                    animation: slideIn 0.3s ease-out;
                }
            `}</style>
        </div>
    );
};

export default Settings;
