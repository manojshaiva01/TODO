// Todo App - Full Vanilla JS Implementation
// Features: CRUD, Voice Input, Reminders, Filters, Drag-Drop, Themes, Responsive

class TodoApp {
  constructor() {
    this.tasks = [];
    this.currentFilter = 'all';
    this.isVoiceActive = false;
    this.recognition = null;
    this.reminderInterval = null;
    
    this.elements = {
      taskInput: document.getElementById('taskInput'),
      voiceBtn: document.getElementById('voiceBtn'),
      addBtn: document.getElementById('addBtn'),
      reminderInput: document.getElementById('reminderInput'),
      clearBtn: document.getElementById('clearBtn'),
      searchInput: document.getElementById('searchInput'),
      filterBtns: document.querySelectorAll('.filter-btn'),
      taskList: document.getElementById('taskList'),
      noTasks: document.getElementById('noTasks'),
      clock: document.getElementById('clock'),
      themeToggle: document.getElementById('themeToggle'),
      statsPending: document.getElementById('statsPending'),
      statsCompleted: document.getElementById('statsCompleted')
    };

    this.init();
  }

  init() {
    this.loadTasks();
    this.bindEvents();
    this.initVoiceRecognition();
    this.requestNotificationPermission();
    this.startClock();
    this.startReminderChecker();
    this.loadTheme();
    this.updateStats();
    this.render();
  }

