// ===============================================
// Gemini Clothing Advisor (FINAL WORKING VERSION)
// ===============================================

class ClothingAI {
    constructor() {
        // Your Gemini API key (from config.js)
        this.apiKey = CONFIG.OPENAI_API_KEY || "";
    }

    init() {
        const btn = document.getElementById("refresh-outfit-btn");
        if (btn) {
            btn.addEventListener("click", () => this.generateSuggestions());
        }
    }

    async generateSuggestions() {
        const weather = window.weatherApp?.currentWeather;
        if (!weather) {
            alert("Weather not loaded yet");
            return;
        }

        const temp = weather.main.temp;
        const condition = weather.weather[0].main;
        const description = weather.weather[0].description;
        const humidity = weather.main.humidity;
        const wind = weather.wind.speed;

        if (this.apiKey && this.apiKey.length > 5) {
            try {
                await this.getGeminiSuggestions(temp, condition, description, humidity, wind);
                return;
            } catch (e) {
                console.warn("Gemini failed → fallback", e);
            }
        }

        this.getRuleBasedSuggestions(temp, condition, description, humidity, wind);
    }

    // ============================
    // GEMINI API CALL (WORKING)
    // ============================
    async getGeminiSuggestions(temp, condition, description, humidity, windSpeed) {
        const prompt = `
You are an AI fashion expert. Suggest outfit recommendations.

Weather:
Temperature: ${temp}°C
Condition: ${condition}
Description: ${description}
Humidity: ${humidity}%
Wind: ${windSpeed} m/s

Respond using sections:
Top:
Bottom:
Footwear:
Accessories:
Carry:
Laundry Tip:
Color Palette:
Checklist:
`;

        const url = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`;

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        const data = await response.json();

        if (!data.candidates) {
            throw new Error("Invalid Gemini response");
        }

        const text = data.candidates[0].content.parts[0].text;
        this.parseAndDisplaySuggestions(text);
    }

    // Extract each section
    extract(text, field) {
        const regex = new RegExp(`${field}:(.*?)(?=\\n[A-Z][a-z]|$)`, "s");
        const match = text.match(regex);
        return match ? match[1].trim() : "";
    }

    parseAndDisplaySuggestions(text) {
        const map = {
            top: "outfit-top",
            bottom: "outfit-bottom",
            footwear: "outfit-footwear",
            accessories: "outfit-accessories",
            carry: "outfit-carry",
            laundry: "laundry-tip",
            "color palette": "color-palette",
            checklist: "wardrobe-checklist"
        };

        for (let key in map) {
            const el = document.getElementById(map[key]);
            if (el) el.textContent = this.extract(text, key) || "--";
        }
    }

    // ============================================
    // Rule-based fallback (if Gemini fails)
    // ============================================
    getRuleBasedSuggestions(temp, condition, desc, humidity, wind) {
        let top, bottom, footwear, accessories, carry, palette, laundry, checklist;

        if (temp < 10) {
            top = "Warm jacket or hoodie";
            bottom = "Full pants";
            footwear = "Boots";
            accessories = "Scarf";
            palette = "Dark winter tones";
        } else if (temp < 20) {
            top = "Light jacket";
            bottom = "Jeans";
            footwear = "Sneakers";
            accessories = "Cap";
            palette = "Neutral colors";
        } else if (temp < 30) {
            top = "T-shirt";
            bottom = "Shorts";
            footwear = "Sneakers";
            accessories = "Sunglasses";
            palette = "Bright colors";
        } else {
            top = "Sleeveless or breathable tee";
            bottom = "Shorts";
            footwear = "Sandals";
            accessories = "Wide hat";
            palette = "Pastel tones";
        }

        if (condition === "Rain") {
            carry = "Umbrella";
            footwear = "Waterproof boots";
            laundry = "Avoid drying outside";
        } else {
            carry = "Water bottle";
            laundry = "Good drying weather";
        }

        document.getElementById("outfit-top").textContent = top;
        document.getElementById("outfit-bottom").textContent = bottom;
        document.getElementById("outfit-footwear").textContent = footwear;
        document.getElementById("outfit-accessories").textContent = accessories;
        document.getElementById("outfit-carry").textContent = carry;
        document.getElementById("laundry-tip").textContent = laundry;
        document.getElementById("color-palette").textContent = palette;
        document.getElementById("wardrobe-checklist").textContent = "Phone, wallet, keys, water bottle";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.clothingAI = new ClothingAI();
    clothingAI.init();
});
