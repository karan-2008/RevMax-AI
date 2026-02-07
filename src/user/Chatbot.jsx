import React, { useState, useRef, useEffect } from 'react';
import { getChatbotResponse } from '../services/qwen';

const Chatbot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content: "Hello! 👋 Welcome to RevMax Hotels. I'm your AI assistant powered by Qwen. How can I help you today?\n\n• Room availability & pricing\n• Amenities & facilities\n• Booking assistance\n• Special requests"
        }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = async () => {
        if (!input.trim() || loading) return;

        const userMessage = { role: 'user', content: input.trim() };
        setMessages(prev => [...prev, userMessage]);
        const currentInput = input.trim();
        setInput('');
        setLoading(true);

        try {
            const response = await getChatbotResponse(currentInput, messages);
            setMessages(prev => [...prev, { role: 'assistant', content: response }]);
        } catch (error) {
            console.error('Chatbot error:', error);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "I'm having trouble connecting right now. Please contact us at +1 (555) 123-4567 or reservations@revmaxhotels.com for immediate assistance."
            }]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const quickReplies = [
        "What rooms are available?",
        "What are the amenities?",
        "How do I book a room?",
        "Cancellation policy?"
    ];

    return (
        <>
            {/* Floating Chat Button with Animations */}
            <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
                {/* Tooltip */}
                {!isOpen && (
                    <div className="animate-bounce-slow bg-gradient-to-r from-[#0d7ff2] to-teal-500 text-white px-4 py-2 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 relative">
                        <span className="material-symbols-outlined text-lg">chat</span>
                        Need help? Chat with us!
                        <span className="absolute -bottom-2 right-6 w-3 h-3 bg-teal-500 rotate-45 transform"></span>
                    </div>
                )}

                {/* Main Button */}
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={`relative flex items-center justify-center w-16 h-16 rounded-full shadow-2xl transition-all duration-300 ${isOpen
                            ? 'bg-slate-700 hover:bg-slate-600'
                            : 'bg-gradient-to-r from-[#0d7ff2] to-teal-500 hover:scale-110'
                        }`}
                >
                    {/* Pulse Rings */}
                    {!isOpen && (
                        <>
                            <span className="absolute inset-0 rounded-full bg-[#0d7ff2] animate-ping opacity-30"></span>
                            <span className="absolute inset-0 rounded-full bg-[#0d7ff2] animate-pulse opacity-20"></span>
                        </>
                    )}
                    <span className="material-symbols-outlined text-white text-3xl relative z-10">
                        {isOpen ? 'close' : 'chat'}
                    </span>
                </button>
            </div>

            {/* Chat Window */}
            {isOpen && (
                <div className="fixed bottom-28 right-6 z-50 w-[400px] max-w-[calc(100vw-48px)] h-[550px] bg-[#1a202c] border border-slate-700 rounded-2xl shadow-2xl shadow-black/50 flex flex-col overflow-hidden animate-scale-in">
                    {/* Header */}
                    <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-[#0d7ff2] to-teal-500">
                        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-white/20">
                            <span className="material-symbols-outlined text-white text-2xl">smart_toy</span>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-white font-bold text-lg">RevMax Assistant</h3>
                            <div className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                                <span className="text-white/80 text-sm">Online • Qwen AI</span>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                        >
                            <span className="material-symbols-outlined text-white text-xl">close</span>
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap ${msg.role === 'user'
                                            ? 'bg-[#0d7ff2] text-white rounded-br-sm'
                                            : 'bg-slate-800 text-slate-200 rounded-bl-sm'
                                        }`}
                                >
                                    {msg.content}
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="bg-slate-800 text-slate-200 px-4 py-3 rounded-2xl rounded-bl-sm">
                                    <div className="flex items-center gap-1.5">
                                        <span className="size-2.5 rounded-full bg-[#0d7ff2] animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <span className="size-2.5 rounded-full bg-[#0d7ff2] animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <span className="size-2.5 rounded-full bg-[#0d7ff2] animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick Replies */}
                    {messages.length <= 2 && (
                        <div className="px-4 py-2 border-t border-slate-800 flex flex-wrap gap-2">
                            {quickReplies.map((reply, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setInput(reply)}
                                    className="px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                                >
                                    {reply}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Input */}
                    <div className="p-4 border-t border-slate-700 bg-slate-900/50">
                        <div className="flex items-center gap-3">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Type your message..."
                                className="flex-1 h-12 px-4 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:border-[#0d7ff2] focus:outline-none transition-colors text-sm"
                            />
                            <button
                                onClick={sendMessage}
                                disabled={!input.trim() || loading}
                                className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-r from-[#0d7ff2] to-teal-500 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
                            >
                                <span className="material-symbols-outlined text-white">send</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Custom Animation Styles */}
            <style>{`
                @keyframes bounce-slow {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-8px); }
                }
                .animate-bounce-slow {
                    animation: bounce-slow 2s ease-in-out infinite;
                }
                @keyframes scale-in {
                    from { opacity: 0; transform: scale(0.9) translateY(10px); }
                    to { opacity: 1; transform: scale(1) translateY(0); }
                }
                .animate-scale-in {
                    animation: scale-in 0.2s ease-out forwards;
                }
            `}</style>
        </>
    );
};

export default Chatbot;
