// Qwen AI Service for RevMax AI
// Using Qwen API for dynamic pricing, recommendations, analytics, and chatbot

const QWEN_API_KEY = import.meta.env.VITE_QWEN_API_KEY || 'demo-key';
const QWEN_API_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';

// Check if API is configured
const isAPIConfigured = () => QWEN_API_KEY && QWEN_API_KEY !== 'demo-key';

// Helper function to call Qwen API
const callQwenAPI = async (messages, maxTokens = 500) => {
    // If no valid API key, return null immediately to trigger fallback
    if (!isAPIConfigured()) {
        console.log('Qwen API key not configured, using fallback responses');
        return null;
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

        const response = await fetch(QWEN_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${QWEN_API_KEY}`
            },
            body: JSON.stringify({
                model: 'qwen-plus',
                messages: messages,
                max_tokens: maxTokens,
                temperature: 0.7
            }),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            console.error('Qwen API HTTP error:', response.status);
            return null;
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || null;
    } catch (error) {
        if (error.name === 'AbortError') {
            console.error('Qwen API request timed out');
        } else {
            console.error('Qwen API Error:', error);
        }
        return null;
    }
};

// Dynamic Pricing Recommendation
export const getPricingRecommendation = async (data) => {
    const prompt = `You are an expert Hotel Revenue Manager AI. Calculate the optimal room price based on:

Current Base Price: $${data.basePrice}
Total Rooms: ${data.totalRooms}
Booked Rooms: ${data.bookedRooms}
Occupancy Rate: ${((data.bookedRooms / data.totalRooms) * 100).toFixed(1)}%
Day of Week: ${data.dayOfWeek || new Date().toLocaleDateString('en-US', { weekday: 'long' })}
Season: ${data.season || 'Regular'}
Local Events: ${data.events || 'None'}
Competitor Prices: ${data.competitorPrices || 'Not available'}

Analyze demand patterns and provide optimal pricing. Respond ONLY with valid JSON:
{
    "recommendedPrice": <number>,
    "confidence": <number 0-100>,
    "reasoning": "<brief explanation>",
    "demandLevel": "<low|medium|high|very_high>",
    "priceChange": <percentage change from base>,
    "expectedOccupancy": <projected occupancy percentage>
}`;

    const messages = [
        { role: 'system', content: 'You are a hotel revenue management AI that provides pricing recommendations in JSON format only.' },
        { role: 'user', content: prompt }
    ];

    const response = await callQwenAPI(messages);

    if (response) {
        try {
            // Extract JSON from response
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        } catch (e) {
            console.error('JSON parse error:', e);
        }
    }

    // Fallback calculation
    const occupancyRate = data.bookedRooms / data.totalRooms;
    let multiplier = 1;

    if (occupancyRate >= 0.9) multiplier = 1.35;
    else if (occupancyRate >= 0.75) multiplier = 1.20;
    else if (occupancyRate >= 0.5) multiplier = 1.05;
    else if (occupancyRate >= 0.3) multiplier = 0.95;
    else multiplier = 0.85;

    const recommendedPrice = Math.round(data.basePrice * multiplier);

    return {
        recommendedPrice,
        confidence: 75,
        reasoning: `Based on ${(occupancyRate * 100).toFixed(0)}% occupancy, AI suggests ${multiplier > 1 ? 'increasing' : 'decreasing'} price by ${Math.abs((multiplier - 1) * 100).toFixed(0)}%`,
        demandLevel: occupancyRate >= 0.75 ? 'high' : occupancyRate >= 0.5 ? 'medium' : 'low',
        priceChange: Math.round((multiplier - 1) * 100),
        expectedOccupancy: Math.min(95, Math.round(occupancyRate * 100 + (multiplier < 1 ? 10 : -5)))
    };
};

// Analytics Insights
export const getAnalyticsInsights = async (analyticsData) => {
    const prompt = `Analyze this hotel performance data and provide actionable insights:

Revenue This Month: $${analyticsData.revenue || 0}
Bookings: ${analyticsData.bookings || 0}
Average Occupancy: ${analyticsData.occupancy || 0}%
Revenue Growth: ${analyticsData.growth || 0}%
Top Room Type: ${analyticsData.topRoom || 'Standard'}
Average Daily Rate: $${analyticsData.adr || 0}

Provide 3-4 key insights and recommendations. Respond with JSON:
{
    "insights": [
        {"title": "<insight title>", "description": "<brief description>", "impact": "<positive|negative|neutral>", "action": "<recommended action>"}
    ],
    "forecast": "<brief revenue forecast>",
    "topOpportunity": "<biggest opportunity to improve revenue>"
}`;

    const messages = [
        { role: 'system', content: 'You are a hotel analytics AI providing business insights in JSON format.' },
        { role: 'user', content: prompt }
    ];

    const response = await callQwenAPI(messages, 600);

    if (response) {
        try {
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        } catch (e) {
            console.error('JSON parse error:', e);
        }
    }

    // Fallback insights
    return {
        insights: [
            { title: 'Occupancy Trending Up', description: 'Current occupancy shows positive momentum', impact: 'positive', action: 'Consider modest price increases' },
            { title: 'Weekend Demand', description: 'Weekend bookings performing above average', impact: 'positive', action: 'Implement weekend premium pricing' },
            { title: 'Midweek Opportunity', description: 'Midweek occupancy has room for improvement', impact: 'neutral', action: 'Launch midweek promotions' }
        ],
        forecast: 'Revenue expected to grow 5-10% next month based on current trends',
        topOpportunity: 'Optimize dynamic pricing for high-demand periods'
    };
};

// Chatbot Response - Enhanced with better fallback
export const getChatbotResponse = async (userMessage, conversationHistory = []) => {
    const systemPrompt = `You are RevMax AI Assistant, a helpful and friendly customer service chatbot for RevMax Hotels - a premium hotel with AI-powered dynamic pricing.

Key Hotel Information:
- Room Types: Standard Room ($100-150), Deluxe Suite ($200-300), Family Suite ($300-400)
- Check-in: 3:00 PM | Check-out: 11:00 AM
- Amenities: Spa, Pool, Fitness Center, Restaurant, Room Service, Free WiFi, Valet Parking
- Location: 123 Luxury Avenue, Downtown District
- Contact: +1 (555) 123-4567 | reservations@revmaxhotels.com
- Policies: Free cancellation up to 24 hours before check-in, Pets welcome ($50/night)
- AI Pricing: Prices adjust dynamically based on demand - always fair market value!

Guidelines:
- Be warm, professional, and concise (max 100 words per response)
- For booking requests, guide them to the website booking page
- Highlight AI-powered pricing as a benefit (always fair prices)
- If unsure, offer to connect with human staff`;

    const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.slice(-6).map(m => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.content
        })),
        { role: 'user', content: userMessage }
    ];

    const response = await callQwenAPI(messages, 256);

    // If we got a response from the API, return it
    if (response) {
        return response;
    }

    // Smart fallback responses based on user message keywords
    const lowerMessage = userMessage.toLowerCase();

    if (lowerMessage.includes('room') || lowerMessage.includes('available')) {
        return "🏨 We have several room types available!\n\n• **Standard Room** - $100-150/night (comfort & value)\n• **Deluxe Suite** - $200-300/night (luxury & space)\n• **Family Suite** - $300-400/night (perfect for families)\n\nPrices adjust dynamically for the best value. Would you like to book a room? Head to our booking page to see real-time availability!";
    }

    if (lowerMessage.includes('amenities') || lowerMessage.includes('facilities') || lowerMessage.includes('pool') || lowerMessage.includes('spa')) {
        return "✨ RevMax Hotels offers premium amenities:\n\n• 🏊 Heated Pool & Jacuzzi\n• 💆 Full-Service Spa\n• 🏋️ 24/7 Fitness Center\n• 🍽️ Fine Dining Restaurant\n• 📶 High-Speed WiFi\n• 🚗 Valet Parking\n\nAll guests enjoy complimentary access to these facilities!";
    }

    if (lowerMessage.includes('book') || lowerMessage.includes('reserv')) {
        return "📅 Ready to book? Great choice!\n\nYou can book directly on our website's booking page. Our AI-powered pricing ensures you always get the best available rate!\n\n**Check-in:** 3:00 PM\n**Check-out:** 11:00 AM\n\nNeed help? Call us at +1 (555) 123-4567";
    }

    if (lowerMessage.includes('cancel') || lowerMessage.includes('refund') || lowerMessage.includes('policy')) {
        return "📋 Our Cancellation Policy:\n\n✅ **Free cancellation** up to 24 hours before check-in\n✅ Full refund processed within 5-7 business days\n✅ No-show charges: First night's rate\n\nQuestions? Our team is here to help at +1 (555) 123-4567";
    }

    if (lowerMessage.includes('price') || lowerMessage.includes('cost') || lowerMessage.includes('rate')) {
        return "💰 Our AI-Powered Dynamic Pricing:\n\nPrices adjust in real-time based on demand to ensure you always get fair market value!\n\n• **Standard:** $100-150/night\n• **Deluxe:** $200-300/night  \n• **Family:** $300-400/night\n\nCheck our booking page for today's best rates!";
    }

    if (lowerMessage.includes('pet') || lowerMessage.includes('dog') || lowerMessage.includes('cat')) {
        return "🐾 Yes, pets are welcome at RevMax Hotels!\n\n• Pet fee: $50/night\n• We provide pet beds and bowls\n• Nearby dog park walking distance\n\nPlease let us know during booking so we can prepare your room!";
    }

    if (lowerMessage.includes('location') || lowerMessage.includes('address') || lowerMessage.includes('where')) {
        return "📍 We're located at:\n\n**123 Luxury Avenue**\nDowntown District\n\n🚗 Easy access from highway\n✈️ 20 minutes from airport\n🚇 Near public transit\n\nNeed directions? Call us at +1 (555) 123-4567";
    }

    if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
        return "Hello! 👋 Welcome to RevMax Hotels!\n\nI'm your AI assistant, here to help with:\n• Room availability & pricing\n• Amenities information\n• Booking assistance\n• Special requests\n\nHow can I assist you today?";
    }

    // Default response
    return "Thank you for reaching out! 😊\n\nI'd love to help you with:\n• 🏨 Room bookings & availability\n• ✨ Amenities & facilities\n• 📋 Policies & pricing\n\nOr connect with our team directly at:\n📞 +1 (555) 123-4567\n📧 reservations@revmaxhotels.com\n\nWhat would you like to know?";
};

// Room Recommendations
export const getRoomRecommendations = async (rooms) => {
    const roomData = rooms.map(r => ({
        type: r.room_type,
        basePrice: r.base_price,
        currentPrice: r.current_ai_price,
        available: r.available_rooms,
        total: r.total_rooms
    }));

    const prompt = `Analyze these hotel rooms and suggest pricing optimizations:

${JSON.stringify(roomData, null, 2)}

For each room, provide a recommendation. Respond with JSON array:
[
    {
        "roomType": "<room type name>",
        "currentPrice": <current price>,
        "suggestedPrice": <recommended price>,
        "action": "<increase|decrease|maintain>",
        "reason": "<brief reasoning>",
        "priority": "<high|medium|low>",
        "estimatedImpact": "<expected revenue impact>"
    }
]`;

    const messages = [
        { role: 'system', content: 'You are a hotel pricing optimization AI. Respond only with valid JSON array.' },
        { role: 'user', content: prompt }
    ];

    const response = await callQwenAPI(messages, 800);

    if (response) {
        try {
            const jsonMatch = response.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        } catch (e) {
            console.error('JSON parse error:', e);
        }
    }

    // Fallback recommendations
    return rooms.map(room => ({
        roomType: room.room_type,
        currentPrice: room.current_ai_price || room.base_price,
        suggestedPrice: Math.round(room.base_price * 1.1),
        action: 'increase',
        reason: 'Market conditions suggest a modest price increase',
        priority: 'medium',
        estimatedImpact: '+5% revenue potential'
    }));
};

export default {
    getPricingRecommendation,
    getAnalyticsInsights,
    getChatbotResponse,
    getRoomRecommendations
};
