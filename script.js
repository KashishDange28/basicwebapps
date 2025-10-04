document.addEventListener('DOMContentLoaded', () => {

    const SELECTORS = {
        app: '.app',
        themeToggle: '#theme-toggle',
        progressBar: '#progress-bar',
        progressText: '#progress-text',
        addForm: '#add-form',
        newTodoInput: '#new-todo',
        newPrioritySelect: '#new-priority',
        newDueDateInput: '#new-due-date',
        addBtn: '#add-btn',
        filterSelect: '#filter',
        sortSelect: '#sort',
        list: '#list',
    };

    const el = selector => document.querySelector(selector);

    const STORAGE_KEYS = {
        todos: 'advanced_todo_v1',
        theme: 'advanced_todo_theme_v1',
    };

    let todos = [];
    let currentFilter = 'all';
    let currentSort = 'created';

    // --- Theme Management ---
    const applyTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(STORAGE_KEYS.theme, theme);
    };

    const toggleTheme = () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        applyTheme(newTheme);
    };

    // --- Data Persistence ---
    const loadTodos = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.todos);
            todos = raw ? JSON.parse(raw) : [];
        } catch (e) {
            todos = [];
        }
    };

    const saveTodos = () => {
        localStorage.setItem(STORAGE_KEYS.todos, JSON.stringify(todos));
    };
    
    // --- Core Logic ---
    const addTodo = (text, priority, dueDate) => {
        const trimmedText = text.trim();
        if (!trimmedText) return;
        
        const todo = {
            id: Date.now().toString(),
            text: trimmedText,
            done: false,
            created: new Date().toISOString(),
            priority: priority || 'medium',
            dueDate: dueDate || null,
        };
        todos.unshift(todo);
        saveTodos();
        render();
    };
    
    const removeTodo = (id) => {
        const itemToRemove = document.querySelector(`[data-id="${id}"]`);
        if (itemToRemove) {
            itemToRemove.classList.add('removing');
            itemToRemove.addEventListener('animationend', () => {
                todos = todos.filter(t => t.id !== id);
                saveTodos();
                render();
            });
        } else {
             todos = todos.filter(t => t.id !== id);
             saveTodos();
             render();
        }
    };
    
    const toggleDone = (id) => {
        todos = todos.map(t => t.id === id ? { ...t, done: !t.done } : t);
        saveTodos();
        render();
    };

    // --- Rendering ---
    const render = () => {
        const list = el(SELECTORS.list);
        list.innerHTML = '';
        
        updateProgress();

        let visibleTodos = getVisibleTodos();
        
        const activeTodos = visibleTodos.filter(t => !t.done);
        const completedTodos = visibleTodos.filter(t => t.done);

        if (visibleTodos.length === 0) {
            renderEmptyState();
            return;
        }

        activeTodos.forEach(todo => list.appendChild(createTodoElement(todo)));
        
        if (completedTodos.length > 0 && activeTodos.length > 0) {
            const separator = document.createElement('div');
            separator.className = 'list-separator';
            separator.textContent = 'Completed';
            list.appendChild(separator);
        }

        completedTodos.forEach(todo => list.appendChild(createTodoElement(todo)));
    };

    const getVisibleTodos = () => {
        const filtered = todos.filter(t => {
            if (currentFilter === 'all') return true;
            if (currentFilter === 'active') return !t.done;
            if (currentFilter === 'completed') return t.done;
        });

        const priorityMap = { high: 3, medium: 2, low: 1 };
        
        return filtered.sort((a, b) => {
            switch(currentSort) {
                case 'due-date':
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                case 'priority':
                    return priorityMap[b.priority] - priorityMap[a.priority];
                case 'created':
                default:
                    return new Date(b.created) - new Date(a.created);
            }
        });
    };

    const createTodoElement = (todo) => {
        const item = document.createElement('div');
        item.className = `item ${todo.done ? 'done' : ''}`;
        item.setAttribute('data-id', todo.id);

        const checkbox = document.createElement('div');
        checkbox.className = `checkbox ${todo.done ? 'checked' : ''}`;
        checkbox.addEventListener('click', () => toggleDone(todo.id));
        checkbox.innerHTML = todo.done ? `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>` : '';
        
        const content = document.createElement('div');
        content.className = 'item-content';
        
        const text = document.createElement('p');
        text.className = 'item-text';
        text.textContent = todo.text;
        
        const details = document.createElement('div');
        details.className = 'item-details';

        const priorityTag = document.createElement('span');
        priorityTag.className = 'priority-tag';
        priorityTag.setAttribute('data-priority', todo.priority);
        priorityTag.textContent = todo.priority;

        details.appendChild(priorityTag);

        if (todo.dueDate) {
            const date = document.createElement('span');
            date.className = 'item-date';
            date.textContent = new Date(todo.dueDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
            details.appendChild(date);
        }

        content.appendChild(text);
        content.appendChild(details);

        const actions = document.createElement('div');
        actions.className = 'item-actions';
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn icon-button';
        deleteBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`;
        deleteBtn.ariaLabel = "Delete task";
        deleteBtn.addEventListener('click', () => removeTodo(todo.id));
        actions.appendChild(deleteBtn);

        item.appendChild(checkbox);
        item.appendChild(content);
        item.appendChild(actions);

        return item;
    };
    
    const renderEmptyState = () => {
        const list = el(SELECTORS.list);
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = 'All clear! Add a task to get started.';
        list.appendChild(empty);
    };

    const updateProgress = () => {
        const total = todos.length;
        if (total === 0) {
            el(SELECTORS.progressBar).style.width = '0%';
            el(SELECTORS.progressText).textContent = 'No tasks yet';
            return;
        }
        const completed = todos.filter(t => t.done).length;
        const percentage = Math.round((completed / total) * 100);
        el(SELECTORS.progressBar).style.width = `${percentage}%`;
        el(SELECTORS.progressText).textContent = `${percentage}% complete`;
    };

    // --- Initialization ---
    const init = () => {
        // Load theme
        const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || 'light';
        applyTheme(savedTheme);

        // Set default due date to today
        const today = new Date().toISOString().split('T')[0];
        el(SELECTORS.newDueDateInput).value = today;
        el(SELECTORS.newDueDateInput).min = today;
        
        loadTodos();
        render();

        // Event Listeners
        el(SELECTORS.themeToggle).addEventListener('click', toggleTheme);

        el(SELECTORS.addForm).addEventListener('submit', (e) => {
            e.preventDefault();
            const input = el(SELECTORS.newTodoInput);
            const priority = el(SELECTORS.newPrioritySelect);
            const dueDate = el(SELECTORS.newDueDateInput);
            addTodo(input.value, priority.value, dueDate.value);
            input.value = '';
            input.focus();
        });
        
        el(SELECTORS.filterSelect).addEventListener('change', (e) => {
            currentFilter = e.target.value;
            render();
        });
        
        el(SELECTORS.sortSelect).addEventListener('change', (e) => {
            currentSort = e.target.value;
            render();
        });
    };

    init();
});