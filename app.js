// ── State ──────────────────────────────────────────────────────────────────
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter   = 'all';
let currentCategory = 'all';
let currentSort     = 'default';
let searchQuery     = '';

// ── Persistence ───────────────────────────────────────────────────────────
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// ── Filtering & sorting ────────────────────────────────────────────────────
function getFilteredTasks() {
    const today    = new Date(); today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);

    let filtered = tasks.filter(task => {
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            const hit = task.title.toLowerCase().includes(q) ||
                        (task.description || '').toLowerCase().includes(q) ||
                        (task.children || []).some(c => c.title.toLowerCase().includes(q));
            if (!hit) return false;
        }
        if (currentCategory !== 'all' && task.category !== currentCategory) return false;
        if (currentFilter === 'active')    return !task.completed;
        if (currentFilter === 'completed') return task.completed;
        if (currentFilter === 'today') {
            if (task.completed || !task.dueDate) return false;
            return new Date(task.dueDate) < tomorrow;
        }
        return true;
    });

    if (currentSort === 'priority') {
        const order = { high: 0, medium: 1, low: 2 };
        filtered.sort((a, b) => (order[a.priority || 'medium']) - (order[b.priority || 'medium']));
    } else if (currentSort === 'dueDate') {
        filtered.sort((a, b) => {
            if (!a.dueDate && !b.dueDate) return 0;
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return new Date(a.dueDate) - new Date(b.dueDate);
        });
    }
    return filtered;
}

// ── Progress bar ───────────────────────────────────────────────────────────
function updateProgress() {
    const total = tasks.length;
    const done  = tasks.filter(t => t.completed).length;
    document.getElementById('progress-text').textContent = `${done} / ${total} complete`;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    document.getElementById('progress-bar-fill').style.width = pct + '%';
}

// ── Rendering constants ────────────────────────────────────────────────────
const PRIORITY_LABEL  = { high: 'High', medium: 'Med', low: 'Low' };
const PRIORITY_COLOR  = { high: '#ef4444', medium: '#d97706', low: '#22c55e' };
const CATEGORY_LABEL  = { work: 'Work', personal: 'Personal', shopping: 'Shopping', health: 'Health', other: 'Other' };
const CATEGORY_COLOR  = { work: '#3b82f6', personal: '#a855f7', shopping: '#f97316', health: '#10b981', other: '#6b7280' };

// ── Main render ────────────────────────────────────────────────────────────
function renderTasks() {
    const taskList = document.getElementById('task-list');
    taskList.innerHTML = '';
    const filtered = getFilteredTasks();
    if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = searchQuery
            ? 'No tasks match your search.'
            : currentFilter === 'today'
                ? 'Nothing due today — you\'re all caught up! 🎉'
                : 'No tasks here. Add one above!';
        taskList.appendChild(empty);
    } else {
        filtered.forEach(task => renderTask(task, taskList, false));
    }
    updateProgress();
}

