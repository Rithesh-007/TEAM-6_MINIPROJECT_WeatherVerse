// Journal Manager
class JournalManager {
    constructor() {
        this.entries = Utils.getStorage(CONFIG.STORAGE_KEYS.JOURNAL, []);
        this.selectedMood = null;
        this.selectedTags = [];
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.render();
        this.updateStreak();
    }
    
    setupEventListeners() {
        // Mood buttons
        document.querySelectorAll('.mood-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
                e.target.classList.add('selected');
                this.selectedMood = e.target.dataset.mood;
            });
        });
        
        // Tag chips
        document.querySelectorAll('.tag-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                e.target.classList.toggle('selected');
                const tag = e.target.dataset.tag;
                if (this.selectedTags.includes(tag)) {
                    this.selectedTags = this.selectedTags.filter(t => t !== tag);
                } else {
                    this.selectedTags.push(tag);
                }
            });
        });
        
        // Save entry
        document.getElementById('save-entry-btn').addEventListener('click', () => {
            this.saveEntry();
        });
        
        // Prompt button
        document.getElementById('prompt-btn').addEventListener('click', () => {
            this.showPrompt();
        });
        
        // Export
        document.getElementById('export-journal-btn').addEventListener('click', () => {
            this.exportJournal();
        });
        
        // Filters
        document.getElementById('mood-filter').addEventListener('change', () => {
            this.render();
        });
        
        document.getElementById('condition-filter').addEventListener('change', () => {
            this.render();
        });
    }
    
    saveEntry() {
        const text = document.getElementById('journal-text').value.trim();
        
        if (!text) {
            alert('Please write something in your journal entry!');
            return;
        }
        
        if (!this.selectedMood) {
            alert('Please select a mood!');
            return;
        }
        
        const weather = window.weatherApp?.currentWeather;
        if (!weather) {
            alert('Weather data not loaded yet!');
            return;
        }
        
        const entry = {
            id: Date.now(),
            dateISO: new Date().toISOString(),
            city: weather.name,
            temp: weather.main.temp,
            condition: weather.weather[0].main,
            mood: this.selectedMood,
            tags: [...this.selectedTags],
            text: text
        };
        
        this.entries.unshift(entry);
        Utils.setStorage(CONFIG.STORAGE_KEYS.JOURNAL, this.entries);
        
        // Reset form
        document.getElementById('journal-text').value = '';
        document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
        document.querySelectorAll('.tag-chip').forEach(c => c.classList.remove('selected'));
        this.selectedMood = null;
        this.selectedTags = [];
        
        this.render();
        this.updateStreak();
        
        alert('Entry saved! 📝');
    }
    
    showPrompt() {
        const prompt = Utils.randomFrom(CONFIG.JOURNAL_PROMPTS);
        document.getElementById('journal-text').value = prompt + '\n\n';
        document.getElementById('journal-text').focus();
    }
    
    render() {
        const timeline = document.getElementById('journal-timeline');
        timeline.innerHTML = '';
        
        // Apply filters
        const moodFilter = document.getElementById('mood-filter').value;
        const conditionFilter = document.getElementById('condition-filter').value;
        
        let filtered = this.entries;
        if (moodFilter) {
            filtered = filtered.filter(e => e.mood === moodFilter);
        }
        if (conditionFilter) {
            filtered = filtered.filter(e => e.condition === conditionFilter);
        }
        
        if (filtered.length === 0) {
            timeline.innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--text-secondary);">No journal entries yet. Start writing! ✍️</p>';
            return;
        }
        
        filtered.forEach(entry => {
            const entryDiv = document.createElement('div');
            entryDiv.className = 'journal-entry';
            
            const date = new Date(entry.dateISO);
            const dateStr = date.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            const timeStr = date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            entryDiv.innerHTML = `
                <div class="entry-header">
                    <div class="entry-meta">
                        <span class="entry-mood">${entry.mood}</span>
                        <span>${dateStr} at ${timeStr}</span>
                    </div>
                    <button class="icon-btn" onclick="window.journalManager.deleteEntry(${entry.id})">🗑️</button>
                </div>
                <div class="entry-weather">
                    <strong>${entry.city}</strong>: ${Utils.formatTemp(entry.temp)}° - ${entry.condition} ${CONFIG.WEATHER_ICONS[entry.condition] || ''}
                </div>
                ${entry.tags.length > 0 ? `
                    <div class="entry-tags">
                        ${entry.tags.map(tag => `<span class="entry-tag">${tag}</span>`).join('')}
                    </div>
                ` : ''}
                <p class="entry-text">${entry.text}</p>
            `;
            
            timeline.appendChild(entryDiv);
        });
    }
    
    deleteEntry(id) {
        if (confirm('Delete this entry?')) {
            this.entries = this.entries.filter(e => e.id !== id);
            Utils.setStorage(CONFIG.STORAGE_KEYS.JOURNAL, this.entries);
            this.render();
            this.updateStreak();
        }
    }
    
    updateStreak() {
        // Calculate consecutive days with entries
        const today = new Date().toDateString();
        const dates = this.entries.map(e => new Date(e.dateISO).toDateString());
        const uniqueDates = [...new Set(dates)].sort((a, b) => new Date(b) - new Date(a));
        
        let streak = 0;
        let currentDate = new Date();
        
        for (let i = 0; i < uniqueDates.length; i++) {
            const entryDate = new Date(uniqueDates[i]);
            const diffDays = Math.floor((currentDate - entryDate) / (1000 * 60 * 60 * 24));
            
            if (diffDays === streak) {
                streak++;
                currentDate = entryDate;
            } else {
                break;
            }
        }
        
        document.getElementById('journal-streak').textContent = streak;
    }
    
    exportJournal() {
        if (this.entries.length === 0) {
            alert('No entries to export!');
            return;
        }
        
        let text = '=== WEATHER JOURNAL EXPORT ===\n\n';
        
        this.entries.forEach(entry => {
            const date = new Date(entry.dateISO);
            text += `Date: ${date.toLocaleString()}\n`;
            text += `Location: ${entry.city}\n`;
            text += `Weather: ${Utils.formatTemp(entry.temp)}° - ${entry.condition}\n`;
            text += `Mood: ${entry.mood}\n`;
            if (entry.tags.length > 0) {
                text += `Tags: ${entry.tags.join(', ')}\n`;
            }
            text += `\n${entry.text}\n`;
            text += '\n' + '='.repeat(50) + '\n\n';
        });
        
        // Download as text file
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `weather-journal-${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.journalManager = new JournalManager();
});