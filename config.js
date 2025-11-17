// Configuration and Constants
const CONFIG = {
    OPENWEATHER_API_KEY: '76877d8f638aa531bbfb4026493e591f',
    OPENWEATHER_BASE_URL: 'https://api.openweathermap.org/data/2.5',

    // ⭐ Required for Gemini Clothing AI
    GEMINI_API_KEY: "AIzaSyBknw6hJoDm5txp7ueeDofLutxi8tIuEI0",
    // Demo Mode (when no API key)
    DEMO_MODE: true, // Will be set to false when API key is added
    
    // Default Settings
    DEFAULT_CITY: 'London',
    DEFAULT_UNITS: 'metric', // metric or imperial
    
    // LocalStorage Keys
    STORAGE_KEYS: {
        API_KEY: 'WV_API',
        UNITS: 'WV_UNITS',
        LAST_CITY: 'WV_LAST_CITY',
        MUTE: 'WV_MUTE',
        AMBIENCE: 'WV_AMBIENCE',
        JOURNAL: 'WV_JOURNAL',
        FAVORITES: 'WV_FAVORITES',
        OPENAI_KEY: 'WV_OPENAI_KEY',
        HIGH_SCORE: 'WV_HIGH_SCORE'
    },
    
    // Demo Weather Data
    DEMO_WEATHER: {
        coord: { lon: -0.1257, lat: 51.5085 },
        weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
        base: 'stations',
        main: {
            temp: 18,
            feels_like: 17,
            temp_min: 16,
            temp_max: 20,
            pressure: 1013,
            humidity: 65
        },
        visibility: 10000,
        wind: { speed: 3.5, deg: 220 },
        clouds: { all: 0 },
        dt: Math.floor(Date.now() / 1000),
        sys: {
            type: 2,
            id: 2019646,
            country: 'GB',
            sunrise: Math.floor(Date.now() / 1000) - 3600 * 2,
            sunset: Math.floor(Date.now() / 1000) + 3600 * 8
        },
        timezone: 0,
        id: 2643743,
        name: 'London',
        cod: 200
    },
    
    // Weather Condition Mappings
    WEATHER_THEMES: {
        'Clear': 'sunny',
        'Clouds': 'cloudy',
        'Rain': 'rainy',
        'Drizzle': 'rainy',
        'Thunderstorm': 'storm',
        'Snow': 'snowy',
        'Mist': 'cloudy',
        'Smoke': 'cloudy',
        'Haze': 'cloudy',
        'Dust': 'cloudy',
        'Fog': 'cloudy',
        'Sand': 'cloudy',
        'Ash': 'cloudy',
        'Squall': 'storm',
        'Tornado': 'storm'
    },
    
    // Weather Icons
    WEATHER_ICONS: {
        'Clear': '☀️',
        'Clouds': '☁️',
        'Rain': '🌧️',
        'Drizzle': '🌦️',
        'Thunderstorm': '⛈️',
        'Snow': '❄️',
        'Mist': '🌫️',
        'Smoke': '🌫️',
        'Haze': '🌫️',
        'Dust': '🌫️',
        'Fog': '🌫️',
        'Sand': '🌫️',
        'Ash': '🌫️',
        'Squall': '💨',
        'Tornado': '🌪️'
    },
    
    // Sound URLs (using free sound effects)
    SOUNDS: {
        'sunny': 'https://assets.mixkit.co/active_storage/sfx/2462/2462-preview.mp3',
        'cloudy': 'https://assets.mixkit.co/active_storage/sfx/2393/2393-preview.mp3',
        'rainy': 'https://assets.mixkit.co/active_storage/sfx/2390/2390-preview.mp3',
        'storm': 'https://assets.mixkit.co/active_storage/sfx/1291/1291-preview.mp3',
        'snowy': 'https://assets.mixkit.co/active_storage/sfx/2393/2393-preview.mp3',
        'night': 'https://assets.mixkit.co/active_storage/sfx/2462/2462-preview.mp3'
    },
    
    // Major Cities for Globe Tour
    TOUR_CITIES: [
        { name: 'New York', lat: 40.7128, lon: -74.0060 },
        { name: 'London', lat: 51.5074, lon: -0.1278 },
        { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
        { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
        { name: 'Paris', lat: 48.8566, lon: 2.3522 },
        { name: 'Dubai', lat: 25.2048, lon: 55.2708 },
        { name: 'Singapore', lat: 1.3521, lon: 103.8198 },
        { name: 'Mumbai', lat: 19.0760, lon: 72.8777 }
    ],
    
    // Writing Prompts for Journal
    JOURNAL_PROMPTS: [
        "How does today's weather match your mood?",
        "What's your favorite weather memory?",
        "If you could control the weather today, what would you choose?",
        "How does the weather affect your productivity?",
        "Describe the perfect weather day for you.",
        "What weather makes you feel most alive?",
        "How has the weather influenced your plans today?",
        "What's the most extreme weather you've experienced?",
        "How does the current weather inspire you?",
        "What activities does this weather make you want to do?"
    ],
    
    // Fun Weather Facts
    FUN_FACTS: [
        "The highest temperature ever recorded on Earth was 56.7°C (134°F) in Death Valley, California.",
        "Lightning strikes the Earth about 100 times every second.",
        "A single lightning bolt can heat the air around it to 30,000°C (54,000°F).",
        "The fastest wind speed ever recorded was 408 km/h during Tropical Cyclone Olivia in 1996.",
        "About 100 million water droplets make up a typical cloud per cubic meter.",
        "Mawsynram, India is the wettest place on Earth with 11,871mm of annual rainfall.",
        "Antarctica is technically a desert despite all its ice and snow.",
        "A raindrop falls at approximately 32 km/h (20 mph).",
        "Snowflakes can take up to an hour to reach the ground.",
        "The largest hailstone ever recorded was 20 cm (8 inches) in diameter."
    ]
};

// Utility Functions
const Utils = {
    // Get from localStorage
    getStorage(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : defaultValue;
        } catch {
            return defaultValue;
        }
    },
    
    // Set to localStorage
    setStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch {
            return false;
        }
    },
    
    // Format temperature
    formatTemp(temp, units = 'metric') {
        return Math.round(temp);
    },
    
    // Format date
    formatDate(timestamp) {
        return new Date(timestamp * 1000).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        });
    },
    
    // Format time
    formatTime(timestamp) {
        return new Date(timestamp * 1000).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    },
    
    // Get current time
    getCurrentTime() {
        return new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    },
    
    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    // Random element from array
    randomFrom(array) {
        return array[Math.floor(Math.random() * array.length)];
    },
    
    // Generate demo forecast data
    generateDemoForecast() {
        const forecast = { list: [] };
        const baseTemp = 18;
        const conditions = ['Clear', 'Clouds', 'Rain', 'Clouds', 'Clear'];
        
        for (let i = 0; i < 40; i++) {
            const dt = Math.floor(Date.now() / 1000) + (i * 3 * 3600);
            const temp = baseTemp + Math.sin(i / 8) * 5 + (Math.random() - 0.5) * 3;
            const condition = conditions[i % conditions.length];
            
            forecast.list.push({
                dt: dt,
                main: {
                    temp: temp,
                    feels_like: temp - 1,
                    temp_min: temp - 2,
                    temp_max: temp + 2,
                    pressure: 1013,
                    humidity: 60 + Math.random() * 20
                },
                weather: [{
                    id: 800,
                    main: condition,
                    description: condition.toLowerCase(),
                    icon: '01d'
                }],
                clouds: { all: condition === 'Clouds' ? 75 : 20 },
                wind: { speed: 2 + Math.random() * 3, deg: 220 },
                visibility: 10000,
                pop: condition === 'Rain' ? 0.8 : 0.2,
                dt_txt: new Date(dt * 1000).toISOString()
            });
        }
        
        return forecast;
    },
    
    // Generate demo air quality data
    generateDemoAirQuality() {
        return {
            list: [{
                main: { aqi: 2 },
                components: {
                    co: 201.94,
                    no: 0.01,
                    no2: 0.78,
                    o3: 68.66,
                    so2: 0.64,
                    pm2_5: 0.5,
                    pm10: 0.54,
                    nh3: 0.12
                }
            }]
        };
    }
};

// Check if API key is configured
if (CONFIG.OPENWEATHER_API_KEY && CONFIG.OPENWEATHER_API_KEY.length > 10) {
    CONFIG.DEMO_MODE = false;
}