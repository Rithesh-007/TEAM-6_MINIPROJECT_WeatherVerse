// Main Application Controller
class WeatherApp {
    constructor() {
        this.currentWeather = null;
        this.forecast = null;
        this.currentCity = Utils.getStorage(CONFIG.STORAGE_KEYS.LAST_CITY, CONFIG.DEFAULT_CITY);
        this.units = Utils.getStorage(CONFIG.STORAGE_KEYS.UNITS, CONFIG.DEFAULT_UNITS);
        this.isMuted = Utils.getStorage(CONFIG.STORAGE_KEYS.MUTE, false);
        this.currentTheme = 'night';
        this.soundTimeout = null;
        
        this.init();
    }
    
    async init() {
        this.setupEventListeners();
        this.startClock();
        
        // Show demo mode notice if applicable
        if (CONFIG.DEMO_MODE) {
            console.log('🌤️ Running in DEMO MODE - Add your OpenWeatherMap API key to config.js for real data');
        }
        
        await this.loadWeather(this.currentCity);
        this.updateSoundToggle();
        this.rotateFunFacts();
    }
    
    setupEventListeners() {
        // Tab Navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });
        
        // Search
        const searchInput = document.getElementById('city-search');
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.loadWeather(searchInput.value);
            }
        });
        
        // Location Button
        document.getElementById('location-btn').addEventListener('click', () => {
            this.getUserLocation();
        });
        
        // Sound Toggle
        document.getElementById('sound-toggle').addEventListener('click', () => {
            this.toggleSound();
        });
        
        // Unit Toggle
        document.getElementById('unit-toggle').addEventListener('click', () => {
            this.toggleUnits();
        });
        
        // Open Globe Button
        document.getElementById('open-globe-btn').addEventListener('click', () => {
            this.switchTab('globe');
        });
    }
    
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        
        // Update page content
        document.querySelectorAll('.page-content').forEach(page => {
            page.classList.toggle('active', page.id === `${tabName}-page`);
        });
        
        // Initialize page-specific content
        if (tabName === 'journal') {
            window.journalManager?.render();
        } else if (tabName === 'globe') {
            window.globeManager?.init();
        } else if (tabName === 'clothing') {
            window.clothingAI?.generateSuggestions();
        }
    }
    
    async loadWeather(city) {
        try {
            document.getElementById('loading-spinner').classList.remove('hidden');
            document.getElementById('hero-content').classList.add('hidden');
            
            if (CONFIG.DEMO_MODE) {
                // Use demo data
                await new Promise(resolve => setTimeout(resolve, 500)); // Simulate loading
                this.currentWeather = { ...CONFIG.DEMO_WEATHER };
                this.currentWeather.name = city;
                this.forecast = Utils.generateDemoForecast();
                this.airQuality = Utils.generateDemoAirQuality();
            } else {
                // Fetch real data
                const weatherResponse = await fetch(
                    `${CONFIG.OPENWEATHER_BASE_URL}/weather?q=${city}&appid=${CONFIG.OPENWEATHER_API_KEY}&units=${this.units}`
                );
                
                if (!weatherResponse.ok) {
                    throw new Error('City not found');
                }
                
                this.currentWeather = await weatherResponse.json();
                
                // Fetch forecast
                const forecastResponse = await fetch(
                    `${CONFIG.OPENWEATHER_BASE_URL}/forecast?q=${city}&appid=${CONFIG.OPENWEATHER_API_KEY}&units=${this.units}`
                );
                this.forecast = await forecastResponse.json();
                
                // Fetch air quality
                const { coord } = this.currentWeather;
                const airResponse = await fetch(
                    `${CONFIG.OPENWEATHER_BASE_URL}/air_pollution?lat=${coord.lat}&lon=${coord.lon}&appid=${CONFIG.OPENWEATHER_API_KEY}`
                );
                this.airQuality = await airResponse.json();
            }
            
            // Update UI
            this.updateUI();
            this.applyTheme();
            this.playWeatherSound();
            
            // Save last city
            Utils.setStorage(CONFIG.STORAGE_KEYS.LAST_CITY, city);
            this.currentCity = city;
            
            document.getElementById('loading-spinner').classList.add('hidden');
            document.getElementById('hero-content').classList.remove('hidden');
            
        } catch (error) {
            console.error('Error loading weather:', error);
            if (CONFIG.DEMO_MODE) {
                alert('Demo mode: City name updated. Real weather data requires API key in config.js');
                this.currentWeather.name = city;
                this.updateUI();
                document.getElementById('loading-spinner').classList.add('hidden');
                document.getElementById('hero-content').classList.remove('hidden');
            } else {
                alert('Failed to load weather data. Please check the city name and try again.');
                document.getElementById('loading-spinner').classList.add('hidden');
            }
        }
    }
    
    updateUI() {
        const { main, weather, wind, sys, name } = this.currentWeather;
        const condition = weather[0].main;
        
        // Hero Block
        document.getElementById('city-name').textContent = name + (CONFIG.DEMO_MODE ? ' (Demo)' : '');
        document.getElementById('main-temp').textContent = Utils.formatTemp(main.temp, this.units);
        document.getElementById('weather-icon').textContent = CONFIG.WEATHER_ICONS[condition] || '🌤️';
        document.getElementById('weather-desc').textContent = weather[0].description;
        document.getElementById('feels-like').textContent = Utils.formatTemp(main.feels_like, this.units);
        document.getElementById('wind-speed').textContent = Math.round(wind.speed * (this.units === 'metric' ? 3.6 : 1));
        document.getElementById('humidity').textContent = main.humidity;
        
        // Sun Times
        document.getElementById('sunrise-time').textContent = Utils.formatTime(sys.sunrise);
        document.getElementById('sunset-time').textContent = Utils.formatTime(sys.sunset);
        
        // Wear Tip
        this.updateWearTip(main.temp, condition);
        
        // Hourly Forecast
        this.renderHourlyForecast();
        
        // Weekly Forecast
        this.renderWeeklyForecast();
        
        // Air Quality
        this.renderAirQuality();
        
        // Comfort Index
        this.updateComfortIndex(main.temp, main.humidity);
        
        // Activity Chips
        this.renderActivityChips(condition, wind.speed, main.temp);
        
        // Update Journal Weather Summary
        document.getElementById('journal-current').textContent = 
            `${name}: ${Utils.formatTemp(main.temp, this.units)}° - ${weather[0].description}`;
        
        // Update Clothing Weather Summary
        document.getElementById('clothing-current').textContent = 
            `${name}: ${Utils.formatTemp(main.temp, this.units)}° - ${weather[0].description}`;
    }
    
    updateWearTip(temp, condition) {
        let tip = '';
        
        if (temp < 0) {
            tip = '🧥 Bundle up! Heavy winter coat, gloves, and warm layers recommended.';
        } else if (temp < 10) {
            tip = '🧥 Chilly! Wear a warm jacket and consider a scarf.';
        } else if (temp < 20) {
            tip = '👔 Mild weather. A light jacket or sweater should be perfect.';
        } else if (temp < 30) {
            tip = '👕 Pleasant! T-shirt weather with optional light layer.';
        } else {
            tip = '🩳 Hot! Light, breathable clothing recommended. Stay hydrated!';
        }
        
        if (condition === 'Rain' || condition === 'Drizzle') {
            tip += ' Don\'t forget your umbrella! ☂️';
        } else if (condition === 'Snow') {
            tip += ' Waterproof boots recommended! 👢';
        } else if (condition === 'Clear') {
            tip += ' Sunglasses might be useful! 😎';
        }
        
        document.getElementById('wear-tip-text').textContent = tip;
    }
    
    renderHourlyForecast() {
        const container = document.getElementById('hourly-forecast');
        container.innerHTML = '';
        
        // Get next 12 hours
        const hourlyData = this.forecast.list.slice(0, 12);
        
        hourlyData.forEach(hour => {
            const card = document.createElement('div');
            card.className = 'hourly-card';
            
            const time = new Date(hour.dt * 1000).toLocaleTimeString('en-US', {
                hour: 'numeric'
            });
            
            card.innerHTML = `
                <div class="time">${time}</div>
                <div class="icon">${CONFIG.WEATHER_ICONS[hour.weather[0].main] || '🌤️'}</div>
                <div class="temp">${Utils.formatTemp(hour.main.temp, this.units)}°</div>
            `;
            
            container.appendChild(card);
        });
    }
    
    renderWeeklyForecast() {
        const container = document.getElementById('weekly-forecast');
        container.innerHTML = '';
        
        // Group by day and get daily min/max
        const dailyData = {};
        this.forecast.list.forEach(item => {
            const date = new Date(item.dt * 1000).toDateString();
            if (!dailyData[date]) {
                dailyData[date] = {
                    temps: [],
                    conditions: [],
                    dt: item.dt
                };
            }
            dailyData[date].temps.push(item.main.temp);
            dailyData[date].conditions.push(item.weather[0].main);
        });
        
        // Get first 7 days
        Object.values(dailyData).slice(0, 7).forEach(day => {
            const card = document.createElement('div');
            card.className = 'weekly-card';
            
            const minTemp = Math.min(...day.temps);
            const maxTemp = Math.max(...day.temps);
            const condition = day.conditions[Math.floor(day.conditions.length / 2)];
            
            card.innerHTML = `
                <div class="day">${Utils.formatDate(day.dt)}</div>
                <div class="icon">${CONFIG.WEATHER_ICONS[condition] || '🌤️'}</div>
                <div class="temps">
                    <span class="high">${Utils.formatTemp(maxTemp, this.units)}°</span>
                    <span class="low">${Utils.formatTemp(minTemp, this.units)}°</span>
                </div>
            `;
            
            container.appendChild(card);
        });
    }
    
    renderAirQuality() {
        if (!this.airQuality || !this.airQuality.list || !this.airQuality.list[0]) {
            document.getElementById('aqi-text').textContent = 'Air quality data unavailable';
            return;
        }
        
        const aqi = this.airQuality.list[0].main.aqi;
        const aqiLevel = document.getElementById('aqi-level');
        const aqiText = document.getElementById('aqi-text');
        
        const aqiLevels = [
            { level: 1, class: 'aqi-good', text: 'Good - Air quality is satisfactory', width: '20%' },
            { level: 2, class: 'aqi-moderate', text: 'Moderate - Acceptable for most people', width: '40%' },
            { level: 3, class: 'aqi-unhealthy', text: 'Unhealthy for sensitive groups', width: '60%' },
            { level: 4, class: 'aqi-very-unhealthy', text: 'Unhealthy - Everyone may experience effects', width: '80%' },
            { level: 5, class: 'aqi-hazardous', text: 'Hazardous - Health warnings', width: '100%' }
        ];
        
        const current = aqiLevels[aqi - 1] || aqiLevels[0];
        aqiLevel.className = `aqi-level ${current.class}`;
        aqiLevel.style.width = current.width;
        aqiText.textContent = current.text;
        
        // UV Index (simulated - would need UV API)
        const uvIndex = Math.floor(Math.random() * 11);
        document.getElementById('uv-index').textContent = uvIndex;
        
        let uvAdvice = '';
        if (uvIndex < 3) uvAdvice = 'Low - Minimal protection needed';
        else if (uvIndex < 6) uvAdvice = 'Moderate - Seek shade during midday';
        else if (uvIndex < 8) uvAdvice = 'High - Protection essential';
        else if (uvIndex < 11) uvAdvice = 'Very High - Extra protection required';
        else uvAdvice = 'Extreme - Avoid sun exposure';
        
        document.getElementById('uv-advice').textContent = uvAdvice;
    }
    
    updateComfortIndex(temp, humidity) {
        let comfort = '';
        
        if (humidity > 70 && temp > 25) {
            comfort = '🥵 Muggy - High humidity makes it feel uncomfortable';
        } else if (humidity < 30) {
            comfort = '🏜️ Dry - Low humidity, stay hydrated';
        } else if (temp > 15 && temp < 25 && humidity > 40 && humidity < 60) {
            comfort = '😊 Pleasant - Ideal conditions!';
        } else if (temp < 10) {
            comfort = '🥶 Cold - Bundle up to stay warm';
        } else if (temp > 30) {
            comfort = '🔥 Hot - Seek shade and stay cool';
        } else {
            comfort = '👍 Comfortable - Nice weather overall';
        }
        
        document.getElementById('comfort-text').textContent = comfort;
    }
    
    renderActivityChips(condition, windSpeed, temp) {
        const container = document.getElementById('activity-chips');
        container.innerHTML = '';
        
        const activities = [
            { name: 'Running', good: condition === 'Clear' && temp > 10 && temp < 25 },
            { name: 'Cycling', good: windSpeed < 20 && condition !== 'Rain' },
            { name: 'Picnic', good: condition === 'Clear' && temp > 15 && temp < 30 },
            { name: 'Beach', good: condition === 'Clear' && temp > 25 },
            { name: 'Hiking', good: condition !== 'Rain' && condition !== 'Storm' && temp > 5 },
            { name: 'Photography', good: condition === 'Clouds' || (condition === 'Clear' && (new Date().getHours() < 10 || new Date().getHours() > 16)) }
        ];
        
        activities.forEach(activity => {
            const chip = document.createElement('div');
            chip.className = `activity-chip ${activity.good ? 'good' : 'bad'}`;
            chip.innerHTML = `
                <span>${activity.good ? '👍' : '👎'}</span>
                <span>${activity.name}</span>
            `;
            container.appendChild(chip);
        });
    }
    
    applyTheme() {
        const condition = this.currentWeather.weather[0].main;
        const hour = new Date().getHours();
        const isNight = hour < 6 || hour > 20;
        
        let theme = CONFIG.WEATHER_THEMES[condition] || 'cloudy';
        if (isNight && condition === 'Clear') {
            theme = 'night';
        }
        
        // Remove old theme classes
        document.body.className = document.body.className.replace(/theme-\w+/g, '');
        document.body.classList.add(`theme-${theme}`);
        
        this.currentTheme = theme;
        this.createWeatherEffects(theme);
    }
    
    createWeatherEffects(theme) {
        const effectsContainer = document.querySelector('.bg-effects');
        effectsContainer.innerHTML = '';
        
        if (theme === 'rainy' || theme === 'storm') {
            // Create rain drops
            for (let i = 0; i < 50; i++) {
                const drop = document.createElement('div');
                drop.className = 'rain-drop';
                drop.style.left = `${Math.random() * 100}%`;
                drop.style.animationDelay = `${Math.random() * 2}s`;
                drop.style.animationDuration = `${0.5 + Math.random() * 0.5}s`;
                effectsContainer.appendChild(drop);
            }
            
            // Add lightning for storm
            if (theme === 'storm') {
                setInterval(() => {
                    if (Math.random() > 0.95) {
                        const flash = document.createElement('div');
                        flash.className = 'lightning-flash';
                        effectsContainer.appendChild(flash);
                        setTimeout(() => flash.remove(), 200);
                    }
                }, 1000);
            }
        } else if (theme === 'snowy') {
            // Create snowflakes
            for (let i = 0; i < 30; i++) {
                const flake = document.createElement('div');
                flake.className = 'snowflake';
                flake.style.left = `${Math.random() * 100}%`;
                flake.style.animationDelay = `${Math.random() * 5}s`;
                flake.style.animationDuration = `${3 + Math.random() * 2}s`;
                effectsContainer.appendChild(flake);
            }
        } else if (theme === 'sunny') {
            // Create sun particles
            for (let i = 0; i < 20; i++) {
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.style.left = `${Math.random() * 100}%`;
                particle.style.top = `${Math.random() * 100}%`;
                particle.style.width = `${5 + Math.random() * 10}px`;
                particle.style.height = particle.style.width;
                particle.style.background = `rgba(255, 200, 0, ${0.3 + Math.random() * 0.3})`;
                particle.style.animationDelay = `${Math.random() * 3}s`;
                effectsContainer.appendChild(particle);
            }
        }
    }
    
    playWeatherSound() {
        if (this.isMuted) return;
        
        const audio = document.getElementById('weather-sound');
        const soundUrl = CONFIG.SOUNDS[this.currentTheme];
        
        if (soundUrl) {
            audio.src = soundUrl;
            audio.volume = 0.5;
            audio.play().catch(e => console.log('Audio play failed:', e));
            
            // Stop after 3 seconds
            if (this.soundTimeout) clearTimeout(this.soundTimeout);
            this.soundTimeout = setTimeout(() => {
                audio.pause();
                audio.currentTime = 0;
            }, 3000);
        }
    }
    
    toggleSound() {
        this.isMuted = !this.isMuted;
        Utils.setStorage(CONFIG.STORAGE_KEYS.MUTE, this.isMuted);
        this.updateSoundToggle();
        
        if (this.isMuted) {
            const audio = document.getElementById('weather-sound');
            audio.pause();
        }
    }
    
    updateSoundToggle() {
        const btn = document.getElementById('sound-toggle');
        btn.textContent = this.isMuted ? '🔇' : '🔊';
    }
    
    toggleUnits() {
        this.units = this.units === 'metric' ? 'imperial' : 'metric';
        Utils.setStorage(CONFIG.STORAGE_KEYS.UNITS, this.units);
        
        const btn = document.getElementById('unit-toggle');
        btn.textContent = this.units === 'metric' ? '°C' : '°F';
        
        this.loadWeather(this.currentCity);
    }
    
    getUserLocation() {
        if (CONFIG.DEMO_MODE) {
            alert('Demo mode: Geolocation requires API key. Add your OpenWeatherMap API key to config.js');
            return;
        }
        
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    
                    try {
                        const response = await fetch(
                            `${CONFIG.OPENWEATHER_BASE_URL}/weather?lat=${latitude}&lon=${longitude}&appid=${CONFIG.OPENWEATHER_API_KEY}&units=${this.units}`
                        );
                        const data = await response.json();
                        this.loadWeather(data.name);
                    } catch (error) {
                        console.error('Error getting location weather:', error);
                    }
                },
                (error) => {
                    console.error('Geolocation error:', error);
                    alert('Unable to get your location. Please search for a city manually.');
                }
            );
        } else {
            alert('Geolocation is not supported by your browser.');
        }
    }
    
    startClock() {
        const updateClock = () => {
            document.getElementById('live-clock').textContent = Utils.getCurrentTime();
        };
        updateClock();
        setInterval(updateClock, 1000);
    }
    
    rotateFunFacts() {
        const factElement = document.getElementById('fun-fact');
        let currentIndex = 0;
        
        setInterval(() => {
            currentIndex = (currentIndex + 1) % CONFIG.FUN_FACTS.length;
            factElement.style.opacity = '0';
            setTimeout(() => {
                factElement.textContent = CONFIG.FUN_FACTS[currentIndex];
                factElement.style.opacity = '1';
            }, 300);
        }, 15000); // Change every 15 seconds
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.weatherApp = new WeatherApp();
});