// ── Task card builder ──────────────────────────────────────────────────────
function renderTask(task, container, isSubtask) {
    const taskDiv = document.createElement('div');
    taskDiv.className = 'task' +
        (task.completed ? ' completed' : '') +
        (isSubtask ? ' subtask' : '');
    taskDiv.dataset.id = task.id;

    // ── header row ──
    const header = document.createElement('div');
    header.className = 'task-header';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const titleWrap = document.createElement('div');
    titleWrap.className = 'task-title-wrap';

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;
    title.title = 'Double-click to edit';
    title.addEventListener('dblclick', () => editTaskTitle(task.id));
    titleWrap.appendChild(title);

    // badges (top-level tasks only)
    if (!isSubtask) {
        const badges = document.createElement('div');
        badges.className = 'task-badges';

        const pBadge = document.createElement('span');
        pBadge.className = 'badge';
        pBadge.textContent = PRIORITY_LABEL[task.priority || 'medium'];
        pBadge.style.backgroundColor = PRIORITY_COLOR[task.priority || 'medium'];
        pBadge.title = 'Click to cycle priority';
        pBadge.addEventListener('click', () => cyclePriority(task.id));
        badges.appendChild(pBadge);

        const cBadge = document.createElement('span');
        cBadge.className = 'badge';
        cBadge.textContent = CATEGORY_LABEL[task.category || 'personal'];
        cBadge.style.backgroundColor = CATEGORY_COLOR[task.category || 'personal'];
        cBadge.title = 'Click to cycle category';
        cBadge.addEventListener('click', () => cycleCategory(task.id));
        badges.appendChild(cBadge);

        titleWrap.appendChild(badges);
    }

    // action buttons
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const addSubBtn = document.createElement('button');
    addSubBtn.className = 'task-btn';
    addSubBtn.textContent = '+';
    addSubBtn.title = 'Add subtask';
    addSubBtn.addEventListener('click', () => addSubtask(task.id));

    const dueBtn = document.createElement('button');
    dueBtn.className = 'task-btn';
    dueBtn.textContent = '📅';
    dueBtn.title = 'Set due date';
    dueBtn.addEventListener('click', () => setDueDate(task.id));

    const editBtn = document.createElement('button');
    editBtn.className = 'task-btn';
    editBtn.textContent = '✏️';
    editBtn.title = 'Edit notes';
    editBtn.addEventListener('click', () => editTaskDescription(task.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'task-btn delete-btn';
    deleteBtn.textContent = '🗑️';
    deleteBtn.title = 'Delete task';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    actions.append(addSubBtn, dueBtn, editBtn, deleteBtn);
    header.append(checkbox, titleWrap, actions);
    taskDiv.appendChild(header);

    // ── due date ──
    if (task.dueDate) {
        const today    = new Date(); today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
        const due      = new Date(task.dueDate);
        const isOverdue = due < today && !task.completed;
        const isToday   = due >= today && due < tomorrow && !task.completed;

        const dueDateDiv = document.createElement('div');
        dueDateDiv.className = 'task-due-date' +
            (isOverdue ? ' overdue' : isToday ? ' due-today' : '');
        dueDateDiv.textContent = isOverdue
            ? `⚠️ Overdue: ${due.toLocaleDateString()}`
            : isToday
                ? `⏰ Due today: ${due.toLocaleDateString()}`
                : `📅 Due: ${due.toLocaleDateString()}`;
        taskDiv.appendChild(dueDateDiv);
    }

    // ── description ──
    if (task.description) {
        const desc = document.createElement('div');
        desc.className = 'task-description';
        desc.textContent = task.description;
        taskDiv.appendChild(desc);
    }

    // ── subtasks ──
    if (task.children && task.children.length > 0) {
        if (!isSubtask) {
            const doneCount = task.children.filter(c => c.completed).length;
            const subProg = document.createElement('div');
            subProg.className = 'subtask-progress';
            subProg.textContent = `Subtasks: ${doneCount} / ${task.children.length}`;
            taskDiv.appendChild(subProg);
        }
        const subtasksDiv = document.createElement('div');
        subtasksDiv.className = 'subtasks';
        task.children.forEach(sub => renderTask(sub, subtasksDiv, true));
        taskDiv.appendChild(subtasksDiv);
    }

    container.appendChild(taskDiv);
}

// ── CRUD ───────────────────────────────────────────────────────────────────
function addTask(title, parentId = null, priority = 'medium', category = 'personal') {
    const newTask = {
        id: Date.now(),
        title,
        description: '',
        completed: false,
        children: [],
        dueDate: null,
        priority,
        category,
        createdAt: Date.now()
    };
    if (parentId) {
        const parent = findTask(parentId);
        if (parent) parent.children.push(newTask);
    } else {
        tasks.push(newTask);
    }
    saveTasks();
    renderTasks();
}

function findTask(id, taskList = tasks) {
    for (const task of taskList) {
        if (task.id === id) return task;
        if (task.children) {
            const found = findTask(id, task.children);
            if (found) return found;
        }
    }
    return null;
}

function toggleTask(id) {
    const task = findTask(id);
    if (!task) return;
    task.completed = !task.completed;
    if (task.children) task.children.forEach(c => c.completed = task.completed);
    saveTasks();
    renderTasks();
}

function cyclePriority(id) {
    const task = findTask(id);
    if (!task) return;
    const cycle = ['high', 'medium', 'low'];
    const idx = cycle.indexOf(task.priority || 'medium');
    task.priority = cycle[(idx + 1) % cycle.length];
    saveTasks();
    renderTasks();
}

function cycleCategory(id) {
    const task = findTask(id);
    if (!task) return;
    const cycle = ['work', 'personal', 'shopping', 'health', 'other'];
    const idx = cycle.indexOf(task.category || 'personal');
    task.category = cycle[(idx + 1) % cycle.length];
    saveTasks();
    renderTasks();
}

function editTaskTitle(id) {
    const task = findTask(id);
    if (!task) return;
    const titleSpan = document.querySelector(`[data-id="${id}"] .task-title`);
    const input = document.createElement('input');
    input.className = 'edit-input';
    input.value = task.title;
    input.addEventListener('blur', () => {
        const val = input.value.trim();
        if (val) task.title = val;
        saveTasks();
        renderTasks();
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') input.blur();
        if (e.key === 'Escape') renderTasks();
    });
    titleSpan.replaceWith(input);
    input.focus();
    input.select();
}

function editTaskDescription(id) {
    const task = findTask(id);
    if (!task) return;
    const taskEl = document.querySelector(`[data-id="${id}"]`);
    if (!taskEl) return;

    // If textarea is already open, just focus it
    const existing = taskEl.querySelector(':scope > .description-textarea');
    if (existing) { existing.focus(); return; }

    const descDiv  = taskEl.querySelector(':scope > .task-description');
    const textarea = document.createElement('textarea');
    textarea.className = 'description-textarea';
    textarea.value = task.description || '';
    textarea.placeholder = 'Add notes…';
    textarea.rows = 3;
    textarea.addEventListener('blur', () => {
        task.description = textarea.value.trim();
        saveTasks();
        renderTasks();
    });
    textarea.addEventListener('keydown', e => {
        if (e.key === 'Escape') { task.description = textarea.value.trim(); saveTasks(); renderTasks(); }
    });

    if (descDiv) {
        descDiv.replaceWith(textarea);
    } else {
        // Insert before subtask-progress / subtasks if they exist
        const subtaskProg = taskEl.querySelector(':scope > .subtask-progress');
        const subtasksDiv = taskEl.querySelector(':scope > .subtasks');
        if (subtaskProg) {
            taskEl.insertBefore(textarea, subtaskProg);
        } else if (subtasksDiv) {
            taskEl.insertBefore(textarea, subtasksDiv);
        } else {
            taskEl.appendChild(textarea);
        }
    }
    textarea.focus();
}

function addSubtask(parentId) {
    const taskDiv = document.querySelector(`[data-id="${parentId}"]`);
    if (!taskDiv || taskDiv.querySelector('.add-subtask-input')) return;
    const input = document.createElement('input');
    input.className = 'add-subtask-input edit-input';
    input.placeholder = 'Enter subtask…';
    input.addEventListener('blur', () => {
        const title = input.value.trim();
        if (title) addTask(title, parentId);
        else input.remove();
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') input.blur();
        if (e.key === 'Escape') input.remove();
    });
    taskDiv.appendChild(input);
    input.focus();
}

function deleteTask(id) {
    function remove(list) {
        for (let i = 0; i < list.length; i++) {
            if (list[i].id === id) { list.splice(i, 1); return true; }
            if (list[i].children && remove(list[i].children)) return true;
        }
        return false;
    }
    remove(tasks);
    saveTasks();
    renderTasks();
}

function setDueDate(id) {
    const task = findTask(id);
    if (!task) return;
    const taskDiv = document.querySelector(`[data-id="${id}"]`);
    if (!taskDiv || taskDiv.querySelector('.due-date-input')) return;

    const input = document.createElement('input');
    input.type = 'date';
    input.className = 'due-date-input';
    if (task.dueDate) input.value = new Date(task.dueDate).toISOString().split('T')[0];

    input.addEventListener('change', () => {
        task.dueDate = input.value ? new Date(input.value).toISOString() : null;
        saveTasks();
        renderTasks();
    });
    input.addEventListener('blur', () => {
        if (!input.value) task.dueDate = null;
        saveTasks();
        renderTasks();
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'Escape') renderTasks();
    });
    taskDiv.appendChild(input);
    input.focus();
}

// ── Bulk actions ───────────────────────────────────────────────────────────
function clearCompleted() {
    const count = tasks.filter(t => t.completed).length;
    if (count === 0) return;
    if (!confirm(`Remove ${count} completed task${count > 1 ? 's' : ''}?`)) return;
    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderTasks();
}

function exportTasks() {
    const lines = [`Task Export — ${new Date().toLocaleString()}`, ''];
    function write(list, indent) {
        list.forEach(task => {
            const status   = task.completed ? '[x]' : '[ ]';
            const priority = `[${(task.priority || 'medium').toUpperCase()}]`;
            const category = `[${CATEGORY_LABEL[task.category || 'personal']}]`;
            const due      = task.dueDate ? ` — Due: ${new Date(task.dueDate).toLocaleDateString()}` : '';
            lines.push(`${indent}${status} ${priority} ${category} ${task.title}${due}`);
            if (task.description) lines.push(`${indent}    Notes: ${task.description}`);
            if (task.children && task.children.length) write(task.children, indent + '  ');
        });
    }
    write(tasks, '');
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `tasks-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
}

// ── Event listeners ────────────────────────────────────────────────────────
document.getElementById('add-task-btn').addEventListener('click', () => {
    const input    = document.getElementById('new-task-input');
    const priority = document.getElementById('priority-select').value;
    const category = document.getElementById('category-select').value;
    const title    = input.value.trim();
    if (title) {
        addTask(title, null, priority, category);
        input.value = '';
        input.focus();
    }
});

document.getElementById('new-task-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('add-task-btn').click();
});

document.getElementById('search-input').addEventListener('input', e => {
    searchQuery = e.target.value.trim();
    renderTasks();
});

document.getElementById('clear-search').addEventListener('click', () => {
    document.getElementById('search-input').value = '';
    searchQuery = '';
    renderTasks();
});

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTasks();
    });
});

document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.cat;
        renderTasks();
    });
});

document.getElementById('sort-select').addEventListener('change', e => {
    currentSort = e.target.value;
    renderTasks();
});

document.getElementById('clear-completed-btn').addEventListener('click', clearCompleted);
document.getElementById('export-btn').addEventListener('click', exportTasks);

// Global keyboard shortcuts
document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.key === 'f') {
        e.preventDefault();
        document.getElementById('search-input').focus();
    }
    if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        document.getElementById('new-task-input').focus();
    }
});

// ── Init ───────────────────────────────────────────────────────────────────
renderTasks();


function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function renderTasks() {
    const taskList = document.getElementById('task-list');
    taskList.innerHTML = '';
    tasks.forEach(task => renderTask(task, taskList));
}

function renderTask(task, container) {
    const taskDiv = document.createElement('div');
    taskDiv.className = 'task' + (task.completed ? ' completed' : '');
    taskDiv.dataset.id = task.id;

    const header = document.createElement('div');
    header.className = 'task-header';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;
    title.addEventListener('dblclick', () => editTaskTitle(task.id));

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const addSubBtn = document.createElement('button');
    addSubBtn.className = 'task-btn add-subtask-btn';
    addSubBtn.textContent = '+';
    addSubBtn.addEventListener('click', () => addSubtask(task.id));

    const dueBtn = document.createElement('button');
    dueBtn.className = 'task-btn due-btn';
    dueBtn.textContent = 'Due';
    dueBtn.addEventListener('click', () => setDueDate(task.id));

    const editBtn = document.createElement('button');
    editBtn.className = 'task-btn edit-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => editTaskDescription(task.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'task-btn delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    actions.appendChild(addSubBtn);
    actions.appendChild(dueBtn);
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    header.appendChild(checkbox);
    header.appendChild(title);
    header.appendChild(actions);

    taskDiv.appendChild(header);

    if (task.dueDate) {
        const dueDateDiv = document.createElement('div');
        dueDateDiv.className = 'task-due-date';
        const dueDate = new Date(task.dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const isOverdue = dueDate < today && !task.completed;
        dueDateDiv.textContent = `Due: ${dueDate.toLocaleDateString()}`;
        if (isOverdue) {
            dueDateDiv.classList.add('overdue');
        }
        taskDiv.appendChild(dueDateDiv);
    }

    if (task.description) {
        const desc = document.createElement('div');
        desc.className = 'task-description';
        desc.textContent = task.description;
        taskDiv.appendChild(desc);
    }

    if (task.children && task.children.length > 0) {
        const subtasksDiv = document.createElement('div');
        subtasksDiv.className = 'subtasks';
        task.children.forEach(subtask => renderTask(subtask, subtasksDiv));
        taskDiv.appendChild(subtasksDiv);
    }

    container.appendChild(taskDiv);
}

function addTask(title, parentId = null) {
    const newTask = {
        id: Date.now(),
        title,
        description: '',
        completed: false,
        children: [],
        dueDate: null
    };

    if (parentId) {
        const parent = findTask(parentId);
        if (parent) {
            parent.children.push(newTask);
        }
    } else {
        tasks.push(newTask);
    }

    saveTasks();
    renderTasks();
}

function findTask(id, taskList = tasks) {
    for (let task of taskList) {
        if (task.id === id) return task;
        if (task.children) {
            const found = findTask(id, task.children);
            if (found) return found;
        }
    }
    return null;
}

function toggleTask(id) {
    const task = findTask(id);
    if (task) {
        task.completed = !task.completed;
        // Optionally toggle children
        if (task.children) {
            task.children.forEach(child => child.completed = task.completed);
        }
        saveTasks();
        renderTasks();
    }
}

function editTaskTitle(id) {
    const task = findTask(id);
    if (!task) return;

    const titleSpan = document.querySelector(`[data-id="${id}"] .task-title`);
    const input = document.createElement('input');
    input.className = 'edit-input';
    input.value = task.title;
    input.addEventListener('blur', () => {
        task.title = input.value;
        saveTasks();
        renderTasks();
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') input.blur();
    });

    titleSpan.replaceWith(input);
    input.focus();
}

function editTaskDescription(id) {
    const task = findTask(id);
    if (!task) return;

    const descDiv = document.querySelector(`[data-id="${id}"] .task-description`);
    if (descDiv) {
        descDiv.classList.toggle('show');
    } else {
        const newDesc = document.createElement('div');
        newDesc.className = 'task-description show';
        const textarea = document.createElement('textarea');
        textarea.value = task.description;
        textarea.addEventListener('blur', () => {
            task.description = textarea.value;
            saveTasks();
            renderTasks();
        });
        newDesc.appendChild(textarea);
        document.querySelector(`[data-id="${id}"]`).appendChild(newDesc);
        textarea.focus();
    }
}

function addSubtask(parentId) {
    const taskDiv = document.querySelector(`[data-id="${parentId}"]`);
    if (!taskDiv) return;

    // Check if there's already an add input
    if (taskDiv.querySelector('.add-subtask-input')) return;

    const input = document.createElement('input');
    input.className = 'add-subtask-input edit-input';
    input.placeholder = 'Enter subtask title...';
    input.style.marginLeft = '20px';
    input.style.marginTop = '5px';

    input.addEventListener('blur', () => {
        const title = input.value.trim();
        if (title) {
            addTask(title, parentId);
        }
        input.remove();
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            input.blur();
        } else if (e.key === 'Escape') {
            input.remove();
        }
    });

    taskDiv.appendChild(input);
    input.focus();
}

function deleteTask(id) {
    function removeFromList(list) {
        for (let i = 0; i < list.length; i++) {
            if (list[i].id === id) {
                list.splice(i, 1);
                return true;
            }
            if (list[i].children && removeFromList(list[i].children)) return true;
        }
        return false;
    }
    removeFromList(tasks);
    saveTasks();
    renderTasks();
}

function setDueDate(id) {
    const task = findTask(id);
    if (!task) return;

    const taskDiv = document.querySelector(`[data-id="${id}"]`);
    if (!taskDiv) return;

    // Check if there's already a date input
    if (taskDiv.querySelector('.due-date-input')) return;

    const input = document.createElement('input');
    input.type = 'date';
    input.className = 'due-date-input edit-input';
    input.style.marginTop = '8px';

    if (task.dueDate) {
        const date = new Date(task.dueDate);
        input.value = date.toISOString().split('T')[0];
    }

    input.addEventListener('blur', () => {
        const dateValue = input.value;
        if (dateValue) {
            task.dueDate = new Date(dateValue).toISOString();
        } else {
            task.dueDate = null;
        }
        saveTasks();
        renderTasks();
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            input.blur();
        } else if (e.key === 'Escape') {
            renderTasks(); // Cancel without saving
        }
    });

    taskDiv.appendChild(input);
    input.focus();
}

document.getElementById('add-task-btn').addEventListener('click', () => {
    const input = document.getElementById('new-task-input');
    if (input.value.trim()) {
        addTask(input.value.trim());
        input.value = '';
    }
});

document.getElementById('new-task-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        document.getElementById('add-task-btn').click();
    }
});

renderTasks();