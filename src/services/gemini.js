const GEMINI_API_KEY = 'AIzaSyBAvrpkjsyITvjkBo2EcG6EeofjxcLm79U';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

export const getPricingRecommendation = async (data) => {
    const occupancyRate = ((data.bookedRooms / data.totalRooms) * 100).toFixed(1);

    const prompt = `
    You are a Hotel Revenue Management AI. Analyze this data and recommend an optimal room price:
    
    Room Type: ${data.roomType}
    Base Price: $${data.basePrice}
    Current Price: $${data.currentPrice}
    Total Rooms: ${data.totalRooms}
    Booked Rooms: ${data.bookedRooms}
    Occupancy: ${occupancyRate}%
    Season: ${data.season}
    Event Impact Factor: ${data.eventImpact}
    Competitor Avg Price: $${data.competitorPrice}
    Date: ${data.date}
    
    Calculate an optimal price based on:
    - High demand (>80% occupancy) = increase price 10-20%
    - Low demand (<50% occupancy) = decrease price 5-15%
    - Events increase demand by the impact factor
    - Stay competitive with competitor pricing
    
    Return ONLY valid JSON (no markdown):
    {"suggestedPrice": number, "changePercent": number, "reasoning": "string", "confidence": number}
    `;

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.3,
                    maxOutputTokens: 256,
                }
            })
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const result = await response.json();

        if (result.candidates?.[0]?.content?.parts?.[0]?.text) {
            const text = result.candidates[0].content.parts[0].text;
            // Clean any markdown formatting
            const jsonString = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
            const parsed = JSON.parse(jsonString);

            // Normalize response to expected format
            return {
                suggestedPrice: Math.round(parsed.suggestedPrice || parsed.suggested_price || data.currentPrice * 1.05),
                changePercent: Math.round(parsed.changePercent || parsed.change_percentage || 5),
                reasoning: parsed.reasoning || "AI-optimized based on market conditions",
                confidence: parsed.confidence || 85,
            };
        }

        throw new Error("Invalid response structure from Gemini");

    } catch (error) {
        console.error("Gemini API error:", error);

        // Fallback: Calculate price locally based on simple rules
        const occupancy = data.bookedRooms / data.totalRooms;
        let priceMultiplier = 1;

        if (occupancy > 0.8) priceMultiplier = 1.15;
        else if (occupancy > 0.6) priceMultiplier = 1.05;
        else if (occupancy < 0.4) priceMultiplier = 0.9;

        // Factor in events
        priceMultiplier += data.eventImpact || 0;

        // Stay competitive
        if (data.competitorPrice && data.competitorPrice < data.currentPrice * 0.9) {
            priceMultiplier -= 0.05;
        }

        const suggestedPrice = Math.round(data.currentPrice * priceMultiplier);
        const changePercent = Math.round(((suggestedPrice - data.currentPrice) / data.currentPrice) * 100);

        return {
            suggestedPrice,
            changePercent,
            reasoning: `Calculated based on ${(occupancy * 100).toFixed(0)}% occupancy and market conditions (fallback mode)`,
            confidence: 70,
        };
    }
};
