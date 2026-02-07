import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSettings } from '../context/SettingsContext';

const RoomList = () => {
    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const { formatPrice } = useSettings();

    useEffect(() => {
        fetchRooms();

        const channel = supabase
            .channel('rooms-updates')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, () => {
                fetchRooms();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const fetchRooms = async () => {
        const { data } = await supabase.from('rooms').select('*');
        if (data) setRooms(data);
        setLoading(false);
    };

    const handleBook = (room) => {
        navigate('/book', { state: { room } });
    };

    const getRoomImage = (roomType) => {
        if (roomType.toLowerCase().includes('deluxe')) {
            return 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';
        }
        if (roomType.toLowerCase().includes('family')) {
            return 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';
        }
        return 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';
    };

    const getRoomIcon = (roomType) => {
        if (roomType.toLowerCase().includes('family')) return 'family_restroom';
        if (roomType.toLowerCase().includes('deluxe') || roomType.toLowerCase().includes('suite')) return 'king_bed';
        return 'bed';
    };

    const getAmenities = (roomType) => {
        const baseAmenities = ['wifi', 'ac_unit', 'tv', 'restaurant'];
        if (roomType.toLowerCase().includes('suite') || roomType.toLowerCase().includes('deluxe')) {
            return [...baseAmenities, 'hot_tub', 'room_service'];
        }
        if (roomType.toLowerCase().includes('family')) {
            return [...baseAmenities, 'child_care', 'living'];
        }
        return baseAmenities;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="flex flex-col items-center gap-4">
                    <span className="animate-spin material-symbols-outlined text-5xl text-[#0d7ff2]">progress_activity</span>
                    <p className="text-slate-400 text-lg">Loading rooms...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full">
            {/* Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mb-2">Available Rooms</h2>
                    <p className="text-slate-400 text-sm sm:text-base">Choose from our selection of premium accommodations</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:border-slate-600 hover:text-white hover:bg-slate-800/50 transition-all text-sm font-medium">
                        <span className="material-symbols-outlined text-lg">filter_list</span>
                        <span className="hidden sm:inline">Filter</span>
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:border-slate-600 hover:text-white hover:bg-slate-800/50 transition-all text-sm font-medium">
                        <span className="material-symbols-outlined text-lg">sort</span>
                        <span className="hidden sm:inline">Sort by Price</span>
                    </button>
                </div>
            </div>

            {/* Rooms Grid - Responsive Full Width */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {rooms.map((room) => {
                    const hasDiscount = room.current_ai_price < room.base_price;
                    const discountPercent = hasDiscount
                        ? Math.round(((room.base_price - room.current_ai_price) / room.base_price) * 100)
                        : 0;

                    return (
                        <div
                            key={room.id}
                            className="group bg-[#1a202c] border border-slate-800 rounded-2xl overflow-hidden hover:border-[#0d7ff2]/50 hover:shadow-2xl hover:shadow-[#0d7ff2]/10 transition-all duration-300 flex flex-col"
                        >
                            {/* Image Container */}
                            <div className="relative h-48 sm:h-52 overflow-hidden">
                                <img
                                    src={getRoomImage(room.room_type)}
                                    alt={room.room_type}
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#1a202c] via-transparent to-transparent" />

                                {/* Badges */}
                                <div className="absolute top-3 left-3 flex flex-col gap-2">
                                    {room.available_rooms <= 3 && room.available_rooms > 0 && (
                                        <span className="bg-amber-500/90 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-lg">
                                            <span className="material-symbols-outlined text-sm">local_fire_department</span>
                                            Only {room.available_rooms} left
                                        </span>
                                    )}
                                    {hasDiscount && (
                                        <span className="bg-emerald-500/90 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-lg">
                                            <span className="material-symbols-outlined text-sm">savings</span>
                                            {discountPercent}% OFF
                                        </span>
                                    )}
                                </div>

                                {/* AI Badge */}
                                <div className="absolute top-3 right-3">
                                    <div className="bg-gradient-to-r from-[#0d7ff2] to-teal-500 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-lg">
                                        <span className="material-symbols-outlined text-sm">auto_awesome</span>
                                        AI Priced
                                    </div>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-4 sm:p-5 flex flex-col flex-1">
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-bold text-white mb-1 truncate">{room.room_type}</h3>
                                        <div className="flex items-center gap-1.5 text-slate-400 text-sm">
                                            <span className="material-symbols-outlined text-base">{getRoomIcon(room.room_type)}</span>
                                            <span>Up to 2 guests</span>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0 ml-3">
                                        {hasDiscount && (
                                            <p className="text-slate-500 text-xs line-through">{formatPrice(room.base_price)}</p>
                                        )}
                                        <p className="text-2xl font-extrabold text-white">{formatPrice(room.current_ai_price || room.base_price)}</p>
                                        <p className="text-slate-500 text-xs">per night</p>
                                    </div>
                                </div>

                                {/* Amenities */}
                                <div className="flex flex-wrap gap-1.5 mb-4">
                                    {getAmenities(room.room_type).slice(0, 4).map((amenity, idx) => (
                                        <span
                                            key={idx}
                                            className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800/80 text-slate-400"
                                        >
                                            <span className="material-symbols-outlined text-lg">{amenity}</span>
                                        </span>
                                    ))}
                                    {getAmenities(room.room_type).length > 4 && (
                                        <span className="flex items-center justify-center px-2 h-8 rounded-lg bg-slate-800/80 text-slate-400 text-xs font-medium">
                                            +{getAmenities(room.room_type).length - 4} more
                                        </span>
                                    )}
                                </div>

                                {/* Status & CTA */}
                                <div className="flex items-center justify-between pt-4 border-t border-slate-800 mt-auto">
                                    <div className="flex items-center gap-1.5">
                                        <span className={`size-2 rounded-full ${room.available_rooms > 0 ? 'bg-emerald-500' : 'bg-red-500'}`} />
                                        <span className={`text-sm font-medium ${room.available_rooms > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {room.available_rooms > 0 ? `${room.available_rooms} Available` : 'Sold Out'}
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => handleBook(room)}
                                        disabled={room.available_rooms === 0}
                                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 hover:from-blue-600 hover:to-[#0d7ff2] text-white text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[#0d7ff2]/25"
                                    >
                                        Book Now
                                        <span className="material-symbols-outlined text-lg">arrow_forward</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Empty State */}
            {rooms.length === 0 && (
                <div className="text-center py-16">
                    <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">bedroom_parent</span>
                    <h3 className="text-xl font-bold text-white mb-2">No Rooms Available</h3>
                    <p className="text-slate-400">Please check back later for availability.</p>
                </div>
            )}
        </div>
    );
};

export default RoomList;
