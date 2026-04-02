let habits = JSON.parse(localStorage.getItem('habitly_habits')) || [];
let records = JSON.parse(localStorage.getItem('habitly_records')) || {};
let currentDate = new Date();

// DOM Elements
const habitsList = document.getElementById('habits-list');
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

// Initialize
function init() {
    updateDateDisplay();
    renderHabits();
    
    // Event listeners
    prevDateBtn.addEventListener('click', () => changeDate(-1));
    nextDateBtn.addEventListener('click', () => changeDate(1));
    
    addHabitBtn.addEventListener('click', openModal);
    cancelAddBtn.addEventListener('click', closeModal);
    saveAddBtn.addEventListener('click', saveNewHabit);
    
    // Allow saving by pressing Enter
    habitNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            saveNewHabit();
        }
    });
    
    // Close modal on outside click
    addModal.addEventListener('click', (e) => {
        if (e.target === addModal) closeModal();
    });
}

function getFormattedDate(date) {
    // Return YYYY-MM-DD local time string without timezone shifting issues
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function updateDateDisplay() {
    const today = new Date();
    const isToday = today.toDateString() === currentDate.toDateString();
    
    // Check if yesterday or tomorrow
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (isToday) {
        currentDateDisplay.textContent = 'Today';
    } else if (currentDate.toDateString() === yesterday.toDateString()) {
        currentDateDisplay.textContent = 'Yesterday';
    } else if (currentDate.toDateString() === tomorrow.toDateString()) {
        currentDateDisplay.textContent = 'Tomorrow';
    } else {
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        currentDateDisplay.textContent = currentDate.toLocaleDateString('en-US', options);
    }
}

function changeDate(days) {
    currentDate.setDate(currentDate.getDate() + days);
    updateDateDisplay();
    renderHabits();
}

function renderHabits() {
    habitsList.innerHTML = '';
    const dateKey = getFormattedDate(currentDate);
    
    // Initialize records for this date if it doesn't exist
    if (!records[dateKey]) records[dateKey] = {};
    
    if (habits.length === 0) {
        emptyState.style.display = 'flex';
        updateProgress();
        return;
    }
    
    emptyState.style.display = 'none';
    
    habits.forEach(habit => {
        const isCompleted = records[dateKey][habit.id] || false;
        
        const card = document.createElement('div');
        card.className = `habit-card ${isCompleted ? 'completed' : ''}`;
        
        card.innerHTML = `
            <div class="habit-info" onclick="toggleHabit('${habit.id}')">
                <div class="checkbox">
                    <i class="fas fa-check"></i>
                </div>
                <span class="habit-name">${escapeHTML(habit.name)}</span>
            </div>
            <button class="delete-btn" onclick="deleteHabit('${habit.id}', event)">
                <i class="fas fa-trash-alt"></i>
            </button>
        `;
        
        habitsList.appendChild(card);
    });
    
    updateProgress();
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

window.toggleHabit = function(id) {
    const dateKey = getFormattedDate(currentDate);
    records[dateKey][id] = !records[dateKey][id];
    saveData();
    renderHabits();
};

window.deleteHabit = function(id, event) {
    event.stopPropagation();
    if (confirm('Are you sure you want to delete this habit permanently?')) {
        habits = habits.filter(h => h.id !== id);
        // Clean up records for this habit
        for (const date in records) {
            delete records[date][id];
        }
        saveData();
        renderHabits();
    }
};

function openModal() {
    addModal.classList.add('active');
    habitNameInput.value = '';
    setTimeout(() => habitNameInput.focus(), 100);
}

function closeModal() {
    addModal.classList.remove('active');
}

function saveNewHabit() {
    const name = habitNameInput.value.trim();
    if (name) {
        const newHabit = {
            id: 'h_' + Date.now().toString(),
            name: name,
            created: new Date().toISOString()
        };
        habits.push(newHabit);
        saveData();
        closeModal();
        renderHabits();
    }
}

function updateProgress() {
    if (habits.length === 0) {
        progressBar.style.width = '0%';
        progressPercentage.textContent = '0%';
        return;
    }
    
    const dateKey = getFormattedDate(currentDate);
    let completedCount = 0;
    
    habits.forEach(habit => {
        if (records[dateKey] && records[dateKey][habit.id]) {
            completedCount++;
        }
    });
    
    const percentage = Math.round((completedCount / habits.length) * 100);
    progressBar.style.width = `${percentage}%`;
    progressPercentage.textContent = `${percentage}%`;
}

function saveData() {
    localStorage.setItem('habitly_habits', JSON.stringify(habits));
    localStorage.setItem('habitly_records', JSON.stringify(records));
}

// Start
init();
