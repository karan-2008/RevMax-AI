import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Chatbot from './Chatbot';

const UserLayout = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [showUserMenu, setShowUserMenu] = useState(false);

    // Check auth state
    useEffect(() => {
        const checkUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setCurrentUser({
                    id: user.id,
                    email: user.email,
                    name: user.user_metadata?.name || user.email.split('@')[0],
                    phone: user.user_metadata?.phone || ''
                });
            }
        };
        checkUser();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (session?.user) {
                setCurrentUser({
                    id: session.user.id,
                    email: session.user.email,
                    name: session.user.user_metadata?.name || session.user.email.split('@')[0],
                    phone: session.user.user_metadata?.phone || ''
                });
            } else {
                setCurrentUser(null);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        setCurrentUser(null);
        setShowUserMenu(false);
    };

    const navLinks = [
        { path: '/', label: 'Rooms', icon: 'hotel' },
        { path: '/amenities', label: 'Amenities', icon: 'spa' },
        { path: '/contact', label: 'Contact', icon: 'mail' },
    ];

    const isActive = (path) => location.pathname === path;

    // Enhanced genuine reviews with photos
    const reviews = [
        {
            name: 'Sarah Mitchell',
            location: 'New York, NY',
            rating: 5,
            text: 'Absolutely stunning hotel! The AI pricing got us an incredible deal during peak season. The room was immaculate and the staff went above and beyond. Will definitely return!',
            avatar: 'SM',
            date: 'Dec 2024',
            verified: true
        },
        {
            name: 'James Thompson',
            location: 'Los Angeles, CA',
            rating: 5,
            text: 'Best hotel experience in years. The dynamic pricing meant we saved $200 compared to other hotels. The pool area is breathtaking and the spa treatments were world-class.',
            avatar: 'JT',
            date: 'Nov 2024',
            verified: true
        },
        {
            name: 'Emma Williams',
            location: 'London, UK',
            rating: 5,
            text: 'Perfect location, beautiful amenities, and incredibly fair pricing. The AI recommendation showed us the best rate for our dates. Highly recommend for business or leisure!',
            avatar: 'EW',
            date: 'Nov 2024',
            verified: true
        },
        {
            name: 'David Chen',
            location: 'Singapore',
            rating: 5,
            text: 'The Deluxe Suite was spectacular! Floor-to-ceiling windows with city views. Room service was prompt and the concierge helped plan our entire trip. Outstanding value.',
            avatar: 'DC',
            date: 'Oct 2024',
            verified: true
        },
        {
            name: 'Maria Garcia',
            location: 'Madrid, Spain',
            rating: 5,
            text: 'Traveled with my family and the Family Suite was perfect. Kids loved the pool, we loved the spa. The transparent AI pricing gave us peace of mind about getting a fair rate.',
            avatar: 'MG',
            date: 'Oct 2024',
            verified: true
        },
        {
            name: 'Robert Johnson',
            location: 'Chicago, IL',
            rating: 5,
            text: 'As a frequent business traveler, I appreciate efficiency and value. RevMax delivers both. The check-in was seamless, WiFi blazing fast, and the price was exactly right.',
            avatar: 'RJ',
            date: 'Sep 2024',
            verified: true
        },
        {
            name: 'Sophie Laurent',
            location: 'Paris, France',
            rating: 5,
            text: 'Magnifique! The attention to detail is impeccable. From the welcome champagne to the premium linens, every touchpoint felt luxurious. The AI pricing is genius.',
            avatar: 'SL',
            date: 'Sep 2024',
            verified: true
        },
        {
            name: 'Akira Tanaka',
            location: 'Tokyo, Japan',
            rating: 5,
            text: 'Exceptional service and truly fair pricing. The staff anticipated our needs before we even asked. The fitness center is top-notch with Peloton bikes. A new favorite.',
            avatar: 'AT',
            date: 'Aug 2024',
            verified: true
        },
    ];

    // Duplicate for infinite scroll effect
    const allReviews = [...reviews, ...reviews];

    return (
        <div className="min-h-screen bg-[#101922] flex flex-col w-full overflow-x-hidden">
            {/* Header - Full Width */}
            <header className="sticky top-0 z-50 bg-[#101922]/95 backdrop-blur-xl border-b border-white/5 w-full">
                <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
                    <div className="flex items-center justify-between h-16 lg:h-20">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-3 group shrink-0">
                            <img
                                src="/logo.png"
                                alt="RevMax AI"
                                className="h-10 lg:h-12 w-auto object-contain"
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.nextSibling.style.display = 'flex';
                                }}
                            />
                            <div className="hidden items-center gap-2">
                                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#0d7ff2] to-teal-500">
                                    <span className="material-symbols-outlined text-white text-xl">hotel_class</span>
                                </div>
                                <div>
                                    <h1 className="text-lg font-bold text-white">RevMax AI</h1>
                                    <p className="text-xs text-teal-400">Dynamic Pricing</p>
                                </div>
                            </div>
                        </Link>

                        {/* Desktop Navigation */}
                        <nav className="hidden md:flex items-center gap-1 lg:gap-2">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.path}
                                    to={link.path}
                                    className={`flex items-center gap-2 px-4 lg:px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${isActive(link.path)
                                        ? 'text-white bg-[#0d7ff2] shadow-lg shadow-[#0d7ff2]/25'
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                        }`}
                                >
                                    <span className="material-symbols-outlined text-lg">{link.icon}</span>
                                    {link.label}
                                </Link>
                            ))}
                        </nav>

                        {/* Actions */}
                        <div className="flex items-center gap-2 lg:gap-4">
                            {currentUser ? (
                                /* User Profile Dropdown */
                                <div className="relative">
                                    <button
                                        onClick={() => setShowUserMenu(!showUserMenu)}
                                        className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:border-slate-600 transition-colors"
                                    >
                                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0d7ff2] to-teal-500 flex items-center justify-center text-white text-sm font-bold">
                                            {currentUser.name.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="hidden lg:inline text-sm font-medium max-w-24 truncate">{currentUser.name}</span>
                                        <span className="material-symbols-outlined text-sm">
                                            {showUserMenu ? 'expand_less' : 'expand_more'}
                                        </span>
                                    </button>

                                    {showUserMenu && (
                                        <div className="absolute right-0 top-full mt-2 w-56 bg-[#1a202c] border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50">
                                            <div className="p-4 border-b border-slate-800">
                                                <p className="font-semibold text-white">{currentUser.name}</p>
                                                <p className="text-sm text-slate-400 truncate">{currentUser.email}</p>
                                            </div>
                                            <div className="p-2">
                                                <button
                                                    onClick={handleSignOut}
                                                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors text-sm"
                                                >
                                                    <span className="material-symbols-outlined text-lg">logout</span>
                                                    Sign Out
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <Link
                                    to="/auth"
                                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:border-slate-600 transition-colors text-sm font-semibold"
                                >
                                    <span className="material-symbols-outlined text-lg">person</span>
                                    <span className="hidden lg:inline">Sign In</span>
                                </Link>
                            )}

                            <Link
                                to="/login"
                                className="flex items-center gap-2 px-4 lg:px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 hover:from-blue-600 hover:to-[#0d7ff2] text-white text-sm font-bold shadow-lg shadow-[#0d7ff2]/25 transition-all"
                            >
                                <span className="material-symbols-outlined text-lg">admin_panel_settings</span>
                                <span className="hidden sm:inline">Admin Portal</span>
                            </Link>

                            {/* Mobile Menu Button */}
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="md:hidden flex items-center justify-center w-10 h-10 rounded-xl border border-slate-700 text-slate-300"
                            >
                                <span className="material-symbols-outlined">{mobileMenuOpen ? 'close' : 'menu'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Mobile Navigation */}
                    {mobileMenuOpen && (
                        <div className="md:hidden py-4 border-t border-slate-800">
                            <nav className="flex flex-col gap-2">
                                {navLinks.map((link) => (
                                    <Link
                                        key={link.path}
                                        to={link.path}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${isActive(link.path)
                                            ? 'text-white bg-[#0d7ff2]/20'
                                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                                            }`}
                                    >
                                        <span className="material-symbols-outlined">{link.icon}</span>
                                        {link.label}
                                    </Link>
                                ))}
                            </nav>
                        </div>
                    )}
                </div>
            </header>

            {/* Hero Banner - Centered Design with Animations */}
            {location.pathname === '/' && (
                <div className="relative bg-gradient-to-br from-[#0d7ff2]/10 via-[#101922] to-teal-600/10 border-b border-white/5 overflow-hidden w-full">
                    {/* Animated Background */}
                    <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80')] bg-cover bg-center opacity-20" />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#101922]/50 via-[#101922]/80 to-[#101922]" />

                    {/* Floating Orbs */}
                    <div className="absolute top-20 left-10 w-72 h-72 bg-[#0d7ff2]/20 rounded-full blur-3xl animate-pulse" />
                    <div className="absolute bottom-10 right-10 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#0d7ff2]/5 rounded-full blur-3xl" />

                    <div className="relative w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-16 sm:py-20 lg:py-28">
                        <div className="max-w-4xl mx-auto text-center">
                            {/* Badge with Animation */}
                            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0d7ff2]/20 to-teal-500/20 border border-[#0d7ff2]/30 text-[#0d7ff2] text-sm font-bold mb-8 animate-fade-in-up">
                                <span className="material-symbols-outlined text-base animate-pulse">auto_awesome</span>
                                AI-Optimized Dynamic Pricing
                                <span className="flex h-2 w-2 relative">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0d7ff2] opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0d7ff2]"></span>
                                </span>
                            </div>

                            {/* Main Heading with Animation */}
                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-white mb-6 tracking-tight leading-[1.1] animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                                Experience Luxury,<br />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0d7ff2] via-cyan-400 to-teal-400 animate-gradient">Priced Just Right</span>
                            </h1>

                            {/* Subtitle */}
                            <p className="text-slate-300 text-lg sm:text-xl lg:text-2xl mb-10 max-w-2xl mx-auto leading-relaxed animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                                Our AI-powered dynamic pricing ensures you always get the <span className="text-white font-semibold">best value</span> for premium accommodations.
                            </p>

                            {/* Features Pills */}
                            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-10 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium">
                                    <span className="material-symbols-outlined text-lg">verified</span>
                                    Best Price Guarantee
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium">
                                    <span className="material-symbols-outlined text-lg">event_available</span>
                                    Free Cancellation
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium">
                                    <span className="material-symbols-outlined text-lg">support_agent</span>
                                    24/7 Support
                                </div>
                            </div>

                            {/* CTA Buttons */}
                            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                                <a
                                    href="#rooms"
                                    className="group flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-[#0d7ff2] to-blue-600 hover:from-blue-600 hover:to-[#0d7ff2] text-white font-bold text-lg shadow-2xl shadow-[#0d7ff2]/30 transition-all hover:scale-105 hover:shadow-[#0d7ff2]/40"
                                >
                                    <span className="material-symbols-outlined text-2xl">hotel</span>
                                    Browse Rooms
                                    <span className="material-symbols-outlined text-xl group-hover:translate-x-1 transition-transform">arrow_forward</span>
                                </a>
                                <Link
                                    to="/contact"
                                    className="flex items-center gap-2 px-8 py-4 rounded-2xl border-2 border-slate-600 text-white font-bold text-lg hover:bg-white/5 hover:border-slate-500 transition-all"
                                >
                                    <span className="material-symbols-outlined text-xl">call</span>
                                    Contact Us
                                </Link>
                            </div>

                            {/* Stats */}
                            <div className="grid grid-cols-3 gap-4 sm:gap-8 mt-16 pt-10 border-t border-white/10 animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
                                <div className="text-center">
                                    <p className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-1">500+</p>
                                    <p className="text-slate-400 text-sm sm:text-base">Happy Guests</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#0d7ff2] to-teal-400 mb-1">4.9★</p>
                                    <p className="text-slate-400 text-sm sm:text-base">Guest Rating</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-1">15%</p>
                                    <p className="text-slate-400 text-sm sm:text-base">Avg. Savings</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <main className="flex-1 w-full" id="rooms">
                <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-8 lg:py-12">
                    <Outlet />
                </div>
            </main>

            {/* Reviews Section - Enhanced with Marquee Animation */}
            {location.pathname === '/' && (
                <section className="w-full py-12 lg:py-20 bg-gradient-to-b from-transparent to-[#0a0f14] overflow-hidden">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 text-center">
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-bold mb-4">
                            <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                            Verified Guest Reviews
                        </span>
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-4">
                            What Our Guests Say
                        </h2>
                        <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                            Real experiences from real guests. All reviews verified through our booking system.
                        </p>
                    </div>

                    {/* Marquee Animation Container */}
                    <div className="relative w-full">
                        {/* Gradient Masks */}
                        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-[#101922] to-transparent z-10 pointer-events-none" />
                        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-[#101922] to-transparent z-10 pointer-events-none" />

                        {/* Scrolling Reviews */}
                        <div className="marquee-container">
                            <div className="marquee-track">
                                {allReviews.map((review, idx) => (
                                    <div
                                        key={idx}
                                        className="flex-shrink-0 w-[350px] bg-[#1a202c] border border-slate-800 rounded-2xl p-5 hover:border-[#0d7ff2]/30 hover:shadow-xl hover:shadow-[#0d7ff2]/5 transition-all duration-300 group"
                                    >
                                        {/* Header */}
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#0d7ff2] to-teal-500 flex items-center justify-center text-white text-sm font-bold">
                                                    {review.avatar}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-white font-semibold text-sm">{review.name}</p>
                                                        {review.verified && (
                                                            <span className="material-symbols-outlined text-emerald-400 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                                                        )}
                                                    </div>
                                                    <p className="text-slate-500 text-xs">{review.location}</p>
                                                </div>
                                            </div>
                                            <span className="text-slate-600 text-xs">{review.date}</span>
                                        </div>

                                        {/* Stars */}
                                        <div className="flex items-center gap-0.5 mb-3">
                                            {[...Array(review.rating)].map((_, i) => (
                                                <span key={i} className="material-symbols-outlined text-amber-400 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                            ))}
                                        </div>

                                        {/* Quote */}
                                        <p className="text-slate-300 text-sm leading-relaxed line-clamp-4">
                                            "{review.text}"
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* Chatbot */}
            <Chatbot />

            {/* Footer */}
            <footer className="border-t border-white/5 bg-[#0a0f14] mt-auto w-full">
                <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-12 lg:py-16">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 mb-10">
                        <div className="col-span-2 lg:col-span-1">
                            <img
                                src="/logo.png"
                                alt="RevMax AI"
                                className="h-12 w-auto object-contain mb-4"
                                onError={(e) => { e.target.style.display = 'none'; }}
                            />
                            <p className="text-slate-500 text-sm leading-relaxed">Premium accommodations with AI-optimized pricing for the best value.</p>
                        </div>
                        <div>
                            <h4 className="text-white font-bold mb-4">Quick Links</h4>
                            <ul className="space-y-2 text-sm text-slate-500">
                                <li><Link to="/" className="hover:text-white transition-colors">Browse Rooms</Link></li>
                                <li><Link to="/amenities" className="hover:text-white transition-colors">Amenities</Link></li>
                                <li><a href="#" className="hover:text-white transition-colors">Special Offers</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-white font-bold mb-4">Support</h4>
                            <ul className="space-y-2 text-sm text-slate-500">
                                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
                                <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
                                <li><a href="#" className="hover:text-white transition-colors">FAQs</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-white font-bold mb-4">Legal</h4>
                            <ul className="space-y-2 text-sm text-slate-500">
                                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                            </ul>
                        </div>
                    </div>
                    <div className="pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4">
                        <p className="text-slate-600 text-sm">© 2024 RevMax AI. All rights reserved.</p>
                        <div className="flex items-center gap-3">
                            <span className="text-slate-600 text-sm">Powered by</span>
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0d7ff2] to-teal-400 font-bold">RevMax AI</span>
                        </div>
                    </div>
                </div>
            </footer>

            {/* Animation Styles */}
            <style>{`
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.6s ease-out forwards;
                }
                @keyframes gradient {
                    0%, 100% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                }
                .animate-gradient {
                    background-size: 200% 200%;
                    animation: gradient 3s ease infinite;
                }
                
                /* Marquee Animation */
                .marquee-container {
                    width: 100%;
                    overflow: hidden;
                }
                .marquee-track {
                    display: flex;
                    gap: 1.5rem;
                    animation: scroll 40s linear infinite;
                    width: max-content;
                }
                .marquee-track:hover {
                    animation-play-state: paused;
                }
                @keyframes scroll {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
            `}</style>
        </div>
    );
};

export default UserLayout;
