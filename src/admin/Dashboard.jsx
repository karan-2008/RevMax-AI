import React, { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSettings } from '../context/SettingsContext';

const Dashboard = () => {
    const { isDarkMode } = useOutletContext() || { isDarkMode: true };
    const { formatPrice, settings, getCurrencySymbol } = useSettings();

    // State
    const [rooms, setRooms] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [recommendation, setRecommendation] = useState(null);
    const [recentInputs, setRecentInputs] = useState([]);
    const [liveStats, setLiveStats] = useState({ totalBookings: 0, todayRevenue: 0, avgOccupancy: 0 });
    const [toast, setToast] = useState(null);

    // Form inputs
    const [formData, setFormData] = useState({
        occupancyRate: '70',
        adr: '150',
        localEvent: '',
        eventImpact: 'Medium Impact',
        competitorRate: '140',
        season: 'regular',
        demandForecast: 'stable'
    });

    // Theme
    const theme = {
        bg: isDarkMode ? 'bg-[#101622]' : 'bg-gray-50',
        card: isDarkMode ? 'bg-[#1a202c] border-slate-800' : 'bg-white border-gray-200',
        cardHover: isDarkMode ? 'hover:border-slate-700' : 'hover:border-gray-300',
        text: isDarkMode ? 'text-white' : 'text-gray-900',
        textMuted: isDarkMode ? 'text-slate-400' : 'text-gray-600',
        textSubtle: isDarkMode ? 'text-slate-500' : 'text-gray-500',
        input: isDarkMode ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500' : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400',
        divider: isDarkMode ? 'border-slate-800' : 'border-gray-200',
    };

    // Show toast notification
    const showToast = (message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    // Fetch rooms and recent inputs
    const fetchData = useCallback(async () => {
        try {
            // Fetch rooms
            const { data: roomsData } = await supabase.from('rooms').select('*');
            if (roomsData) {
                setRooms(roomsData);
                if (roomsData.length > 0 && !selectedRoom) setSelectedRoom(roomsData[0]);
            }

            // Fetch recent price inputs
            const { data: inputsData } = await supabase
                .from('pricing_inputs')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(10);
            if (inputsData) setRecentInputs(inputsData);

            // Fetch live stats from bookings
            const today = new Date().toISOString().split('T')[0];
            const { data: bookings } = await supabase.from('bookings').select('*');
            if (bookings) {
                const todayBookings = bookings.filter(b => b.created_at?.startsWith(today));
                const totalRooms = roomsData?.reduce((sum, r) => sum + (r.total_rooms || 0), 0) || 10;
                const bookedRooms = bookings.filter(b => b.status === 'confirmed' || b.status === 'checked-in').length;

                setLiveStats({
                    totalBookings: bookings.length,
                    todayRevenue: todayBookings.reduce((sum, b) => sum + (b.price_paid || 0), 0),
                    avgOccupancy: Math.round((bookedRooms / totalRooms) * 100)
                });
            }
        } catch (err) {
            console.error('Fetch error:', err);
        }
    }, [selectedRoom]);

    useEffect(() => {
        fetchData();

        // Real-time subscription
        const channel = supabase
            .channel('dashboard-realtime')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, fetchData)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'pricing_inputs' }, fetchData)
            .subscribe();

        return () => supabase.removeChannel(channel);
    }, [fetchData]);

    // AI Pricing Calculation
    const calculateAIPrice = () => {
        if (!selectedRoom) return null;

        const basePrice = selectedRoom.base_price || 100;
        const occupancy = parseFloat(formData.occupancyRate) || 70;
        const competitorAvg = parseFloat(formData.competitorRate) || basePrice;
        const adr = parseFloat(formData.adr) || basePrice;

        // Impact factors
        let multiplier = 1;

        // Occupancy factor (high demand = higher price)
        if (occupancy >= 90) multiplier += 0.35;
        else if (occupancy >= 80) multiplier += 0.25;
        else if (occupancy >= 70) multiplier += 0.15;
        else if (occupancy >= 50) multiplier += 0.05;
        else if (occupancy < 40) multiplier -= 0.15;

        // Season factor
        if (formData.season === 'peak') multiplier += 0.20;
        else if (formData.season === 'low') multiplier -= 0.15;

        // Event factor
        if (formData.eventImpact === 'High Impact') multiplier += 0.25;
        else if (formData.eventImpact === 'Medium Impact') multiplier += 0.10;

        // Demand forecast
        if (formData.demandForecast === 'increasing') multiplier += 0.10;
        else if (formData.demandForecast === 'decreasing') multiplier -= 0.10;

        // Competitor adjustment
        const competitorDiff = (competitorAvg - basePrice) / basePrice;
        multiplier += competitorDiff * 0.3; // 30% weight to competitor pricing

        // Apply price floor/ceiling from settings
        const priceFloor = settings?.priceFloor || 50;
        const priceCeiling = settings?.priceCeiling || 1000;
        const aggressiveness = (settings?.aiAggressiveness || 50) / 100;

        // Adjust multiplier based on aggressiveness
        multiplier = 1 + (multiplier - 1) * (0.5 + aggressiveness * 0.5);

        let suggestedPrice = Math.round(basePrice * multiplier);
        suggestedPrice = Math.max(priceFloor, Math.min(priceCeiling, suggestedPrice));

        const changePercent = Math.round(((suggestedPrice - basePrice) / basePrice) * 100);
        const confidence = Math.min(95, Math.max(60, 75 + (occupancy > 70 ? 10 : 0) + (formData.localEvent ? 5 : 0)));

        return {
            suggestedPrice,
            changePercent,
            confidence,
            reasoning: generateReasoning(occupancy, formData.season, formData.eventImpact, changePercent)
        };
    };

    const generateReasoning = (occupancy, season, eventImpact, changePercent) => {
        let reasons = [];
        if (occupancy >= 80) reasons.push(`High occupancy (${occupancy}%) signals strong demand`);
        else if (occupancy < 50) reasons.push(`Low occupancy (${occupancy}%) suggests need for competitive pricing`);
        if (season === 'peak') reasons.push('Peak season premium applies');
        if (season === 'low') reasons.push('Low season discount applied to boost bookings');
        if (eventImpact === 'High Impact') reasons.push('Local event driving high demand');
        if (eventImpact === 'Medium Impact') reasons.push('Moderate event impact factored in');

        if (reasons.length === 0) reasons.push('Standard market conditions, maintaining competitive pricing');

        return reasons.join('. ') + '.';
    };

    // Generate AI Price
    const handleGeneratePrice = () => {
        if (!selectedRoom) return;
        setLoading(true);

        setTimeout(() => {
            const result = calculateAIPrice();
            setRecommendation(result);
            setLoading(false);
        }, 800); // Simulate AI processing
    };

    // Save Input & Apply Price
    const handleSaveAndApply = async () => {
        if (!selectedRoom || !recommendation) return;
        setSaving(true);

        try {
            // Save the pricing input
            const { error: inputError } = await supabase.from('pricing_inputs').insert({
                room_id: selectedRoom.id,
                room_type: selectedRoom.room_type,
                occupancy_rate: parseFloat(formData.occupancyRate),
                adr: parseFloat(formData.adr),
                competitor_rate: parseFloat(formData.competitorRate),
                event_name: formData.localEvent,
                event_impact: formData.eventImpact,
                season: formData.season,
                ai_recommended_price: recommendation.suggestedPrice,
                ai_confidence: recommendation.confidence,
                ai_reasoning: recommendation.reasoning,
                applied: true,
                applied_at: new Date().toISOString()
            });

            if (inputError) throw inputError;

            // Update room price
            const { error: roomError } = await supabase
                .from('rooms')
                .update({
                    current_ai_price: recommendation.suggestedPrice,
                    last_updated: new Date().toISOString()
                })
                .eq('id', selectedRoom.id);

            if (roomError) throw roomError;

            showToast(`Price updated to ${formatPrice(recommendation.suggestedPrice)} for ${selectedRoom.room_type}!`);
            setRecommendation(null);
            fetchData();
        } catch (err) {
            console.error('Save error:', err);
            showToast('Failed to save. Please try again.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Save Input Only (Draft)
    const handleSaveDraft = async () => {
        if (!selectedRoom) return;
        setSaving(true);

        try {
            const result = calculateAIPrice();

            await supabase.from('pricing_inputs').insert({
                room_id: selectedRoom.id,
                room_type: selectedRoom.room_type,
                occupancy_rate: parseFloat(formData.occupancyRate),
                adr: parseFloat(formData.adr),
                competitor_rate: parseFloat(formData.competitorRate),
                event_name: formData.localEvent,
                event_impact: formData.eventImpact,
                season: formData.season,
                ai_recommended_price: result?.suggestedPrice,
                ai_confidence: result?.confidence,
                ai_reasoning: result?.reasoning,
                applied: false
            });

            showToast('Draft saved successfully!');
            fetchData();
        } catch (err) {
            console.error('Save draft error:', err);
            showToast('Failed to save draft.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Apply All Room Prices
    const handleApplyAllPrices = async () => {
        if (!rooms.length) return;
        setSaving(true);

        try {
            for (const room of rooms) {
                const tempSelectedRoom = room;
                const basePrice = room.base_price || 100;
                const occupancy = parseFloat(formData.occupancyRate) || 70;

                let multiplier = 1;
                if (occupancy >= 90) multiplier += 0.35;
                else if (occupancy >= 80) multiplier += 0.25;
                else if (occupancy >= 70) multiplier += 0.15;
                else if (occupancy >= 50) multiplier += 0.05;
                else if (occupancy < 40) multiplier -= 0.15;

                if (formData.season === 'peak') multiplier += 0.20;
                else if (formData.season === 'low') multiplier -= 0.15;

                if (formData.eventImpact === 'High Impact') multiplier += 0.25;
                else if (formData.eventImpact === 'Medium Impact') multiplier += 0.10;

                const suggestedPrice = Math.round(basePrice * multiplier);

                await supabase.from('rooms').update({
                    current_ai_price: suggestedPrice,
                    last_updated: new Date().toISOString()
                }).eq('id', room.id);
            }

            showToast(`Prices updated for all ${rooms.length} room types!`);
            fetchData();
        } catch (err) {
            console.error('Batch update error:', err);
            showToast('Failed to update all prices.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const updateForm = (key, value) => {
        setFormData(prev => ({ ...prev, [key]: value }));
        setRecommendation(null); // Clear recommendation when inputs change
    };

    return (
        <div className={`w-full h-full overflow-auto ${theme.bg}`}>
            {/* Toast Notification */}
            {toast && (
                <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-slideIn ${toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'
                    } text-white font-medium`}>
                    <span className="material-symbols-outlined text-lg">
                        {toast.type === 'error' ? 'error' : 'check_circle'}
                    </span>
                    {toast.message}
                </div>
            )}

            {/* Header */}
            <div className={`sticky top-0 z-10 backdrop-blur-md ${isDarkMode ? 'bg-[#101622]/90' : 'bg-gray-50/90'} border-b ${theme.divider} px-6 lg:px-8 py-5`}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h1 className={`text-2xl lg:text-3xl font-bold ${theme.text}`}>Input Panel</h1>
                            <span className="flex items-center gap-1 text-xs bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-full">
                                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                                Live
                            </span>
                        </div>
                        <p className={`text-sm ${theme.textMuted}`}>Configure metrics for AI-powered dynamic pricing</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={handleApplyAllPrices}
                            disabled={saving}
                            className={`flex items-center gap-2 h-10 px-4 rounded-xl border transition-all ${theme.card} ${theme.textMuted} hover:border-[#0d7ff2] hover:text-[#0d7ff2]`}
                        >
                            <span className="material-symbols-outlined text-lg">auto_mode</span>
                            <span className="hidden sm:inline">Apply All</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="p-6 lg:p-8">
                {/* Live Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
                    <div className={`rounded-2xl border ${theme.card} p-5 group hover:border-[#0d7ff2]/50 transition-all`}>
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-xl bg-[#0d7ff2]/20 flex items-center justify-center">
                                <span className="material-symbols-outlined text-[#0d7ff2]">bed</span>
                            </div>
                            <p className={`text-sm font-medium ${theme.textMuted}`}>Current Occupancy</p>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className={`text-3xl font-bold ${theme.text}`}>{liveStats.avgOccupancy || formData.occupancyRate}%</span>
                            <span className="text-xs font-medium text-emerald-400">Live</span>
                        </div>
                    </div>

                    <div className={`rounded-2xl border ${theme.card} p-5 group hover:border-emerald-500/50 transition-all`}>
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                                <span className="material-symbols-outlined text-emerald-500">payments</span>
                            </div>
                            <p className={`text-sm font-medium ${theme.textMuted}`}>Today's Revenue</p>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className={`text-3xl font-bold ${theme.text}`}>{formatPrice(liveStats.todayRevenue)}</span>
                        </div>
                    </div>

                    <div className={`rounded-2xl border ${theme.card} p-5 group hover:border-purple-500/50 transition-all`}>
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                                <span className="material-symbols-outlined text-purple-500">calendar_month</span>
                            </div>
                            <p className={`text-sm font-medium ${theme.textMuted}`}>Total Bookings</p>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className={`text-3xl font-bold ${theme.text}`}>{liveStats.totalBookings}</span>
                        </div>
                    </div>

                    <div className={`rounded-2xl border ${theme.card} p-5 group hover:border-amber-500/50 transition-all`}>
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                                <span className="material-symbols-outlined text-amber-500">trending_up</span>
                            </div>
                            <p className={`text-sm font-medium ${theme.textMuted}`}>Competitor Avg</p>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className={`text-3xl font-bold ${theme.text}`}>{getCurrencySymbol()}{formData.competitorRate}</span>
                        </div>
                    </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    {/* Input Form - 2 columns */}
                    <div className="xl:col-span-2 space-y-6">
                        {/* Data Entry Card */}
                        <div className={`rounded-2xl border ${theme.card} overflow-hidden`}>
                            <div className={`flex items-center justify-between px-6 py-4 border-b ${theme.divider}`}>
                                <div>
                                    <h2 className={`text-lg font-bold ${theme.text}`}>Pricing Configuration</h2>
                                    <p className={`text-sm ${theme.textMuted}`}>Enter market data for AI price calculation</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-1 rounded">
                                        {formData.season.toUpperCase()} SEASON
                                    </span>
                                </div>
                            </div>

                            <div className="p-6 space-y-6">
                                {/* Room Selection */}
                                <div>
                                    <label className={`block text-sm font-semibold uppercase tracking-wider ${theme.textSubtle} mb-3`}>Room Selection</label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Room Type</label>
                                            <select
                                                value={selectedRoom?.id || ''}
                                                onChange={(e) => setSelectedRoom(rooms.find(r => r.id === e.target.value))}
                                                className={`w-full h-11 rounded-xl border px-4 text-sm focus:border-[#0d7ff2] focus:ring-1 focus:ring-[#0d7ff2] outline-none transition ${theme.input}`}
                                            >
                                                {rooms.map(room => (
                                                    <option key={room.id} value={room.id}>{room.room_type} - Base: {getCurrencySymbol()}{room.base_price}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Season</label>
                                            <select
                                                value={formData.season}
                                                onChange={(e) => updateForm('season', e.target.value)}
                                                className={`w-full h-11 rounded-xl border px-4 text-sm focus:border-[#0d7ff2] focus:ring-1 focus:ring-[#0d7ff2] outline-none transition ${theme.input}`}
                                            >
                                                <option value="peak">Peak Season 🔥</option>
                                                <option value="regular">Regular Season</option>
                                                <option value="low">Low Season ❄️</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className={`border-t ${theme.divider}`} />

                                {/* Market Metrics */}
                                <div>
                                    <label className={`block text-sm font-semibold uppercase tracking-wider ${theme.textSubtle} mb-3`}>Market Metrics</label>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Occupancy Rate (%)</label>
                                            <div className="relative">
                                                <span className={`absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-lg ${theme.textMuted}`}>percent</span>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    value={formData.occupancyRate}
                                                    onChange={(e) => updateForm('occupancyRate', e.target.value)}
                                                    className={`w-full h-11 rounded-xl border pl-10 pr-4 text-sm focus:border-[#0d7ff2] focus:ring-1 focus:ring-[#0d7ff2] outline-none transition ${theme.input}`}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Current ADR ({getCurrencySymbol()})</label>
                                            <div className="relative">
                                                <span className={`absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-lg ${theme.textMuted}`}>attach_money</span>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={formData.adr}
                                                    onChange={(e) => updateForm('adr', e.target.value)}
                                                    className={`w-full h-11 rounded-xl border pl-10 pr-4 text-sm focus:border-[#0d7ff2] focus:ring-1 focus:ring-[#0d7ff2] outline-none transition ${theme.input}`}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Competitor Avg ({getCurrencySymbol()})</label>
                                            <div className="relative">
                                                <span className={`absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-lg ${theme.textMuted}`}>storefront</span>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={formData.competitorRate}
                                                    onChange={(e) => updateForm('competitorRate', e.target.value)}
                                                    className={`w-full h-11 rounded-xl border pl-10 pr-4 text-sm focus:border-[#0d7ff2] focus:ring-1 focus:ring-[#0d7ff2] outline-none transition ${theme.input}`}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className={`border-t ${theme.divider}`} />

                                {/* Event & Demand Context */}
                                <div>
                                    <label className={`block text-sm font-semibold uppercase tracking-wider ${theme.textSubtle} mb-3`}>Event & Demand Context</label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Local Event (Optional)</label>
                                            <div className="relative">
                                                <span className={`absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-lg ${theme.textMuted}`}>celebration</span>
                                                <input
                                                    type="text"
                                                    value={formData.localEvent}
                                                    onChange={(e) => updateForm('localEvent', e.target.value)}
                                                    placeholder="e.g., Tech Conference, Music Festival"
                                                    className={`w-full h-11 rounded-xl border pl-10 pr-4 text-sm focus:border-[#0d7ff2] focus:ring-1 focus:ring-[#0d7ff2] outline-none transition ${theme.input}`}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Event Impact Level</label>
                                            <select
                                                value={formData.eventImpact}
                                                onChange={(e) => updateForm('eventImpact', e.target.value)}
                                                className={`w-full h-11 rounded-xl border px-4 text-sm focus:border-[#0d7ff2] focus:ring-1 focus:ring-[#0d7ff2] outline-none transition ${theme.input}`}
                                            >
                                                <option>High Impact</option>
                                                <option>Medium Impact</option>
                                                <option>Low Impact</option>
                                                <option>No Event</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="mt-4">
                                        <label className={`block text-sm font-medium ${theme.textMuted} mb-2`}>Demand Forecast</label>
                                        <div className="flex gap-3">
                                            {['decreasing', 'stable', 'increasing'].map((forecast) => (
                                                <button
                                                    key={forecast}
                                                    onClick={() => updateForm('demandForecast', forecast)}
                                                    className={`flex-1 h-10 rounded-xl border text-sm font-medium transition-all ${formData.demandForecast === forecast
                                                        ? 'bg-[#0d7ff2] border-[#0d7ff2] text-white'
                                                        : `${theme.card} ${theme.textMuted} hover:border-[#0d7ff2]`
                                                        }`}
                                                >
                                                    {forecast === 'increasing' && '📈 '}
                                                    {forecast === 'stable' && '➡️ '}
                                                    {forecast === 'decreasing' && '📉 '}
                                                    {forecast.charAt(0).toUpperCase() + forecast.slice(1)}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className={`flex flex-wrap items-center justify-end gap-3 pt-4 border-t ${theme.divider}`}>
                                    <button
                                        onClick={handleSaveDraft}
                                        disabled={saving}
                                        className={`h-11 px-5 rounded-xl border text-sm font-medium transition-all ${theme.card} ${theme.textMuted} hover:border-slate-600`}
                                    >
                                        Save Draft
                                    </button>
                                    <button
                                        onClick={handleGeneratePrice}
                                        disabled={loading || !selectedRoom}
                                        className="h-11 px-6 rounded-xl bg-[#0d7ff2] text-white text-sm font-bold shadow-lg shadow-[#0d7ff2]/30 hover:bg-blue-600 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
                                    >
                                        {loading ? (
                                            <>
                                                <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                                                Calculating...
                                            </>
                                        ) : (
                                            <>
                                                <span className="material-symbols-outlined text-lg">auto_awesome</span>
                                                Generate AI Price
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* AI Recommendation Result */}
                        {recommendation && (
                            <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-900/30 to-slate-900 p-6 shadow-xl animate-fadeIn">
                                <div className="flex items-start justify-between mb-5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                                            <span className="material-symbols-outlined text-emerald-400 text-2xl">psychology</span>
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-white">AI Recommendation</h3>
                                            <p className="text-sm text-slate-400">For {selectedRoom?.room_type}</p>
                                        </div>
                                    </div>
                                    <span className="bg-emerald-500/20 text-emerald-400 text-sm font-bold px-3 py-1 rounded-full flex items-center gap-1">
                                        <span className="material-symbols-outlined text-sm">verified</span>
                                        {recommendation.confidence}% Confidence
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-4 mb-5">
                                    <div className={`p-4 rounded-xl ${isDarkMode ? 'bg-slate-800/50' : 'bg-gray-100'}`}>
                                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1">Current Price</p>
                                        <p className="text-2xl font-bold text-slate-400 line-through">{formatPrice(selectedRoom?.current_ai_price || selectedRoom?.base_price)}</p>
                                    </div>
                                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Recommended</p>
                                        <div className="flex items-center gap-2">
                                            <p className="text-2xl font-bold text-white">{formatPrice(recommendation.suggestedPrice)}</p>
                                            <span className={`text-xs font-bold px-2 py-0.5 rounded flex items-center ${recommendation.changePercent >= 0
                                                ? 'bg-emerald-500/20 text-emerald-400'
                                                : 'bg-rose-500/20 text-rose-400'
                                                }`}>
                                                <span className="material-symbols-outlined text-xs mr-0.5">
                                                    {recommendation.changePercent >= 0 ? 'arrow_upward' : 'arrow_downward'}
                                                </span>
                                                {Math.abs(recommendation.changePercent)}%
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className={`p-4 rounded-xl ${isDarkMode ? 'bg-slate-800/30' : 'bg-gray-100'} mb-5`}>
                                    <p className="text-sm text-slate-300">
                                        <span className="font-semibold text-white">Reasoning: </span>
                                        {recommendation.reasoning}
                                    </p>
                                </div>

                                <button
                                    onClick={handleSaveAndApply}
                                    disabled={saving}
                                    className="w-full h-12 rounded-xl bg-emerald-500 text-white text-sm font-bold hover:bg-emerald-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {saving ? (
                                        <>
                                            <span className="material-symbols-outlined animate-spin">progress_activity</span>
                                            Applying...
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-symbols-outlined">check_circle</span>
                                            Save & Apply Price
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Right Column - History & Insights */}
                    <div className="space-y-6">
                        {/* Recent Price Changes */}
                        <div className={`rounded-2xl border ${theme.card} overflow-hidden`}>
                            <div className={`flex items-center justify-between px-5 py-4 border-b ${theme.divider}`}>
                                <h3 className={`font-bold ${theme.text}`}>Recent Price Changes</h3>
                                <span className={`text-xs ${theme.textMuted}`}>{recentInputs.length} entries</span>
                            </div>
                            <div className="max-h-[350px] overflow-y-auto">
                                {recentInputs.length === 0 ? (
                                    <div className="p-8 text-center">
                                        <span className={`material-symbols-outlined text-4xl ${theme.textMuted} mb-2`}>history</span>
                                        <p className={`text-sm ${theme.textMuted}`}>No price changes yet</p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-800">
                                        {recentInputs.map((input, idx) => (
                                            <div key={input.id || idx} className={`px-5 py-3 ${theme.hover} transition-colors`}>
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className={`text-sm font-medium ${theme.text}`}>{input.room_type || 'Room'}</span>
                                                    <span className={`text-xs font-bold ${input.applied ? 'text-emerald-400' : 'text-amber-400'}`}>
                                                        {input.applied ? 'Applied' : 'Draft'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className={`text-xs ${theme.textMuted}`}>
                                                        {new Date(input.created_at).toLocaleDateString()} • {input.occupancy_rate}% occ
                                                    </span>
                                                    <span className={`text-sm font-bold ${theme.text}`}>
                                                        {formatPrice(input.ai_recommended_price)}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* AI Strategy Insight */}
                        <div className="rounded-2xl bg-gradient-to-br from-indigo-900/80 to-slate-900 p-6 text-white relative overflow-hidden">
                            <div className="absolute -top-6 -right-6 w-32 h-32 bg-[#0d7ff2]/20 rounded-full blur-3xl" />
                            <div className="relative z-10">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                                        <span className="material-symbols-outlined text-yellow-300">auto_awesome</span>
                                    </div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">AI Strategy</span>
                                </div>
                                <h4 className="text-lg font-bold mb-2">Today's Pricing Tip</h4>
                                <p className="text-sm text-slate-300 mb-4">
                                    {liveStats.avgOccupancy >= 75
                                        ? 'High occupancy detected. Consider a 10-15% price increase for premium rooms during peak hours.'
                                        : liveStats.avgOccupancy >= 50
                                            ? 'Moderate demand. Maintain current pricing strategy with slight weekend premiums.'
                                            : 'Lower occupancy detected. Consider promotional rates or bundled packages to drive bookings.'
                                    }
                                </p>
                                <button
                                    onClick={handleGeneratePrice}
                                    className="text-xs font-bold uppercase tracking-wider text-[#0d7ff2] hover:text-white transition-colors flex items-center gap-1"
                                >
                                    Apply AI Recommendation
                                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                                </button>
                            </div>
                        </div>

                        {/* Room Price Overview */}
                        <div className={`rounded-2xl border ${theme.card} overflow-hidden`}>
                            <div className={`px-5 py-4 border-b ${theme.divider}`}>
                                <h3 className={`font-bold ${theme.text}`}>Current Room Prices</h3>
                            </div>
                            <div className="p-3">
                                {rooms.map((room) => (
                                    <div key={room.id} className={`flex items-center justify-between p-3 rounded-xl ${theme.hover} transition-colors`}>
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-lg ${isDarkMode ? 'bg-slate-800' : 'bg-gray-100'} flex items-center justify-center`}>
                                                <span className={`material-symbols-outlined text-sm ${theme.textMuted}`}>hotel</span>
                                            </div>
                                            <span className={`text-sm font-medium ${theme.text}`}>{room.room_type}</span>
                                        </div>
                                        <div className="text-right">
                                            <p className={`text-sm font-bold ${theme.text}`}>{formatPrice(room.current_ai_price || room.base_price)}</p>
                                            <p className={`text-xs ${theme.textMuted}`}>Base: {formatPrice(room.base_price)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes slideIn {
                    from { opacity: 0; transform: translateX(20px); }
                    to { opacity: 1; transform: translateX(0); }
                }
                .animate-fadeIn { animation: fadeIn 0.3s ease-out; }
                .animate-slideIn { animation: slideIn 0.3s ease-out; }
            `}</style>
        </div>
    );
};

export default Dashboard;
