let dailyHabits = JSON.parse(localStorage.getItem('habitly_daily_data')) || {};
let currentDate = new Date();

// Theme Initialization
const savedTheme = localStorage.getItem('habitly_theme') || 'dark';
if(savedTheme === 'light') document.documentElement.setAttribute('data-theme', 'light');

// DOM Elements
const themeToggle = document.getElementById('theme-toggle');
const analyticsBtn = document.getElementById('analytics-btn');
const settingsBtn = document.getElementById('settings-btn');

const analyticsModal = document.getElementById('analytics-modal');
const settingsModal = document.getElementById('settings-modal');
const closeAnalyticsBtn = document.getElementById('close-analytics-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const exportPdfBtn = document.getElementById('export-pdf-btn') || document.getElementById('export-csv-btn');
const enableNotifBtn = document.getElementById('enable-notif-btn');

const habitsContainer = document.getElementById('habits-container');
const emptyState = document.getElementById('empty-state');
const progressBar = document.getElementById('progress-bar');
const progressPercentage = document.getElementById('progress-percentage');
const currentDateDisplay = document.getElementById('current-date-display');
const prevDateBtn = document.getElementById('prev-date');
const nextDateBtn = document.getElementById('next-date');

// Modal Elements
const addModal = document.getElementById('add-modal');
const addHabitBtn = document.getElementById('add-habit-btn');
const cancelAddBtn = document.getElementById('cancel-add-btn');
const saveAddBtn = document.getElementById('save-add-btn');
const habitNameInput = document.getElementById('habit-name-input');
const targetCountGroup = document.getElementById('target-count-group');
const habitTargetInput = document.getElementById('habit-target');

const addSubModal = document.getElementById('add-sub-modal');
const cancelSubBtn = document.getElementById('cancel-sub-btn');
const saveSubBtn = document.getElementById('save-sub-btn');
const subhabitNameInput = document.getElementById('subhabit-name-input');

const deleteModal = document.getElementById('delete-modal');
const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

let deleteState = { type: null, parentId: null, itemId: null };
let currentHabitForSub = null;

// Categories configuration
const categoryNames = { "Health": "⚕️ Health", "Work": "💼 Work", "Study": "📚 Study", "Personal": "🌟 Personal", "Uncategorized": "📌 Other" };

function init() {
    setTimeout(() => {
        const splash = document.getElementById('splash-screen');
        if(splash) splash.classList.add('fade-out');
    }, 2500);

    const todayKey = getFormattedDate(new Date());
    if (!dailyHabits[todayKey]) dailyHabits[todayKey] = [];
    
    updateThemeIcon();
    updateDateDisplay();
    renderHabits();
    
    themeToggle.addEventListener('click', toggleTheme);
    analyticsBtn.addEventListener('click', openAnalytics);
    settingsBtn.addEventListener('click', () => settingsModal.classList.add('active'));
    closeAnalyticsBtn.addEventListener('click', () => analyticsModal.classList.remove('active'));
    closeSettingsBtn.addEventListener('click', () => settingsModal.classList.remove('active'));
    exportPdfBtn.addEventListener('click', exportToPDF);
    enableNotifBtn.addEventListener('click', requestNotifications);
    
    prevDateBtn.addEventListener('click', () => changeDate(-1));
    nextDateBtn.addEventListener('click', () => changeDate(1));
    
    addHabitBtn.addEventListener('click', openModal);
    cancelAddBtn.addEventListener('click', closeModal);
    saveAddBtn.addEventListener('click', saveNewHabit);
    
    cancelSubBtn.addEventListener('click', closeSubModal);
    saveSubBtn.addEventListener('click', saveNewSubhabit);
    
    cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    confirmDeleteBtn.addEventListener('click', executeDelete);
    
    habitNameInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') saveNewHabit(); });
    subhabitNameInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') saveNewSubhabit(); });
    
    [addModal, addSubModal, deleteModal, analyticsModal, settingsModal].forEach(modal => {
        if(modal) {
            modal.addEventListener('click', (e) => {
                if(e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        }
    });
}

function toggleTheme() {
    const root = document.documentElement;
    const currentTheme = root.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    newTheme === 'light' ? root.setAttribute('data-theme', 'light') : root.removeAttribute('data-theme');
    localStorage.setItem('habitly_theme', newTheme);
    updateThemeIcon();
}
function updateThemeIcon() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    themeToggle.innerHTML = isLight ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
}

function getFormattedDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function updateDateDisplay() {
    const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
    currentDateDisplay.textContent = currentDate.toLocaleDateString('en-US', options);
}

function changeDate(days) {
    currentDate.setDate(currentDate.getDate() + days);
    updateDateDisplay();
    renderHabits();
}

/* GAMIFICATION & ANALYTICS */
function updateGamification() {
    let totalXP = 0;
    let totalCompleted = 0;
    let daysCompletedArray = [];
    
    for(const date in dailyHabits) {
        let dayHabits = dailyHabits[date];
        let dayComp = 0;
        dayHabits.forEach(h => {
            if(h.completed) { totalXP += 10; totalCompleted++; dayComp++; }
            if(h.subhabits) {
                h.subhabits.forEach(sub => {
                    if(sub.completed) { totalXP += 5; totalCompleted++; }
                });
            }
        });
        if(dayComp > 0) daysCompletedArray.push(dayComp);
    }
    
    let level = Math.floor(totalXP / 100) + 1;
    document.getElementById('user-level-display').textContent = 'Lvl ' + level;
    
    let streak = 0;
    let checkDate = new Date();
    const todayStr = getFormattedDate(checkDate);
    const hasCompletedToday = dailyHabits[todayStr] && dailyHabits[todayStr].some(h => h.completed);
    
    if(!hasCompletedToday) checkDate.setDate(checkDate.getDate() - 1);
    
    while(true) {
        const dStr = getFormattedDate(checkDate);
        if(dailyHabits[dStr] && dailyHabits[dStr].some(h => h.completed)) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else {
            break;
        }
    }
    
    document.getElementById('user-streak-display').textContent = '🔥 ' + streak;
    
    let bestDay = daysCompletedArray.length > 0 ? Math.max(...daysCompletedArray) : 0;
    let worstDay = daysCompletedArray.length > 0 ? Math.min(...daysCompletedArray) : 0;
    
    return { totalXP, totalCompleted, streak, level, bestDay, worstDay };
}

function openAnalytics() {
    const stats = updateGamification();
    document.getElementById('stat-xp').textContent = stats.totalXP;
    document.getElementById('stat-streak').textContent = '🔥 ' + stats.streak;
    document.getElementById('stat-completed').textContent = stats.totalCompleted;
    document.getElementById('stat-best').textContent = stats.bestDay;
    document.getElementById('stat-worst').textContent = stats.worstDay;
    
    // Generate Badges
    const badgesGrid = document.getElementById('badges-grid');
    badgesGrid.innerHTML = `
        <div class="badge-item ${stats.streak >= 3 ? 'unlocked' : ''}">
            <div class="badge-icon">🔥</div>
            <div class="badge-name">3 Day Streak</div>
        </div>
        <div class="badge-item ${stats.streak >= 7 ? 'unlocked' : ''}">
            <div class="badge-icon">☄️</div>
            <div class="badge-name">7 Day Streak</div>
        </div>
        <div class="badge-item ${stats.level >= 5 ? 'unlocked' : ''}">
            <div class="badge-icon">⭐</div>
            <div class="badge-name">Level 5 Reached</div>
        </div>
        <div class="badge-item ${stats.totalCompleted >= 10 ? 'unlocked' : ''}">
            <div class="badge-icon">🥉</div>
            <div class="badge-name">10 Habits Done</div>
        </div>
        <div class="badge-item ${stats.totalCompleted >= 50 ? 'unlocked' : ''}">
            <div class="badge-icon">🥈</div>
            <div class="badge-name">50 Habits Done</div>
        </div>
        <div class="badge-item ${stats.totalCompleted >= 100 ? 'unlocked' : ''}">
            <div class="badge-icon">🥇</div>
            <div class="badge-name">100 Habits Done</div>
        </div>
    `;
    
    // Generate Heatmap (Last 30 Days)
    const heatmapGrid = document.getElementById('heatmap-grid');
    heatmapGrid.innerHTML = '';
    const today = new Date();
    for(let i = 29; i >= 0; i--) {
        let d = new Date(today);
        d.setDate(d.getDate() - i);
        let dStr = getFormattedDate(d);
        
        let sq = document.createElement('div');
        sq.className = 'heatmap-square lvl-0';
        sq.title = d.toLocaleDateString() + (dailyHabits[dStr] ? ` : ${dailyHabits[dStr].filter(h => h.completed).length} completed` : ' : 0 completed');
        
        if(dailyHabits[dStr] && dailyHabits[dStr].length > 0) {
            let habits = dailyHabits[dStr];
            let comp = habits.filter(h => h.completed).length;
            if(comp > 0) {
                let percent = comp / habits.length;
                sq.className = 'heatmap-square'; 
                if(percent <= 0.3) sq.classList.add('lvl-1');
                else if(percent <= 0.6) sq.classList.add('lvl-2');
                else if(percent < 1) sq.classList.add('lvl-3');
                else if(percent === 1) sq.classList.add('lvl-4');
            }
        }
        heatmapGrid.appendChild(sq);
    }
    
    analyticsModal.classList.add('active');
}

/* RENDER HABITS */
function renderHabits() {
    habitsContainer.innerHTML = '';
    const dateKey = getFormattedDate(currentDate);
    const habitsForDay = dailyHabits[dateKey] || [];
    
    if (habitsForDay.length === 0) {
        emptyState.style.display = 'flex';
        updateProgress();
        updateGamification();
        return;
    }
    
    emptyState.style.display = 'none';
    
    // Group by category
    const categorized = {};
    habitsForDay.forEach(h => {
        let cat = h.category || "Uncategorized";
        if(!categorized[cat]) categorized[cat] = [];
        categorized[cat].push(h);
    });
    
    for (const [catName, hArray] of Object.entries(categorized)) {
        let block = document.createElement('div');
        block.className = 'category-block';
        
        let header = document.createElement('div');
        header.className = 'category-title';
        header.textContent = categoryNames[catName] || ("📌 " + catName);
        block.appendChild(header);
        
        let listContainer = document.createElement('div');
        listContainer.className = 'habits-list';
        
        hArray.forEach(habit => {
            const hasSubhabits = habit.subhabits && habit.subhabits.length > 0;
            // Backwards compatibility defaults
            habit.type = habit.type || 'boolean';
            habit.color = habit.color || 'var(--border-color)';
            if(habit.type === 'counter') {
                habit.target = habit.target || 1;
                habit.current = habit.current || 0;
                habit.completed = habit.current >= habit.target;
            } else {
                if(hasSubhabits) {
                    habit.completed = habit.subhabits.every(s => s.completed);
                }
            }
            
            const card = document.createElement('div');
            card.className = `habit-card ${habit.completed ? 'completed' : ''}`;
            if(habit.completed) {
                card.style.borderColor = 'var(--success-color)';
            } else {
                card.style.borderColor = habit.color; // Custom color border
            }
            
            let html = `
                <div class="habit-main-row" onclick="${habit.type === 'boolean' ? `toggleHabit('${habit.id}', ${hasSubhabits})` : ''}">
                    <div class="habit-info">
            `;
            
            if(habit.type === 'boolean') {
                html += `
                        <div class="checkbox">
                            <i class="fas fa-check"></i>
                        </div>
                        <span class="habit-name">${escapeHTML(habit.name)}</span>
                `;
            } else if (habit.type === 'counter') {
                html += `
                        <span class="habit-name" style="margin-left:8px;">${escapeHTML(habit.name)}</span>
                        <div class="counter-ui" onclick="event.stopPropagation()">
                            <button class="counter-btn" onclick="updateCounter('${habit.id}', -1, event)">-</button>
                            <span class="counter-text">${habit.current} / ${habit.target}</span>
                            <button class="counter-btn" onclick="updateCounter('${habit.id}', 1, event)">+</button>
                        </div>
                `;
            }
            
            html += `
                    </div>
                    <div class="habit-actions">
                        ${habit.type === 'boolean' ? `<button class="action-btn add-sub-btn" onclick="openSubModal('${habit.id}', event)"><i class="fas fa-plus-circle"></i></button>` : ''}
                        <button class="action-btn delete-btn" onclick="openDeleteModal('habit', '${habit.id}', null, event)">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </div>
            `;
            
            if (hasSubhabits && habit.type === 'boolean') {
                html += `<div class="subhabits-container">`;
                habit.subhabits.forEach(sub => {
                    html += `
                        <div class="subhabit-item ${sub.completed ? 'completed' : ''}" onclick="toggleSubhabit('${habit.id}', '${sub.id}', event)">
                            <div class="subhabit-info">
                                <i class="${sub.completed ? 'fas fa-check-circle' : 'far fa-circle'}"></i>
                                <span>${escapeHTML(sub.name)}</span>
                            </div>
                            <button class="subhabit-delete" onclick="openDeleteModal('subhabit', '${sub.id}', '${habit.id}', event)">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    `;
                });
                html += `</div>`;
            }
            
            card.innerHTML = html;
            listContainer.appendChild(card);
        });
        
        block.appendChild(listContainer);
        habitsContainer.appendChild(block);
    }
    
    updateProgress();
    updateGamification();
}

window.toggleHabit = function(id, hasSubhabits) {
    const dateKey = getFormattedDate(currentDate);
    if(dailyHabits[dateKey]) {
        const habit = dailyHabits[dateKey].find(h => h.id === id);
        if(habit && habit.type === 'boolean') {
            const newState = !habit.completed;
            habit.completed = newState;
            if(habit.subhabits && habit.subhabits.length > 0) {
                habit.subhabits.forEach(sub => sub.completed = newState);
            }
            saveData();
            renderHabits();
        }
    }
};

window.updateCounter = function(id, change, event) {
    event.stopPropagation();
    const dateKey = getFormattedDate(currentDate);
    if(dailyHabits[dateKey]) {
        const habit = dailyHabits[dateKey].find(h => h.id === id);
        if(habit && habit.type === 'counter') {
            habit.current += change;
            if(habit.current < 0) habit.current = 0;
            if(habit.current > habit.target) habit.current = habit.target;
            habit.completed = habit.current >= habit.target;
            saveData();
            renderHabits();
        }
    }
};

window.toggleSubhabit = function(habitId, subId, event) {
    event.stopPropagation();
    const dateKey = getFormattedDate(currentDate);
    if(dailyHabits[dateKey]) {
        const habit = dailyHabits[dateKey].find(h => h.id === habitId);
        if(habit && habit.subhabits) {
            const sub = habit.subhabits.find(s => s.id === subId);
            if(sub) {
                sub.completed = !sub.completed;
                saveData();
                renderHabits();
            }
        }
    }
};

// MODALS & DELETE
window.openDeleteModal = function(type, itemId, parentId, event) {
    event.stopPropagation();
    deleteState = { type, itemId, parentId };
    deleteModal.classList.add('active');
};
function closeDeleteModal() {
    deleteState = { type: null, parentId: null, itemId: null };
    deleteModal.classList.remove('active');
}
function executeDelete() {
    const dateKey = getFormattedDate(currentDate);
    if(dailyHabits[dateKey]) {
        if(deleteState.type === 'habit') {
            dailyHabits[dateKey] = dailyHabits[dateKey].filter(h => h.id !== deleteState.itemId);
        } else if(deleteState.type === 'subhabit') {
            const habit = dailyHabits[dateKey].find(h => h.id === deleteState.parentId);
            if(habit) habit.subhabits = habit.subhabits.filter(s => s.id !== deleteState.itemId);
        }
        saveData(); renderHabits();
    }
    closeDeleteModal();
}

let currentCategory = 'Health';
let currentType = 'boolean';
let currentColor = '#58a6ff';

// CUSTOM DROPDOWNS & PALETTES
window.toggleDropdown = function(id, event) {
    if(event) event.stopPropagation();
    const dropdown = document.getElementById(id);
    document.querySelectorAll('.dropdown-options').forEach(el => {
        if(el.id !== id) el.classList.remove('show');
    });
    dropdown.classList.toggle('show');
};
window.selectOption = function(type, value, text, event) {
    if(event) event.stopPropagation();
    document.getElementById(`${type}-selected-text`).textContent = text;
    document.getElementById(`${type}-options`).classList.remove('show');
    if(type === 'cat') currentCategory = value;
    if(type === 'type') {
        currentType = value;
        targetCountGroup.style.display = currentType === 'counter' ? 'block' : 'none';
    }
};
window.selectColor = function(color, element, event) {
    if(event) event.stopPropagation();
    currentColor = color;
    document.querySelectorAll('.color-swatch').forEach(sw => sw.classList.remove('active'));
    element.classList.add('active');
};

// Global click to close dropdowns
document.addEventListener('click', () => {
    document.querySelectorAll('.dropdown-options').forEach(el => el.classList.remove('show'));
});

// ADD MAIN HABIT (WITH ADVANCED OPTIONS)
function openModal() {
    addModal.classList.add('active');
    habitNameInput.value = '';
    habitTargetInput.value = '5';
    // Reset custom dropdowns natively
    currentCategory = 'Health';
    currentType = 'boolean';
    currentColor = '#58a6ff';
    document.getElementById('cat-selected-text').textContent = '⚕️ Health';
    document.getElementById('type-selected-text').textContent = 'Checkmark (Yes/No)';
    targetCountGroup.style.display = 'none';
    
    document.querySelectorAll('.color-swatch').forEach(sw => sw.classList.remove('active'));
    document.querySelector('.color-swatch').classList.add('active'); // set first active

    setTimeout(() => habitNameInput.focus(), 100);
}
function closeModal() { addModal.classList.remove('active'); }
function saveNewHabit() {
    const name = habitNameInput.value.trim();
    if (name) {
        const dateKey = getFormattedDate(currentDate);
        if (!dailyHabits[dateKey]) dailyHabits[dateKey] = [];
        const newHabit = {
            id: 'h_' + Date.now().toString(),
            name: name,
            category: currentCategory,
            color: currentColor,
            type: currentType,
            target: currentType === 'counter' ? parseInt(habitTargetInput.value) || 1 : null,
            current: 0,
            completed: false,
            subhabits: []
        };
        dailyHabits[dateKey].push(newHabit);
        saveData();
        closeModal();
        renderHabits();
    }
}

// ADD SUBHABIT
window.openSubModal = function(id, event) {
    event.stopPropagation(); currentHabitForSub = id; addSubModal.classList.add('active');
    subhabitNameInput.value = ''; setTimeout(() => subhabitNameInput.focus(), 100);
};
function closeSubModal() { currentHabitForSub = null; addSubModal.classList.remove('active'); }
function saveNewSubhabit() {
    const name = subhabitNameInput.value.trim();
    if (name && currentHabitForSub) {
        const dateKey = getFormattedDate(currentDate);
        const habit = dailyHabits[dateKey].find(h => h.id === currentHabitForSub);
        if(habit) {
            if(!habit.subhabits) habit.subhabits = [];
            habit.subhabits.push({ id: 'sub_' + Date.now().toString(), name: name, completed: false });
            saveData(); closeSubModal(); renderHabits();
        }
    }
}

function updateProgress() {
    const dateKey = getFormattedDate(currentDate);
    const habitsForDay = dailyHabits[dateKey] || [];
    if (habitsForDay.length === 0) {
        progressBar.style.width = '0%'; progressPercentage.textContent = '0%'; return;
    }
    const completedCount = habitsForDay.filter(h => h.completed).length;
    const percentage = Math.round((completedCount / habitsForDay.length) * 100);
    progressBar.style.width = `${percentage}%`;
    progressPercentage.textContent = `${percentage}%`;
}

function saveData() { localStorage.setItem('habitly_daily_data', JSON.stringify(dailyHabits)); }
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, t => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[t] || t));
}

// Toast Notification Engine
function showToast(message, icon = 'info-circle') {
    const toast = document.getElementById('toast');
    toast.innerHTML = `<i class="fas fa-${icon}"></i> ${message}`;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// BACKUP & NOTIFICATIONS
function exportToPDF() {
    // Hide the settings modal so it isn't visible in the PDF
    settingsModal.classList.remove('active');
    
    // Wait for CSS slide-down animation
    setTimeout(() => {
        if (window.AndroidNative && window.AndroidNative.printToPDF) {
            window.AndroidNative.printToPDF();
        } else {
            showToast("Open Android App to Save PDF", "exclamation-circle");
        }
    }, 400);
}

function requestNotifications() {
    if (window.AndroidNative && window.AndroidNative.requestNotificationPermission) {
        window.AndroidNative.requestNotificationPermission();
        window.AndroidNative.showNotification("Habitly", "Reminders and Notifications are active!");
    } else if (!("Notification" in window)) {
        showToast("Desktop notifications not supported", "exclamation-triangle");
    } else if (Notification.permission === "granted") {
        showToast("Notifications are already active!", "check-circle");
    } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then((permission) => {
            if (permission === "granted") showToast("Reminders turned ON", "bell");
        });
    }
}

// Start
init();
