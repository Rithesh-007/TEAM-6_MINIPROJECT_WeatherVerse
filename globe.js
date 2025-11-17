// 3D Globe Manager
class GlobeManager {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.globe = null;
        this.isInitialized = false;
        this.isTourActive = false;
        this.pinnedLocations = Utils.getStorage(CONFIG.STORAGE_KEYS.FAVORITES, []);
    }
    
    init() {
        if (this.isInitialized) return;
        
        const container = document.getElementById('globe-canvas');
        if (!container) return;
        
        // Setup Three.js scene
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(
            75,
            container.offsetWidth / container.offsetHeight,
            0.1,
            1000
        );
        this.camera.position.z = 2.5;
        
        this.renderer = new THREE.WebGLRenderer({
            canvas: container,
            alpha: true,
            antialias: true
        });
        this.renderer.setSize(container.offsetWidth, container.offsetHeight);
        
        // Create Earth
        const geometry = new THREE.SphereGeometry(1, 64, 64);
        const texture = new THREE.TextureLoader().load(
            'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg'
        );
        const material = new THREE.MeshPhongMaterial({
            map: texture,
            shininess: 5
        });
        
        this.globe = new THREE.Mesh(geometry, material);
        this.scene.add(this.globe);
        
        // Add lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 3, 5);
        this.scene.add(directionalLight);
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Start animation
        this.animate();
        
        // Render pinned locations
        this.renderPinnedLocations();
        this.renderTimeBelt();
        
        this.isInitialized = true;
    }
    
    setupEventListeners() {
        const canvas = document.getElementById('globe-canvas');
        
        // Mouse interaction
        let isDragging = false;
        let previousMousePosition = { x: 0, y: 0 };
        
        canvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            previousMousePosition = { x: e.clientX, y: e.clientY };
        });
        
        canvas.addEventListener('mousemove', (e) => {
            if (isDragging) {
                const deltaX = e.clientX - previousMousePosition.x;
                const deltaY = e.clientY - previousMousePosition.y;
                
                this.globe.rotation.y += deltaX * 0.005;
                this.globe.rotation.x += deltaY * 0.005;
                
                previousMousePosition = { x: e.clientX, y: e.clientY };
            }
        });
        
        canvas.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        canvas.addEventListener('mouseleave', () => {
            isDragging = false;
        });
        
        // Click to show weather
        canvas.addEventListener('click', (e) => {
            if (!isDragging) {
                this.handleGlobeClick(e);
            }
        });
        
        // Tour mode
        document.getElementById('tour-mode-btn').addEventListener('click', () => {
            this.startTour();
        });
        
        // Close popup
        document.getElementById('popup-close').addEventListener('click', () => {
            document.getElementById('globe-popup').classList.add('hidden');
        });
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        // Slow auto-rotation
        if (!this.isTourActive) {
            this.globe.rotation.y += 0.001;
        }
        
        this.renderer.render(this.scene, this.camera);
    }
    
    async handleGlobeClick(event) {
        const canvas = document.getElementById('globe-canvas');
        const rect = canvas.getBoundingClientRect();
        
        // Convert click to normalized device coordinates
        const mouse = new THREE.Vector2(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1
        );
        
        // Raycasting
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, this.camera);
        
        const intersects = raycaster.intersectObject(this.globe);
        
        if (intersects.length > 0) {
            const point = intersects[0].point;
            
            // Convert 3D point to lat/lon (approximate)
            const lat = Math.asin(point.y) * (180 / Math.PI);
            const lon = Math.atan2(point.x, point.z) * (180 / Math.PI);
            
            await this.showWeatherPopup(lat, lon);
        }
    }
    
    async showWeatherPopup(lat, lon) {
        try {
            const response = await fetch(
                `${CONFIG.OPENWEATHER_BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${CONFIG.OPENWEATHER_API_KEY}&units=metric`
            );
            const data = await response.json();
            
            const popup = document.getElementById('globe-popup');
            document.getElementById('popup-city').textContent = data.name || 'Unknown Location';
            document.getElementById('popup-weather').textContent = 
                `${Utils.formatTemp(data.main.temp)}°C - ${data.weather[0].description}`;
            
            // Calculate local time
            const localTime = new Date((Date.now() + data.timezone * 1000)).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'UTC'
            });
            document.getElementById('popup-time').textContent = `Local time: ${localTime}`;
            
            popup.classList.remove('hidden');
        } catch (error) {
            console.error('Error fetching weather for location:', error);
        }
    }
    
    async startTour() {
        if (this.isTourActive) return;
        
        this.isTourActive = true;
        const btn = document.getElementById('tour-mode-btn');
        btn.textContent = '⏸️ Pause Tour';
        btn.disabled = true;
        
        for (const city of CONFIG.TOUR_CITIES) {
            if (!this.isTourActive) break;
            
            // Rotate globe to city
            const targetRotationY = -city.lon * (Math.PI / 180);
            const targetRotationX = city.lat * (Math.PI / 180);
            
            await this.animateRotation(targetRotationY, targetRotationX);
            
            // Show weather
            await this.showWeatherPopup(city.lat, city.lon);
            
            // Wait 3 seconds
            await new Promise(resolve => setTimeout(resolve, 3000));
        }
        
        this.isTourActive = false;
        btn.textContent = '✈️ Start Tour';
        btn.disabled = false;
        document.getElementById('globe-popup').classList.add('hidden');
    }
    
    animateRotation(targetY, targetX) {
        return new Promise(resolve => {
            const duration = 1000;
            const startY = this.globe.rotation.y;
            const startX = this.globe.rotation.x;
            const startTime = Date.now();
            
            const animate = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                // Easing function
                const eased = 1 - Math.pow(1 - progress, 3);
                
                this.globe.rotation.y = startY + (targetY - startY) * eased;
                this.globe.rotation.x = startX + (targetX - startX) * eased;
                
                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            };
            
            animate();
        });
    }
    
    renderPinnedLocations() {
        const container = document.getElementById('pinned-list');
        container.innerHTML = '';
        
        if (this.pinnedLocations.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No pinned locations yet</p>';
            return;
        }
        
        this.pinnedLocations.forEach(location => {
            const item = document.createElement('div');
            item.className = 'pinned-item';
            item.innerHTML = `
                <span><strong>${location.name}</strong>: ${location.temp}° - ${location.condition}</span>
                <button class="icon-btn" onclick="window.globeManager.unpinLocation('${location.name}')">📌</button>
            `;
            container.appendChild(item);
        });
    }
    
    unpinLocation(name) {
        this.pinnedLocations = this.pinnedLocations.filter(l => l.name !== name);
        Utils.setStorage(CONFIG.STORAGE_KEYS.FAVORITES, this.pinnedLocations);
        this.renderPinnedLocations();
    }
    
    renderTimeBelt() {
        const container = document.getElementById('time-belt');
        container.innerHTML = '';
        
        CONFIG.TOUR_CITIES.forEach(city => {
            const item = document.createElement('div');
            item.className = 'time-belt-item';
            
            // Calculate approximate time (simplified)
            const now = new Date();
            const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
            const cityTime = new Date(utc + (3600000 * (city.lon / 15)));
            
            item.innerHTML = `
                <span><strong>${city.name}</strong></span>
                <span>${cityTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
            `;
            container.appendChild(item);
        });
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.globeManager = new GlobeManager();
});