  bindEvents() {
    // Input events
    this.elements.addBtn.addEventListener('click', () => this.addTask());
    this.elements.taskInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.addTask();
    });
    this.elements.clearBtn.addEventListener('click', () => this.clearAll());
    
    // Voice
    this.elements.voiceBtn.addEventListener('click', () => this.toggleVoice());
    
    // Filters
    this.elements.filterBtns.forEach(btn => {
      btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
    });
    
    // Search
    this.elements.searchInput.addEventListener('input', () => this.render());
    
    // Theme
    this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());
    
    // Drag & Drop
    this.elements.taskList.addEventListener('dragstart', (e) => this.handleDragStart(e));
    this.elements.taskList.addEventListener('dragover', (e) => this.handleDragOver(e));
    this.elements.taskList.addEventListener('drop', (e) => this.handleDrop(e));
    this.elements.taskList.addEventListener('dragend', () => this.handleDragEnd());
  }

  // Task Management
  addTask() {
    const text = this.elements.taskInput.value.trim();
    const reminder = this.elements.reminderInput.value;
    
    if (!text) return;
    
    const task = {
      id: Date.now().toString(),
      text,
      completed: false,
      created: new Date().toISOString(),
      reminder: reminder || null,
      order: this.tasks.length
    };
    
    this.tasks.unshift(task);
    this.elements.taskInput.value = '';
    this.elements.reminderInput.value = '';
    this.saveTasks();
    this.render();
  }

  toggleComplete(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      this.saveTasks();
      this.render();
    }
  }

  editTask(id, newText) {
    const task = this.tasks.find(t => t.id === id);
    if (task && newText.trim()) {
      task.text = newText.trim();
      this.saveTasks();
      this.render();
    }
  }

  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.saveTasks();
    this.render();
  }

  clearAll() {
    if (confirm('Delete all tasks? This cannot be undone.')) {
      this.tasks = [];
      this.saveTasks();
      this.render();
    }
  }

  // Storage
  saveTasks() {
    localStorage.setItem('todo-tasks', JSON.stringify(this.tasks));
  }

  loadTasks() {
    const saved = localStorage.getItem('todo-tasks');
    if (saved) {
      this.tasks = JSON.parse(saved).sort((a, b) => a.order - b.order);
    }
  }

  // Rendering
  render() {
    const filteredTasks = this.getFilteredTasks();
    this.elements.taskList.innerHTML = '';
    
    if (filteredTasks.length === 0) {
      this.elements.noTasks.style.display = 'block';
    } else {
      this.elements.noTasks.style.display = 'none';
    }
    
    filteredTasks.forEach((task, index) => {
      const taskEl = this.createTaskElement(task, index);
      this.elements.taskList.appendChild(taskEl);
    });
    
    this.updateStats();
  }

  getFilteredTasks() {
    let filtered = this.tasks;
    
    // Filter by status
    if (this.currentFilter === 'pending') {
      filtered = filtered.filter(task => !task.completed);
    } else if (this.currentFilter === 'completed') {
      filtered = filtered.filter(task => task.completed);
    }
    
    // Filter by search
    const searchTerm = this.elements.searchInput.value.toLowerCase();
    if (searchTerm) {
      filtered = filtered.filter(task => 
        task.text.toLowerCase().includes(searchTerm)
      );
    }
    
    return filtered;
  }

  createTaskElement(task, index) {
    const div = document.createElement('div');
    div.className = `task-item ${task.completed ? 'completed' : ''}`;
    div.draggable = true;
    div.dataset.index = index;
    div.dataset.id = task.id;
    
    const createdDate = new Date(task.created).toLocaleString();
    const reminderText = task.reminder ? new Date(task.reminder).toLocaleString() : '';
    
    div.innerHTML = `
      <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="app.toggleComplete('${task.id}')"></div>
      <div class="task-content">
        <div class="task-text">${this.escapeHtml(task.text)}</div>
        <input type="text" class="task-input" value="${this.escapeHtml(task.text)}" 
               onkeypress="if(event.key==='Enter') app.saveEdit('${task.id}', this.value)">
        <div class="task-meta">
          <span>Created: ${createdDate}</span>
          ${reminderText ? `<span class="reminder-tag">Reminder: ${reminderText}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="task-btn edit-btn" onclick="app.editTask('${task.id}')">✏️</button>
        <button class="task-btn delete-btn" onclick="app.deleteTask('${task.id}')">🗑️</button>
      </div>
    `;
    
    return div;
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Filters
  setFilter(filter) {
    this.currentFilter = filter;
    this.elements.filterBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    this.render();
  }

  updateStats() {
    const pending = this.tasks.filter(t => !t.completed).length;
    const completed = this.tasks.filter(t => t.completed).length;
    this.elements.statsPending.textContent = `Pending: ${pending}`;
    this.elements.statsCompleted.textContent = `Completed: ${completed}`;
  }

  // Voice Recognition
  initVoiceRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('Speech recognition not supported');
      return;
    }
    
    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = 'en-US';
    
    this.recognition.onstart = () => {
      this.isVoiceActive = true;
      this.elements.voiceBtn.classList.add('listening');
      this.elements.voiceBtn.title = 'Listening...';
    };
    
    this.recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      this.elements.taskInput.value = transcript;
      this.elements.taskInput.focus();
    };
    
    this.recognition.onend = () => {
      this.isVoiceActive = false;
      this.elements.voiceBtn.classList.remove('listening');
      this.elements.voiceBtn.title = 'Voice Input';
    };
    
    this.recognition.onerror = () => {
      this.isVoiceActive = false;
      this.elements.voiceBtn.classList.remove('listening');
      alert('Voice recognition error. Please try again.');
    };
  }

  toggleVoice() {
    if (!this.recognition) {
      alert('Speech recognition not supported in this browser. Use Chrome for best experience.');
      return;
    }
    
    if (this.isVoiceActive) {
      this.recognition.stop();
    } else {
      this.recognition.start();
    }
  }

  // Notifications & Reminders
  async requestNotificationPermission() {
    if (!('Notification' in window)) return;
    
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  startReminderChecker() {
    this.reminderInterval = setInterval(() => this.checkReminders(), 60000); // Check every minute
  }

  checkReminders() {
    const now = new Date().toISOString();
    this.tasks.forEach(task => {
      if (task.reminder && !task.completed && task.reminder <= now) {
        this.showNotification(task.text);
        // Optional: play sound
        // new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcE').play();
      }
    });
  }

  showNotification(title) {
    if (Notification.permission === 'granted') {
      new Notification('🔔 Task Reminder', {
        body: title,
        icon: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTIiIGZpbGw9IiM0RjQ2RTUiLz4KPHBhdGggZD0iTTEyIDE4QzE0LjIwOTEgMTggMTYgMTYuMjA5MSAxNiAxNFYxMkgxNkwxMiA4SDhWMTJDOCAxNC4yMDkxIDEwLjc5MDkgMTYgMTIgMThaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K'
      });
    } else {
      alert(`Reminder: ${title}`);
    }
  }

  // Theme
  toggleTheme() {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    document.body.setAttribute('data-theme', isDark ? 'light' : 'dark');
    localStorage.setItem('todo-theme', isDark ? 'light' : 'dark');
    this.elements.themeToggle.textContent = isDark ? '☀️' : '🌙';
  }

  loadTheme() {
    const savedTheme = localStorage.getItem('todo-theme') || 'dark';
    document.body.setAttribute('data-theme', savedTheme);
    this.elements.themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
  }

  // Clock
  startClock() {
    const updateClock = () => {
      this.elements.clock.textContent = new Date().toLocaleString();
    };
    updateClock();
    setInterval(updateClock, 1000);
  }

  // Drag & Drop
  handleDragStart(e) {
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', e.target.outerHTML);
  }

  handleDragOver(e) {
    e.preventDefault();
    e.target.classList.add('drag-over');
    e.dataTransfer.dropEffect = 'move';
    return false;
  }

  handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    const draggedId = e.dataTransfer.getData('text/plain');
    
    const draggedTask = this.tasks.find(t => t.id === draggedId);
    const dropTarget = e.target.closest('.task-item');
    if (dropTarget && draggedTask) {
      const dropIndex = parseInt(dropTarget.dataset.index);
      const dragIndex = this.tasks.findIndex(t => t.id === draggedId);
      
      this.tasks.splice(dragIndex, 1);
      this.tasks.splice(dropIndex, 0, draggedTask);
      
      this.saveTasks();
      this.render();
    }
  }

  handleDragEnd() {
    document.querySelectorAll('.task-item').forEach(item => {
      item.classList.remove('dragging', 'drag-over');
    });
  }

  // Edit helpers (global for onclick)
  editTask(id) {
    const taskEl = document.querySelector(`[data-id="${id}"]`);
    taskEl.classList.add('editing');
    const input = taskEl.querySelector('.task-input');
    input.focus();
    input.select();
  }

  saveEdit(id, value) {
    this.editTask(id, value);
    const taskEl = document.querySelector(`[data-id="${id}"]`);
    taskEl.classList.remove('editing');
  }
}

// Global app reference for onclick handlers
let app;

// Initialize when DOM loaded
document.addEventListener('DOMContentLoaded', () => {
  app = new TodoApp();
  
  // Handle editing cancel (click outside)
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.task-item.editing')) {
      document.querySelectorAll('.task-item.editing').forEach(el => {
        el.classList.remove('editing');
      });
    }
  });
});
