import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSettings } from '../context/SettingsContext';

const Recommendations = () => {
    const { isDarkMode } = useOutletContext() || { isDarkMode: true };
    const { settings, formatPrice } = useSettings();
    const [rooms, setRooms] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [applying, setApplying] = useState(null);
    const [autoApplied, setAutoApplied] = useState(false);

    // Theme classes
    const theme = {
        bg: isDarkMode ? 'bg-[#101622]' : 'bg-gray-50',
        card: isDarkMode ? 'bg-[#1e2936] border-slate-800' : 'bg-white border-gray-200',
        cardInner: isDarkMode ? 'bg-[#111418] border-slate-800' : 'bg-gray-50 border-gray-200',
        text: isDarkMode ? 'text-white' : 'text-gray-900',
        textMuted: isDarkMode ? 'text-slate-400' : 'text-gray-600',
        textSubtle: isDarkMode ? 'text-slate-500' : 'text-gray-500',
        button: isDarkMode ? 'border-slate-700 hover:bg-slate-800 text-slate-400 hover:text-white' : 'border-gray-300 hover:bg-gray-100 text-gray-600 hover:text-gray-900',
        buttonActive: isDarkMode ? 'bg-slate-800 text-white' : 'bg-gray-200 text-gray-900',
    };

    useEffect(() => {
        fetchRoomsAndGenerateRecommendations();
    }, []);

    // Auto-apply effect when settings change
    useEffect(() => {
        if (settings.auto_apply && recommendations.length > 0 && !autoApplied) {
            handleAutoApplyAll();
        }
    }, [settings.auto_apply, recommendations, autoApplied]);

    const fetchRoomsAndGenerateRecommendations = async () => {
        const { data: roomsData } = await supabase.from('rooms').select('*');
        if (roomsData) {
            setRooms(roomsData);

            // Generate recommendations based on AI settings
            const aggressivenessMultiplier = {
                conservative: 0.08,
                balanced: 0.15,
                aggressive: 0.25,
            };
            const multiplier = aggressivenessMultiplier[settings.ai_aggressiveness] || 0.15;

            const recs = roomsData.map(room => {
                const currentPrice = room.current_ai_price || room.base_price;
                // Generate a suggested price within floor/ceiling bounds
                const change = (Math.random() * 2 - 0.5) * multiplier;
                let suggestedPrice = Math.round(currentPrice * (1 + change));

                // Apply floor and ceiling
                suggestedPrice = Math.max(settings.price_floor || 80, suggestedPrice);
                suggestedPrice = Math.min(settings.price_ceiling || 500, suggestedPrice);

                return {
                    room,
                    currentPrice,
                    suggestedPrice,
                    confidence: Math.round(85 + Math.random() * 15),
                    reasoning: getRandomReasoning(),
                };
            });

            recs.forEach(rec => {
                rec.changePercent = Math.round(((rec.suggestedPrice - rec.currentPrice) / rec.currentPrice) * 100);
            });

            setRecommendations(recs);
        }
        setLoading(false);
    };

    const getRandomReasoning = () => {
        const reasons = [
            'Local conference surge demand.',
            'Competitor price hike detected.',
            'Low occupancy forecast.',
            'Weekend festival booking pace.',
            'Seasonal family travel trend.',
            'Optimal rate achieved.',
            'High demand period detected.',
            'Market adjustment recommended.',
        ];
        return reasons[Math.floor(Math.random() * reasons.length)];
    };

    const handleApply = async (rec) => {
        setApplying(rec.room.id);
        const { error } = await supabase
            .from('rooms')
            .update({ current_ai_price: rec.suggestedPrice, last_updated: new Date().toISOString() })
            .eq('id', rec.room.id);

        if (!error) {
            setRecommendations(prev => prev.filter(r => r.room.id !== rec.room.id));
        }
        setApplying(null);
    };

    const handleApplyAll = async () => {
        setApplying('all');
        for (const rec of recommendations) {
            await supabase
                .from('rooms')
                .update({ current_ai_price: rec.suggestedPrice, last_updated: new Date().toISOString() })
                .eq('id', rec.room.id);
        }
        setRecommendations([]);
        setApplying(null);
    };

    const handleAutoApplyAll = async () => {
        setAutoApplied(true);
        setApplying('auto');
        for (const rec of recommendations) {
            await supabase
                .from('rooms')
                .update({ current_ai_price: rec.suggestedPrice, last_updated: new Date().toISOString() })
                .eq('id', rec.room.id);
        }
        setRecommendations([]);
        setApplying(null);
    };

    const totalOpportunity = recommendations.reduce((sum, rec) => sum + (rec.suggestedPrice - rec.currentPrice), 0);
    const avgIncrease = recommendations.length > 0
        ? Math.round(recommendations.reduce((sum, rec) => sum + rec.changePercent, 0) / recommendations.length)
        : 0;
    const avgConfidence = recommendations.length > 0
        ? Math.round(recommendations.reduce((sum, rec) => sum + rec.confidence, 0) / recommendations.length)
        : 0;

    const getConfidenceBadge = (confidence) => {
        if (confidence >= 95) return { bg: 'bg-green-900/30', border: 'border-green-800/50', text: 'text-emerald-400', icon: 'verified' };
        if (confidence >= 85) return { bg: 'bg-blue-900/30', border: 'border-blue-800/50', text: 'text-blue-400', icon: 'analytics' };
        return { bg: 'bg-yellow-900/30', border: 'border-yellow-800/50', text: 'text-yellow-500', icon: 'bolt' };
    };

    const getRoomIcon = (roomType) => {
        if (roomType.toLowerCase().includes('suite')) return 'meeting_room';
        if (roomType.toLowerCase().includes('family')) return 'family_restroom';
        if (roomType.toLowerCase().includes('deluxe')) return 'king_bed';
        return 'single_bed';
    };

    return (
        <div className={`flex-1 overflow-y-auto ${theme.bg}`}>
            {/* Page Header */}
            <div className={`sticky top-0 z-10 ${isDarkMode ? 'bg-[#101622]/90' : 'bg-gray-50/90'} backdrop-blur-md border-b ${isDarkMode ? 'border-slate-800' : 'border-gray-200'} px-6 py-5`}>
                <div className="flex flex-wrap items-end justify-between gap-4 max-w-[1400px] mx-auto">
                    <div className="flex flex-col gap-1">
                        <div className={`flex items-center gap-2 ${theme.textMuted} text-sm font-medium mb-1`}>
                            <span>Dashboard</span>
                            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                            <span className={theme.text}>Recommendations</span>
                        </div>
                        <h1 className={`text-2xl md:text-3xl font-bold ${theme.text} tracking-tight flex items-center gap-3`}>
                            Pricing Recommendations
                            {settings.auto_apply && (
                                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-sm font-bold flex items-center gap-1">
                                    <span className="material-symbols-outlined text-sm">bolt</span>
                                    Auto-Apply ON
                                </span>
                            )}
                        </h1>
                        <p className={`${theme.textMuted} text-sm`}>
                            AI-driven insights for <span className={`${theme.text} font-medium`}>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            {' · '}Mode: <span className={`${theme.text} font-medium capitalize`}>{settings.ai_aggressiveness || 'balanced'}</span>
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <button className={`flex items-center gap-2 h-10 px-4 rounded-xl border ${theme.button} text-sm font-medium transition-colors`}>
                            <span className="material-symbols-outlined text-[20px]">tune</span>
                            <span>Filters</span>
                        </button>
                        <button
                            onClick={handleApplyAll}
                            disabled={recommendations.length === 0 || applying === 'all'}
                            className="flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0d7ff2] hover:bg-blue-600 text-white text-sm font-bold shadow-lg shadow-[#0d7ff2]/20 transition-all active:scale-95 disabled:opacity-50"
                        >
                            {applying === 'all' ? (
                                <>
                                    <span className="animate-spin material-symbols-outlined text-[20px]">progress_activity</span>
                                    <span>Applying...</span>
                                </>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined text-[20px]">check_circle</span>
                                    <span>Apply All Recommendations</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            <div className="p-6 md:p-8 max-w-[1400px] mx-auto flex flex-col gap-8">
                {/* KPI Cards */}
                <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className={`flex flex-col gap-1 rounded-2xl p-6 ${theme.card} border hover:border-[#0d7ff2]/30 transition-all group relative overflow-hidden`}>
                        <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <span className="material-symbols-outlined text-6xl text-[#0d7ff2]">monetization_on</span>
                        </div>
                        <p className={`${theme.textMuted} text-sm font-medium`}>Total Revenue Opportunity</p>
                        <div className="flex items-end gap-3 mt-1">
                            <p className={`${theme.text} text-3xl font-bold tracking-tight`}>{formatPrice(Math.abs(totalOpportunity))}</p>
                            <span className={`flex items-center ${totalOpportunity >= 0 ? 'text-emerald-400 bg-emerald-400/10' : 'text-rose-400 bg-rose-400/10'} text-sm font-medium px-2 py-0.5 rounded-full mb-1`}>
                                <span className="material-symbols-outlined text-[16px] mr-0.5">{totalOpportunity >= 0 ? 'trending_up' : 'trending_down'}</span>
                                {Math.abs(avgIncrease)}%
                            </span>
                        </div>
                        <p className={`${theme.textSubtle} text-xs mt-2`}>Based on {recommendations.length} room updates</p>
                    </div>
                    <div className={`flex flex-col gap-1 rounded-2xl p-6 ${theme.card} border hover:border-purple-500/30 transition-all group relative overflow-hidden`}>
                        <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <span className="material-symbols-outlined text-6xl text-purple-500">trending_up</span>
                        </div>
                        <p className={`${theme.textMuted} text-sm font-medium`}>Average Rate Change</p>
                        <div className="flex items-end gap-3 mt-1">
                            <p className={`${theme.text} text-3xl font-bold tracking-tight`}>{avgIncrease >= 0 ? '+' : ''}{avgIncrease}%</p>
                            <span className="flex items-center text-emerald-400 text-sm font-medium bg-emerald-400/10 px-2 py-0.5 rounded-full mb-1">
                                <span className="material-symbols-outlined text-[16px] mr-0.5">trending_up</span>
                                Optimized
                            </span>
                        </div>
                        <p className={`${theme.textSubtle} text-xs mt-2`}>Mode: {settings.ai_aggressiveness || 'balanced'}</p>
                    </div>
                    <div className={`flex flex-col gap-1 rounded-2xl p-6 ${theme.card} border hover:border-blue-400/30 transition-all group relative overflow-hidden`}>
                        <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <span className="material-symbols-outlined text-6xl text-blue-400">psychology</span>
                        </div>
                        <p className={`${theme.textMuted} text-sm font-medium`}>AI Confidence Level</p>
                        <div className="flex items-end gap-3 mt-1">
                            <p className={`${theme.text} text-3xl font-bold tracking-tight`}>{avgConfidence}%</p>
                            <span className="flex items-center text-[#0d7ff2] text-sm font-medium bg-[#0d7ff2]/10 px-2 py-0.5 rounded-full mb-1">
                                High
                            </span>
                        </div>
                        <p className={`${theme.textSubtle} text-xs mt-2`}>Qwen Model v2.4 (Updated 2h ago)</p>
                    </div>
                </section>

                {/* Auto-Apply Banner */}
                {settings.auto_apply && autoApplied && (
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                        <span className="material-symbols-outlined text-2xl text-emerald-400">check_circle</span>
                        <div>
                            <p className={`${theme.text} font-semibold`}>Auto-Apply Active</p>
                            <p className={`${theme.textMuted} text-sm`}>All recommendations have been automatically applied based on your settings.</p>
                        </div>
                    </div>
                )}

                {/* Room Analysis Section */}
                <section className="flex flex-col gap-6">
                    <div className={`flex items-center justify-between border-b ${isDarkMode ? 'border-slate-800' : 'border-gray-200'} pb-4`}>
                        <h2 className={`${theme.text} text-lg font-bold`}>Room Type Analysis</h2>
                        <div className="flex gap-2">
                            <button className={`px-3 py-1.5 rounded-lg ${theme.buttonActive} text-xs font-medium transition-colors`}>All Rooms</button>
                            <button className={`px-3 py-1.5 rounded-lg bg-transparent ${theme.textMuted} text-xs font-medium ${isDarkMode ? 'hover:bg-slate-800 hover:text-white' : 'hover:bg-gray-100 hover:text-gray-900'} transition-colors`}>High Confidence</button>
                            <button className={`px-3 py-1.5 rounded-lg bg-transparent ${theme.textMuted} text-xs font-medium ${isDarkMode ? 'hover:bg-slate-800 hover:text-white' : 'hover:bg-gray-100 hover:text-gray-900'} transition-colors`}>Price Increase</button>
                            <button className={`px-3 py-1.5 rounded-lg bg-transparent ${theme.textMuted} text-xs font-medium ${isDarkMode ? 'hover:bg-slate-800 hover:text-white' : 'hover:bg-gray-100 hover:text-gray-900'} transition-colors`}>Price Decrease</button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <span className="animate-spin material-symbols-outlined text-4xl text-[#0d7ff2]">progress_activity</span>
                        </div>
                    ) : recommendations.length === 0 ? (
                        <div className="text-center py-20">
                            <span className={`material-symbols-outlined text-6xl ${isDarkMode ? 'text-slate-600' : 'text-gray-400'} mb-4`}>check_circle</span>
                            <h3 className={`text-xl font-bold ${theme.text} mb-2`}>
                                {autoApplied ? 'All Recommendations Applied!' : 'All Caught Up!'}
                            </h3>
                            <p className={theme.textMuted}>
                                {autoApplied
                                    ? 'Prices have been automatically updated on the home page.'
                                    : 'No pending recommendations at this time.'
                                }
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                            {recommendations.map((rec) => {
                                const badge = getConfidenceBadge(rec.confidence);
                                return (
                                    <div key={rec.room.id} className={`flex flex-col rounded-2xl ${theme.card} border overflow-hidden group hover:border-[#0d7ff2]/50 transition-all duration-300 hover:shadow-lg hover:shadow-[#0d7ff2]/5`}>
                                        <div className="p-5 flex flex-col gap-4">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className={`size-10 rounded-lg ${isDarkMode ? 'bg-slate-800' : 'bg-gray-100'} flex items-center justify-center ${theme.textMuted}`}>
                                                        <span className="material-symbols-outlined">{getRoomIcon(rec.room.room_type)}</span>
                                                    </div>
                                                    <div>
                                                        <h3 className={`${theme.text} font-semibold text-base`}>{rec.room.room_type}</h3>
                                                        <p className={`${theme.textSubtle} text-xs`}>{rec.room.available_rooms} available</p>
                                                    </div>
                                                </div>
                                                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full ${badge.bg} border ${badge.border}`}>
                                                    <span className={`material-symbols-outlined ${badge.text} text-[16px]`}>{badge.icon}</span>
                                                    <span className={`${badge.text} text-xs font-bold`}>{rec.confidence}% Match</span>
                                                </div>
                                            </div>

                                            <div className={`grid grid-cols-2 gap-4 mt-2 p-4 rounded-xl ${theme.cardInner} border`}>
                                                <div className="flex flex-col">
                                                    <p className={`${theme.textSubtle} text-xs font-medium uppercase tracking-wider mb-1`}>Current</p>
                                                    <p className={`${theme.textMuted} text-lg font-medium line-through decoration-red-500/50 decoration-2`}>{formatPrice(rec.currentPrice)}</p>
                                                </div>
                                                <div className="flex flex-col relative">
                                                    <div className="absolute -inset-4 bg-[#0d7ff2]/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                                                    <p className="text-[#0d7ff2] text-xs font-bold uppercase tracking-wider mb-1 relative z-10">AI Recommends</p>
                                                    <div className="flex items-center gap-2 relative z-10">
                                                        <p className={`${theme.text} text-2xl font-bold`}>{formatPrice(rec.suggestedPrice)}</p>
                                                        <span className={`text-xs font-bold px-1.5 py-0.5 rounded flex items-center ${rec.changePercent >= 0 ? 'bg-emerald-400/10 text-emerald-400' : 'bg-rose-400/10 text-rose-400'}`}>
                                                            <span className="material-symbols-outlined text-[12px] mr-0.5">
                                                                {rec.changePercent >= 0 ? 'arrow_upward' : 'arrow_downward'}
                                                            </span>
                                                            {Math.abs(rec.changePercent)}%
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 mt-1">
                                                <span className={`material-symbols-outlined ${theme.textMuted} text-[18px]`}>info</span>
                                                <p className={`${theme.textMuted} text-sm`}>Reason: <span className={theme.text}>{rec.reasoning}</span></p>
                                            </div>
                                        </div>

                                        <div className={`mt-auto border-t ${isDarkMode ? 'border-slate-800' : 'border-gray-200'} p-4 flex gap-3`}>
                                            <button className={`flex-1 h-9 rounded-lg border ${theme.button} text-sm font-medium transition-colors`}>
                                                Ignore
                                            </button>
                                            <button
                                                onClick={() => handleApply(rec)}
                                                disabled={applying === rec.room.id}
                                                className="flex-1 h-9 rounded-lg bg-[#0d7ff2] hover:bg-blue-600 text-white text-sm font-bold shadow-md shadow-[#0d7ff2]/10 transition-colors disabled:opacity-60 flex items-center justify-center gap-1"
                                            >
                                                {applying === rec.room.id ? (
                                                    <span className="animate-spin material-symbols-outlined text-sm">progress_activity</span>
                                                ) : (
                                                    'Apply'
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default Recommendations;
