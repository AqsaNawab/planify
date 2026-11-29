const API = '/api/tasks';
const STATUS_LABELS = { 'todo': 'To do', 'in-progress': 'In progress', 'done': 'Done' };

const state = { tasks: [], search: '', priority: '', editingId: null, deleteId: null };

const $ = (sel) => document.querySelector(sel);
const board = $('#board');
const taskDialog = $('#task-dialog');
const confirmDialog = $('#confirm-dialog');
const form = $('#task-form');

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const api = {
  list: () => request(API),
  create: (task) => request(API, { method: 'POST', body: JSON.stringify(task) }),
  update: (id, task) => request(`${API}/${id}`, { method: 'PUT', body: JSON.stringify(task) }),
  patch: (id, changes) => request(`${API}/${id}`, { method: 'PATCH', body: JSON.stringify(changes) }),
  remove: (id) => request(`${API}/${id}`, { method: 'DELETE' })
};

let toastTimer;
function toast(text) {
  const box = $('#toast');
  box.textContent = text;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 2400);
}

function showMessage(text) {
  const box = $('#message');
  box.textContent = text || '';
  box.hidden = !text;
}

function isOverdue(task) {
  if (!task.due_date || task.status === 'done') return false;
  const today = new Date().toISOString().slice(0, 10);
  return task.due_date < today;
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function visibleTasks() {
  const q = state.search.trim().toLowerCase();
  return state.tasks.filter((t) => {
    if (state.priority && t.priority !== state.priority) return false;
    if (!q) return true;
    return t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
  });
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function renderCard(task) {
  const li = make('li', `card${task.status === 'done' ? ' is-done' : ''}`);
  li.draggable = true;
  li.dataset.id = task.id;
  li.dataset.priority = task.priority;

  li.append(make('h3', '', task.title));
  if (task.description) li.append(make('p', '', task.description));

  const foot = make('div', 'card-foot');
  const tags = make('div', 'tags');
  tags.append(make('span', 'tag', task.priority));
  if (task.due_date) {
    tags.append(make('span', `tag${isOverdue(task) ? ' overdue' : ''}`, `Due ${formatDate(task.due_date)}`));
  }

  const actions = make('div', 'actions');
  const edit = make('button', 'icon-btn', 'Edit');
  edit.type = 'button';
  edit.dataset.action = 'edit';
  edit.setAttribute('aria-label', `Edit ${task.title}`);
  const del = make('button', 'icon-btn delete', 'Delete');
  del.type = 'button';
  del.dataset.action = 'delete';
  del.setAttribute('aria-label', `Delete ${task.title}`);
  actions.append(edit, del);

  foot.append(tags, actions);
  li.append(foot);
  return li;
}

function render() {
  const shown = visibleTasks();
  for (const status of Object.keys(STATUS_LABELS)) {
    const list = document.querySelector(`[data-list="${status}"]`);
    const items = shown.filter((t) => t.status === status);
    list.replaceChildren(...items.map(renderCard));
    if (!items.length) list.append(make('li', 'empty', 'Nothing here'));
    document.querySelector(`[data-count="${status}"]`).textContent = items.length;
  }
  $('#stat-total').textContent = state.tasks.length;
  $('#stat-todo').textContent = state.tasks.filter((t) => t.status === 'todo').length;
  $('#stat-progress').textContent = state.tasks.filter((t) => t.status === 'in-progress').length;
  $('#stat-done').textContent = state.tasks.filter((t) => t.status === 'done').length;
}

async function loadTasks() {
  try {
    state.tasks = await api.list();
    showMessage('');
  } catch (err) {
    showMessage(`Could not load tasks. ${err.message}`);
  }
  render();
}

function openForm(task) {
  state.editingId = task ? task.id : null;
  $('#dialog-title').textContent = task ? 'Edit task' : 'New task';
  form.reset();
  $('#form-error').hidden = true;
  if (task) {
    form.title.value = task.title;
    form.description.value = task.description;
    form.status.value = task.status;
    form.priority.value = task.priority;
    form.due_date.value = task.due_date || '';
  }
  taskDialog.showModal();
  form.title.focus();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const save = $('#save');
  const error = $('#form-error');
  const payload = {
    title: form.title.value.trim(),
    description: form.description.value.trim(),
    status: form.status.value,
    priority: form.priority.value,
    due_date: form.due_date.value || null
  };
  if (!payload.title) {
    error.textContent = 'Please enter a title.';
    error.hidden = false;
    form.title.focus();
    return;
  }

  save.disabled = true;
  try {
    if (state.editingId) {
      const updated = await api.update(state.editingId, payload);
      state.tasks = state.tasks.map((t) => (t.id === updated.id ? updated : t));
      toast('Task updated');
    } else {
      state.tasks = [await api.create(payload), ...state.tasks];
      toast('Task created');
    }
    taskDialog.close();
    render();
  } catch (err) {
    error.textContent = err.message;
    error.hidden = false;
  } finally {
    save.disabled = false;
  }
});

$('#cancel').addEventListener('click', () => taskDialog.close());
$('#new-task').addEventListener('click', () => openForm(null));

board.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const id = Number(button.closest('.card').dataset.id);
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;
  if (button.dataset.action === 'edit') {
    openForm(task);
  } else {
    state.deleteId = id;
    $('#confirm-text').textContent = `"${task.title}" will be removed permanently.`;
    confirmDialog.showModal();
  }
});

confirmDialog.addEventListener('close', async () => {
  if (confirmDialog.returnValue !== 'delete' || !state.deleteId) return;
  const id = state.deleteId;
  state.deleteId = null;
  try {
    await api.remove(id);
    state.tasks = state.tasks.filter((t) => t.id !== id);
    render();
    toast('Task deleted');
  } catch (err) {
    showMessage(`Could not delete the task. ${err.message}`);
  }
});

async function moveTask(id, status) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task || task.status === status) return;
  const previous = task.status;
  task.status = status;
  render();
  try {
    const saved = await api.patch(id, { status });
    state.tasks = state.tasks.map((t) => (t.id === id ? saved : t));
    toast(`Moved to ${STATUS_LABELS[status]}`);
  } catch (err) {
    task.status = previous;
    showMessage(`Could not move the task. ${err.message}`);
  }
  render();
}

board.addEventListener('dragstart', (event) => {
  const card = event.target.closest('.card');
  if (!card) return;
  card.classList.add('dragging');
  event.dataTransfer.setData('text/plain', card.dataset.id);
  event.dataTransfer.effectAllowed = 'move';
});
board.addEventListener('dragend', (event) => {
  event.target.closest?.('.card')?.classList.remove('dragging');
  board.querySelectorAll('.column.over').forEach((c) => c.classList.remove('over'));
});
board.addEventListener('dragover', (event) => {
  const column = event.target.closest('.column');
  if (!column) return;
  event.preventDefault();
  board.querySelectorAll('.column.over').forEach((c) => c !== column && c.classList.remove('over'));
  column.classList.add('over');
});
board.addEventListener('drop', (event) => {
  const column = event.target.closest('.column');
  if (!column) return;
  event.preventDefault();
  column.classList.remove('over');
  const id = Number(event.dataTransfer.getData('text/plain'));
  moveTask(id, column.dataset.status);
});

$('#search').addEventListener('input', (event) => { state.search = event.target.value; render(); });
$('#filter-priority').addEventListener('change', (event) => { state.priority = event.target.value; render(); });

loadTasks();