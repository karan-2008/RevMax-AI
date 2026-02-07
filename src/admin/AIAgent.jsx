import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSettings } from '../context/SettingsContext';

const QWEN_API_KEY = import.meta.env.VITE_QWEN_API_KEY || 'demo-key';
const QWEN_API_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';

const AIAgent = () => {
    const { isDarkMode } = useOutletContext() || { isDarkMode: true };
    const { formatPrice } = useSettings();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState({ bookings: 0, revenue: 0, occupancy: 0 });
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    const theme = {
        bg: isDarkMode ? 'bg-[#101622]' : 'bg-gray-50',
        card: isDarkMode ? 'bg-[#1a202c] border-slate-800' : 'bg-white border-gray-200',
        text: isDarkMode ? 'text-white' : 'text-gray-900',
        textMuted: isDarkMode ? 'text-slate-400' : 'text-gray-600',
        input: isDarkMode ? 'bg-slate-900/80 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400',
        divider: isDarkMode ? 'border-slate-800' : 'border-gray-200',
        msgUser: 'bg-gradient-to-br from-[#0d7ff2] to-blue-600',
        msgBot: isDarkMode ? 'bg-gradient-to-br from-slate-800 to-slate-900' : 'bg-gradient-to-br from-gray-100 to-gray-200',
    };

    // Suggested questions with categories
    const suggestionCategories = [
        {
            category: 'Revenue',
            icon: 'payments',
            color: 'from-emerald-500 to-teal-500',
            questions: [
                'How can I increase my revenue this month?',
                'What are the best upselling strategies?'
            ]
        },
        {
            category: 'Pricing',
            icon: 'price_change',
            color: 'from-[#0d7ff2] to-blue-600',
            questions: [
                'What pricing strategy should I use for weekends?',
                'How should I price during low occupancy?'
            ]
        },
        {
            category: 'Strategy',
            icon: 'analytics',
            color: 'from-purple-500 to-pink-500',
            questions: [
                'Analyze my current performance metrics',
                'What marketing strategies work best?'
            ]
        },
    ];

    // Fetch hotel stats for context
    useEffect(() => {
        const fetchStats = async () => {
            try {
                const { data: bookings } = await supabase.from('bookings').select('*');
                const { data: rooms } = await supabase.from('rooms').select('*');

                if (bookings && rooms) {
                    const totalRevenue = bookings.reduce((sum, b) => sum + (b.price_paid || 0), 0);
                    const totalRooms = rooms.reduce((sum, r) => sum + (r.total_rooms || 0), 0) || 10;
                    const bookedRooms = bookings.filter(b => b.status === 'confirmed' || b.status === 'checked-in').length;

                    setStats({
                        bookings: bookings.length,
                        revenue: totalRevenue,
                        occupancy: Math.round((bookedRooms / totalRooms) * 100)
                    });
                }
            } catch (err) {
                console.error('Stats fetch error:', err);
            }
        };

        fetchStats();

        // Add welcome message with animation
        setTimeout(() => {
            setMessages([{
                role: 'assistant',
                content: `👋 **Hello! I'm your RevMax AI Business Advisor.**

I specialize in hotel revenue management and can help you with:

• **Dynamic Pricing** — Optimize room rates based on demand patterns
• **Revenue Growth** — Discover opportunities to maximize your earnings  
• **Performance Analysis** — Get insights from your key metrics
• **Market Strategy** — Competitive positioning and marketing advice

What would you like to explore today?`,
                timestamp: new Date()
            }]);
        }, 300);
    }, []);

    // Scroll to bottom on new messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Call Qwen API for business advice
    const getBusinessAdvice = async (userMessage) => {
        const systemPrompt = `You are RevMax AI Business Advisor - an expert hotel revenue management consultant with deep knowledge of:
- Dynamic pricing strategies
- Revenue optimization
- Market analysis
- Guest satisfaction improvement
- Competitive positioning
- Seasonal demand forecasting

Current Hotel Performance Context:
- Total Bookings: ${stats.bookings}
- Total Revenue: ${formatPrice(stats.revenue)}
- Current Occupancy: ${stats.occupancy}%

Guidelines:
1. Be concise but insightful (max 200 words)
2. Use bullet points for actionable advice
3. Reference the hotel's actual data when relevant
4. Provide specific, actionable recommendations
5. Be professional yet friendly
6. Use markdown formatting for clarity
7. If asked about pricing, consider occupancy trends and market conditions`;

        const conversationHistory = messages.slice(-6).map(m => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.content
        }));

        try {
            if (!QWEN_API_KEY || QWEN_API_KEY === 'demo-key') {
                return generateFallbackResponse(userMessage);
            }

            const response = await fetch(QWEN_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${QWEN_API_KEY}`
                },
                body: JSON.stringify({
                    model: 'qwen-plus',
                    messages: [
                        { role: 'system', content: systemPrompt },
                        ...conversationHistory,
                        { role: 'user', content: userMessage }
                    ],
                    max_tokens: 500,
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                return generateFallbackResponse(userMessage);
            }

            const data = await response.json();
            return data.choices?.[0]?.message?.content || generateFallbackResponse(userMessage);
        } catch (error) {
            console.error('API Error:', error);
            return generateFallbackResponse(userMessage);
        }
    };

    // Fallback responses when API is unavailable
    const generateFallbackResponse = (message) => {
        const lower = message.toLowerCase();

        if (lower.includes('revenue') || lower.includes('income') || lower.includes('money')) {
            return `📈 **Revenue Growth Strategies**

Based on your current metrics (${stats.bookings} bookings, ${formatPrice(stats.revenue)} revenue):

1. **Upsell Premium Rooms** — Offer upgrades at check-in for 20-30% more
2. **Dynamic Pricing** — Increase rates by 15-20% on high-demand days
3. **Bundle Services** — Package rooms with spa/dining at 10% discount
4. **Length of Stay Discounts** — Offer 5% off for 3+ night stays

With ${stats.occupancy}% occupancy, there's room to optimize pricing without losing bookings.`;
        }

        if (lower.includes('price') || lower.includes('pricing') || lower.includes('rate')) {
            return `💰 **Pricing Strategy Recommendations**

Current occupancy: ${stats.occupancy}%

${stats.occupancy >= 70 ?
                    `**High Demand Strategy:**
• Increase base rates by 10-20%
• Add premium for weekend bookings
• Reduce discounts on high-demand periods` :
                    stats.occupancy >= 40 ?
                        `**Moderate Demand Strategy:**
• Maintain competitive pricing
• Offer mid-week promotions
• Create value-add packages` :
                        `**Low Demand Strategy:**
• Implement promotional rates (-15-20%)
• Partner with local businesses for packages
• Launch early bird discounts`}

💡 **Pro Tip:** Always monitor competitor rates and adjust within 12-24 hours of market changes.`;
        }

        if (lower.includes('guest') || lower.includes('customer') || lower.includes('satisfaction')) {
            return `🌟 **Guest Satisfaction Tips**

Key strategies to improve guest experience:

1. **Personalization** — Remember return guests' preferences
2. **Quick Response** — Respond to requests within 15 minutes
3. **Surprise & Delight** — Small gestures like welcome notes
4. **Feedback Loop** — Follow up post-stay for reviews
5. **Staff Training** — Empower team to solve issues on the spot

📊 Happy guests = 23% more likely to book again and leave positive reviews!`;
        }

        if (lower.includes('analyz') || lower.includes('performance') || lower.includes('metric')) {
            return `📊 **Performance Analysis**

Based on your current data:

| Metric | Value | Status |
|--------|-------|--------|
| Total Bookings | ${stats.bookings} | ${stats.bookings > 50 ? '✅ Good' : '⚠️ Room to grow'} |
| Revenue | ${formatPrice(stats.revenue)} | ${stats.revenue > 5000 ? '✅ Healthy' : '⚠️ Optimize pricing'} |
| Occupancy | ${stats.occupancy}% | ${stats.occupancy > 70 ? '✅ Strong' : stats.occupancy > 40 ? '⚠️ Moderate' : '🔴 Low'} |

**Key Insights:**
${stats.occupancy < 50 ? '• Focus on marketing and promotions to boost bookings' : '• Strong occupancy - consider premium pricing'}
${stats.revenue < 3000 ? '• Revenue below target - review pricing strategy' : '• Revenue performing well'}`;
        }

        if (lower.includes('weekend') || lower.includes('saturday') || lower.includes('sunday')) {
            return `🗓️ **Weekend Pricing Strategy**

Weekends typically see 25-40% higher demand. Recommendations:

1. **Friday-Saturday Premium** — Add 15-25% to base rate
2. **Sunday Night Special** — Offer 10% off to extend stays
3. **2-Night Minimum** — Require for peak weekends
4. **Early Bird** — 5% off for bookings 2+ weeks ahead

💡 Monitor local events - concerts, sports, conferences can push weekend premiums even higher!`;
        }

        // Default response
        return `I'd be happy to help you with your hotel business! 

Here are some areas I can advise on:

• **Revenue Strategy** — Maximize your earnings
• **Pricing Optimization** — Set the right rates
• **Market Analysis** — Understand your position
• **Guest Experience** — Improve satisfaction

Your current stats: ${stats.bookings} bookings, ${formatPrice(stats.revenue)} revenue, ${stats.occupancy}% occupancy.

What specific aspect would you like to explore?`;
    };

    // Send message
    const handleSend = async () => {
        if (!input.trim() || loading) return;

        const userMessage = input.trim();
        setInput('');

        // Add user message
        setMessages(prev => [...prev, {
            role: 'user',
            content: userMessage,
            timestamp: new Date()
        }]);

        setLoading(true);
        setIsTyping(true);

        try {
            // Simulate typing delay for better UX
            await new Promise(resolve => setTimeout(resolve, 800));
            const response = await getBusinessAdvice(userMessage);

            setMessages(prev => [...prev, {
                role: 'assistant',
                content: response,
                timestamp: new Date()
            }]);
        } catch (error) {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: 'Sorry, I encountered an error. Please try again.',
                timestamp: new Date()
            }]);
        } finally {
            setLoading(false);
            setIsTyping(false);
            inputRef.current?.focus();
        }
    };

    // Handle suggestion click
    const handleSuggestion = (text) => {
        setInput(text);
        inputRef.current?.focus();
    };

    // Handle key press
    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // Clear chat
    const clearChat = () => {
        setMessages([{
            role: 'assistant',
            content: `Chat cleared. How can I help you with your hotel business today?`,
            timestamp: new Date()
        }]);
    };

    // Export chat
    const exportChat = () => {
        const chatText = messages.map(m =>
            `[${m.role.toUpperCase()}] ${new Date(m.timestamp).toLocaleString()}\n${m.content}`
        ).join('\n\n---\n\n');

        const blob = new Blob([chatText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `revmax-ai-chat-${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
    };

    // Parse markdown-like formatting
    const formatMessage = (content) => {
        return content.split('\n').map((line, i) => {
            // Handle bold text
            const formattedLine = line.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold">$1</strong>');
            // Handle bullet points
            if (line.startsWith('• ') || line.startsWith('- ')) {
                return <div key={i} className="flex gap-2 my-1.5" dangerouslySetInnerHTML={{ __html: `<span class="text-[#0d7ff2]">•</span><span>${formattedLine.slice(2)}</span>` }} />;
            }
            // Handle numbered lists
            if (/^\d+\.\s/.test(line)) {
                return <div key={i} className="my-1.5" dangerouslySetInnerHTML={{ __html: formattedLine }} />;
            }
            // Handle tables
            if (line.includes('|')) {
                return <div key={i} className="font-mono text-xs my-0.5 opacity-80" dangerouslySetInnerHTML={{ __html: formattedLine }} />;
            }
            // Handle headers (##)
            if (line.startsWith('## ')) {
                return <h3 key={i} className="text-lg font-bold mt-3 mb-2" dangerouslySetInnerHTML={{ __html: formattedLine.slice(3) }} />;
            }
            return line ? <p key={i} className="my-1" dangerouslySetInnerHTML={{ __html: formattedLine }} /> : <br key={i} />;
        });
    };

    return (
        <div className={`w-full h-full flex flex-col ${theme.bg} relative overflow-hidden`}>
            {/* Background Effects */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500/10 rounded-full blur-[100px] animate-float" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-[#0d7ff2]/10 rounded-full blur-[100px] animate-float-delayed" />
            </div>

            {/* Header */}
            <div className={`shrink-0 px-6 py-5 border-b ${theme.divider} ${isDarkMode ? 'bg-[#1a202c]/80' : 'bg-white/80'} backdrop-blur-xl relative z-10`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 via-[#0d7ff2] to-teal-500 flex items-center justify-center shadow-xl shadow-purple-500/30 animate-glow">
                                <span className="material-symbols-outlined text-white text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                            </div>
                            <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 border-3 border-[#1a202c] rounded-full flex items-center justify-center animate-pulse">
                                <span className="w-2 h-2 bg-white rounded-full" />
                            </span>
                        </div>
                        <div>
                            <h1 className={`text-xl font-bold ${theme.text} flex items-center gap-2`}>
                                RevMax AI Advisor
                                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gradient-to-r from-purple-500/20 to-[#0d7ff2]/20 text-purple-400 border border-purple-500/20">PRO</span>
                            </h1>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                                <span className={`text-sm ${theme.textMuted}`}>Online • Qwen AI Powered</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={exportChat}
                            className={`p-2.5 rounded-xl ${theme.card} border ${theme.textMuted} hover:text-[#0d7ff2] hover:border-[#0d7ff2] transition-all group`}
                            title="Export Chat"
                        >
                            <span className="material-symbols-outlined text-lg group-hover:scale-110 transition-transform">download</span>
                        </button>
                        <button
                            onClick={clearChat}
                            className={`p-2.5 rounded-xl ${theme.card} border ${theme.textMuted} hover:text-rose-400 hover:border-rose-400 transition-all group`}
                            title="Clear Chat"
                        >
                            <span className="material-symbols-outlined text-lg group-hover:scale-110 transition-transform">delete_sweep</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Quick Stats Bar */}
            <div className={`shrink-0 px-6 py-4 border-b ${theme.divider} flex gap-4 overflow-x-auto relative z-10`}>
                <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl ${isDarkMode ? 'bg-slate-800/50' : 'bg-gray-100'} border border-slate-700/30 group hover:border-[#0d7ff2]/50 transition-all`}>
                    <div className="w-10 h-10 rounded-xl bg-[#0d7ff2]/20 flex items-center justify-center">
                        <span className="material-symbols-outlined text-[#0d7ff2]">calendar_month</span>
                    </div>
                    <div>
                        <span className={`text-xs ${theme.textMuted}`}>Bookings</span>
                        <p className={`text-lg font-bold ${theme.text}`}>{stats.bookings}</p>
                    </div>
                </div>
                <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl ${isDarkMode ? 'bg-slate-800/50' : 'bg-gray-100'} border border-slate-700/30 group hover:border-emerald-500/50 transition-all`}>
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                        <span className="material-symbols-outlined text-emerald-500">payments</span>
                    </div>
                    <div>
                        <span className={`text-xs ${theme.textMuted}`}>Revenue</span>
                        <p className={`text-lg font-bold ${theme.text}`}>{formatPrice(stats.revenue)}</p>
                    </div>
                </div>
                <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl ${isDarkMode ? 'bg-slate-800/50' : 'bg-gray-100'} border border-slate-700/30 group hover:border-amber-500/50 transition-all`}>
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                        <span className="material-symbols-outlined text-amber-500">hotel</span>
                    </div>
                    <div>
                        <span className={`text-xs ${theme.textMuted}`}>Occupancy</span>
                        <p className={`text-lg font-bold ${theme.text}`}>{stats.occupancy}%</p>
                    </div>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 relative z-10">
                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}
                    >
                        <div className={`max-w-[85%] md:max-w-[70%] ${msg.role === 'user'
                            ? `${theme.msgUser} text-white rounded-2xl rounded-br-sm shadow-lg shadow-[#0d7ff2]/20`
                            : `${theme.msgBot} ${theme.text} rounded-2xl rounded-bl-sm shadow-lg ${isDarkMode ? 'shadow-black/20' : 'shadow-gray-300/50'} border ${isDarkMode ? 'border-slate-700/50' : 'border-gray-200'}`
                            } px-5 py-4`}>
                            {msg.role === 'assistant' && (
                                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/10">
                                    <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-500 to-[#0d7ff2] flex items-center justify-center">
                                        <span className="material-symbols-outlined text-white text-sm">psychology</span>
                                    </div>
                                    <span className="text-xs font-semibold text-purple-400">AI Advisor</span>
                                </div>
                            )}
                            <div className={`prose prose-sm ${isDarkMode ? 'prose-invert' : ''} max-w-none`}>
                                {formatMessage(msg.content)}
                            </div>
                            <span className={`text-xs ${msg.role === 'user' ? 'text-blue-100' : theme.textMuted} mt-3 block text-right`}>
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                    </div>
                ))}

                {isTyping && (
                    <div className="flex justify-start animate-fadeIn">
                        <div className={`${theme.msgBot} rounded-2xl rounded-bl-sm px-5 py-4 shadow-lg border ${isDarkMode ? 'border-slate-700/50' : 'border-gray-200'}`}>
                            <div className="flex items-center gap-3">
                                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-500 to-[#0d7ff2] flex items-center justify-center">
                                    <span className="material-symbols-outlined text-white text-sm animate-pulse">psychology</span>
                                </div>
                                <div className="flex gap-1.5">
                                    <span className="w-2.5 h-2.5 bg-[#0d7ff2] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <span className="w-2.5 h-2.5 bg-[#0d7ff2] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <span className="w-2.5 h-2.5 bg-[#0d7ff2] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                                <span className={theme.textMuted}>Analyzing...</span>
                            </div>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Suggestions - Categorized */}
            {messages.length <= 2 && (
                <div className={`shrink-0 px-6 py-5 border-t ${theme.divider} relative z-10`}>
                    <p className={`text-xs font-bold uppercase tracking-wider ${theme.textMuted} mb-4`}>Quick Start Questions</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {suggestionCategories.map((cat, cidx) => (
                            <div key={cidx} className={`rounded-xl border ${theme.card} p-4 hover:border-[#0d7ff2]/50 transition-all`}>
                                <div className="flex items-center gap-2 mb-3">
                                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${cat.color} flex items-center justify-center shadow-lg`}>
                                        <span className="material-symbols-outlined text-white text-sm">{cat.icon}</span>
                                    </div>
                                    <span className={`text-sm font-bold ${theme.text}`}>{cat.category}</span>
                                </div>
                                <div className="space-y-2">
                                    {cat.questions.map((q, qidx) => (
                                        <button
                                            key={qidx}
                                            onClick={() => handleSuggestion(q)}
                                            className={`w-full text-left p-2.5 rounded-lg text-xs ${isDarkMode ? 'bg-slate-800/50 hover:bg-slate-800' : 'bg-gray-100 hover:bg-gray-200'} ${theme.textMuted} hover:text-[#0d7ff2] transition-all`}
                                        >
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Input Area */}
            <div className={`shrink-0 p-5 border-t ${theme.divider} ${isDarkMode ? 'bg-[#1a202c]/80' : 'bg-white/80'} backdrop-blur-xl relative z-10`}>
                <div className="flex items-end gap-4">
                    <div className="flex-1 relative">
                        <textarea
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyPress}
                            placeholder="Ask about pricing, revenue, marketing strategies..."
                            rows={1}
                            className={`w-full resize-none rounded-xl border-2 px-5 py-4 pr-14 text-sm focus:border-[#0d7ff2] focus:ring-4 focus:ring-[#0d7ff2]/20 outline-none transition-all ${theme.input}`}
                            style={{ minHeight: '56px', maxHeight: '120px' }}
                        />
                        <div className="absolute right-4 bottom-3.5 flex items-center gap-2">
                            <span className={`text-xs ${theme.textMuted}`}>{input.length}/500</span>
                        </div>
                    </div>
                    <button
                        onClick={handleSend}
                        disabled={!input.trim() || loading}
                        className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#0d7ff2] to-purple-600 text-white flex items-center justify-center shadow-xl shadow-[#0d7ff2]/30 hover:shadow-[#0d7ff2]/50 hover:scale-105 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                        {loading ? (
                            <span className="material-symbols-outlined animate-spin">progress_activity</span>
                        ) : (
                            <span className="material-symbols-outlined">send</span>
                        )}
                    </button>
                </div>
                <div className="flex items-center justify-between mt-3">
                    <p className={`text-xs ${theme.textMuted}`}>
                        <span className="material-symbols-outlined text-xs align-middle mr-1">info</span>
                        AI provides insights based on your data. Verify recommendations.
                    </p>
                    <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                        <span className={`text-xs ${theme.textMuted}`}>Powered by Qwen AI</span>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fadeIn { animation: fadeIn 0.4s ease-out; }
                @keyframes float {
                    0%, 100% { transform: translateY(0px); }
                    50% { transform: translateY(-20px); }
                }
                .animate-float { animation: float 8s ease-in-out infinite; }
                .animate-float-delayed { animation: float 8s ease-in-out infinite 3s; }
                @keyframes glow {
                    0%, 100% { box-shadow: 0 0 20px rgba(147, 51, 234, 0.3); }
                    50% { box-shadow: 0 0 40px rgba(147, 51, 234, 0.5); }
                }
                .animate-glow { animation: glow 3s ease-in-out infinite; }
            `}</style>
        </div>
    );
};

export default AIAgent;
