import React from 'react';

const Amenities = () => {
    const amenities = [
        {
            category: "Wellness & Relaxation",
            icon: "spa",
            color: "from-purple-500 to-pink-500",
            items: [
                { name: "Spa & Massage", icon: "spa", desc: "Full-service spa with expert therapists" },
                { name: "Infinity Pool", icon: "pool", desc: "Rooftop pool with city views" },
                { name: "Sauna & Steam", icon: "hot_tub", desc: "Relaxing heat therapy rooms" },
                { name: "Yoga Classes", icon: "self_improvement", desc: "Daily morning yoga sessions" },
            ]
        },
        {
            category: "Fitness & Recreation",
            icon: "fitness_center",
            color: "from-orange-500 to-red-500",
            items: [
                { name: "Modern Gym", icon: "fitness_center", desc: "State-of-the-art equipment" },
                { name: "Tennis Courts", icon: "sports_tennis", desc: "Two professional courts" },
                { name: "Golf Course", icon: "golf_course", desc: "18-hole championship course" },
                { name: "Jogging Track", icon: "directions_run", desc: "Scenic outdoor running path" },
            ]
        },
        {
            category: "Dining & Entertainment",
            icon: "restaurant",
            color: "from-amber-500 to-orange-500",
            items: [
                { name: "Fine Dining", icon: "restaurant", desc: "Award-winning restaurant" },
                { name: "Rooftop Bar", icon: "local_bar", desc: "Craft cocktails & views" },
                { name: "Room Service", icon: "room_service", desc: "24/7 in-room dining" },
                { name: "Live Music", icon: "music_note", desc: "Nightly entertainment" },
            ]
        },
        {
            category: "Business & Connectivity",
            icon: "business_center",
            color: "from-blue-500 to-cyan-500",
            items: [
                { name: "Business Center", icon: "business_center", desc: "Full office facilities" },
                { name: "Meeting Rooms", icon: "meeting_room", desc: "8 equipped conference rooms" },
                { name: "High-Speed WiFi", icon: "wifi", desc: "Complimentary throughout" },
                { name: "Concierge", icon: "support_agent", desc: "24/7 assistance desk" },
            ]
        },
        {
            category: "Family & Kids",
            icon: "child_care",
            color: "from-green-500 to-teal-500",
            items: [
                { name: "Kids Club", icon: "child_care", desc: "Supervised activities" },
                { name: "Playground", icon: "toys", desc: "Safe outdoor play area" },
                { name: "Game Room", icon: "sports_esports", desc: "Video games & arcade" },
                { name: "Babysitting", icon: "family_restroom", desc: "Professional childcare" },
            ]
        },
        {
            category: "Services & Convenience",
            icon: "local_laundry_service",
            color: "from-slate-500 to-slate-700",
            items: [
                { name: "Valet Parking", icon: "local_parking", desc: "Complimentary service" },
                { name: "Laundry", icon: "local_laundry_service", desc: "Same-day dry cleaning" },
                { name: "Airport Transfer", icon: "airport_shuttle", desc: "Luxury vehicle pickup" },
                { name: "Pet Friendly", icon: "pets", desc: "Welcome your furry friends" },
            ]
        },
    ];

    return (
        <div className="w-full">
            {/* Page Header */}
            <div className="mb-8 lg:mb-12">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-4">Hotel Amenities</h1>
                <p className="text-slate-400 text-base sm:text-lg max-w-2xl">
                    Discover our world-class facilities designed for your comfort, relaxation, and entertainment.
                </p>
            </div>

            {/* Amenities Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {amenities.map((category, idx) => (
                    <div
                        key={idx}
                        className="bg-[#1a202c] border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-all group"
                    >
                        {/* Category Header */}
                        <div className={`p-4 sm:p-5 bg-gradient-to-r ${category.color} bg-opacity-10`}>
                            <div className="flex items-center gap-3">
                                <div className={`flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-r ${category.color}`}>
                                    <span className="material-symbols-outlined text-white text-xl">{category.icon}</span>
                                </div>
                                <h2 className="text-lg font-bold text-white">{category.category}</h2>
                            </div>
                        </div>

                        {/* Items */}
                        <div className="p-4 sm:p-5 space-y-3">
                            {category.items.map((item, itemIdx) => (
                                <div
                                    key={itemIdx}
                                    className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[#0d7ff2] text-xl mt-0.5">{item.icon}</span>
                                    <div className="min-w-0">
                                        <h3 className="text-white font-semibold text-sm">{item.name}</h3>
                                        <p className="text-slate-400 text-xs truncate">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* CTA Section */}
            <div className="mt-10 lg:mt-16 p-6 sm:p-8 lg:p-10 bg-gradient-to-r from-[#0d7ff2]/10 to-teal-500/10 border border-[#0d7ff2]/20 rounded-2xl text-center">
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-3">Ready to Experience Luxury?</h3>
                <p className="text-slate-400 mb-6 max-w-xl mx-auto text-sm sm:text-base">
                    Book your stay today and enjoy all our premium amenities with AI-optimized pricing.
                </p>
                <a
                    href="/"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 hover:from-blue-600 hover:to-[#0d7ff2] text-white font-bold transition-all shadow-lg shadow-[#0d7ff2]/25"
                >
                    <span className="material-symbols-outlined">hotel</span>
                    Browse Rooms
                </a>
            </div>
        </div>
    );
};

export default Amenities;
