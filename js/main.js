document.addEventListener('DOMContentLoaded', function () {
	const addBtn = document.getElementById('add-button');
	const modal = document.getElementById('event-modal');
	const modalPanel = modal && modal.querySelector('.modal-panel');
	const saveBtn = document.getElementById('event-save');
	const cancelBtn = document.getElementById('event-cancel');
	const cancelBtn2 = document.getElementById('event-cancel-2');
	const titleInput = document.getElementById('event-title');
	const statusSelect = document.getElementById('event-status');
	const priorityEl = document.getElementById('event-priority');
	const sortSelect = document.getElementById('sort');
	const filterSelect = document.getElementById('status');

	function openModal() {
		if (!modal) return;
		modal.setAttribute('aria-hidden', 'false');
		modal.classList.add('open');
		// focus first field
		if (titleInput) titleInput.focus();
		document.body.style.overflow = 'hidden';
	}

	function closeModal() {
		if (!modal) return;
		modal.setAttribute('aria-hidden', 'true');
		modal.classList.remove('open');
		document.body.style.overflow = '';
		if (addBtn) addBtn.focus();
	}

	if (addBtn) {
		addBtn.addEventListener('click', function (e) {
			e.preventDefault();
			openModal();
		});
	}

	// Cancel buttons
	if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
	if (cancelBtn2) cancelBtn2.addEventListener('click', closeModal);

	// Save: collect title and status and emit custom event and append to DOM
	function escapeHtml(s) {
		return String(s)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#039;');
	}

	// Star rating helpers
	function setPriorityStars(value) {
		if (!priorityEl) return;
		const stars = Array.from(priorityEl.querySelectorAll('.star'));
		stars.forEach((btn) => {
			const v = Number(btn.dataset.value) || 0;
			if (v <= value) {
				btn.classList.add('filled');
				btn.setAttribute('aria-checked', 'true');
			} else {
				btn.classList.remove('filled');
				btn.setAttribute('aria-checked', 'false');
			}
		});
	}

	function getPriorityFromStars() {
		if (!priorityEl) return '';
		const filled = priorityEl.querySelectorAll('.star.filled');
		return filled.length ? String(filled.length) : '';
	}

	function resetPriorityStars() {
		setPriorityStars(0);
	}

	// Attach star click handlers (delegated)
	if (priorityEl) {
		priorityEl.addEventListener('click', function (ev) {
			const btn = ev.target.closest('.star');
			if (!btn) return;
			const v = Number(btn.dataset.value) || 0;
			setPriorityStars(v);
		});
	}

	// Helpers to create / update list items
	function createListItem(payload, id) {
		const li = document.createElement('li');
		const itemId = id || String(Date.now()) + '-' + Math.floor(Math.random() * 1000);
		li.className = 'todo-item';
		li.dataset.id = itemId;
		li.dataset.title = payload.title || '';
		li.dataset.status = payload.status || '';
		li.dataset.priority = payload.priority || '';
		const createdAt = payload.createdAt || new Date().toLocaleString();
		const createdTs = payload.createdTs || String(Date.now());
		li.dataset.createdAt = createdAt;
		li.dataset.ts = String(createdTs);

		// normalize status classname
		const statusCls = (payload.status || '').toLowerCase().replace(/\s+/g, '-');
		const statusText = payload.status || 'No status';

		const priority = Number(payload.priority) || 0;
		// render priority stars for list display
		let priorityHtml = '';
		if (priority > 0) {
			priorityHtml = '<div class="priority-stars">';
			for (let i = 1; i <= 5; i++) {
				priorityHtml += `<span class="star ${i <= priority ? 'filled' : ''}">★</span>`;
			}
			priorityHtml += '</div>';
		} else {
			priorityHtml = '<div class="priority-stars">';
			for (let i = 1; i <= 5; i++) priorityHtml += `<span class="star">★</span>`;
			priorityHtml += '</div>';
		}

		li.innerHTML = `
			<div class="item-main">
			  <div class="title-row">
				<span class="title">${escapeHtml(payload.title)}</span>
				<span class="status-badge ${escapeHtml(statusCls)}">${escapeHtml(statusText)}</span>
			  </div>
			  <div class="created-time">${escapeHtml(createdAt)}</div>
			  ${priorityHtml}
			</div>
			<div class="todo-actions">
				<button class="icon-button edit" data-id="${itemId}" title="Edit">✎</button>
				<button class="icon-button delete" data-id="${itemId}" title="Delete">🗑</button>
			</div>
		`;

		return li;
	}

	function updateListItem(li, payload) {
		li.dataset.title = payload.title || '';
		li.dataset.status = payload.status || '';
		li.dataset.priority = payload.priority || '';
		const statusCls = (payload.status || '').toLowerCase().replace(/\s+/g, '-');
		const titleEl = li.querySelector('.title');
		if (titleEl) titleEl.textContent = payload.title;
		const badge = li.querySelector('.status-badge');
		if (badge) {
			badge.textContent = payload.status || 'No status';
			badge.className = 'status-badge ' + escapeHtml(statusCls);
		}
		// update priority stars display
		const priority = Number(payload.priority) || 0;
		const pStars = li.querySelector('.priority-stars');
		if (pStars) {
			let html = '';
			for (let i = 1; i <= 5; i++) {
				html += `<span class="star ${i <= priority ? 'filled' : ''}">★</span>`;
			}
			pStars.innerHTML = html;
		}
		// do not change createdAt on edit
	}

	// Save handler: create new or update existing item
	if (saveBtn) {
		saveBtn.addEventListener('click', function () {
			const title = titleInput ? titleInput.value.trim() : '';
			const status = statusSelect ? statusSelect.value : '';
			const priority = getPriorityFromStars();

			if (!title) {
				if (titleInput) titleInput.focus();
				return;
			}

			// preserve createdAt / ts if editing
			let createdAt = undefined;
			let createdTs = undefined;
			const editId = modal && modal.dataset.editId;
			if (editId) {
				const existing = document.getElementById('todo-list') && document.getElementById('todo-list').querySelector(`li[data-id="${editId}"]`);
				if (existing) {
					createdAt = existing.dataset.createdat || existing.dataset.createdAt;
					createdTs = existing.dataset.ts || existing.dataset.Ts;
				}
			}

			const payload = { title, status, priority, createdAt, createdTs };
			const ev = new CustomEvent('todo:eventCreated', { detail: payload });
			document.dispatchEvent(ev);

			const list = document.getElementById('todo-list');
			if (list) {
				const editId = modal && modal.dataset.editId;
				if (editId) {
					const existing = list.querySelector(`li[data-id="${editId}"]`);
					if (existing) {
						updateListItem(existing, payload);
						delete modal.dataset.editId;
						if (typeof persistList === 'function') persistList();
					}
				} else {
					const li = createListItem(payload);
					list.appendChild(li);
					if (typeof persistList === 'function') persistList();
				}

				// keep list sorted and filtered to current controls
				if (sortSelect) sortList();
				if (filterSelect) filterList();
			}

			if (titleInput) titleInput.value = '';
			if (statusSelect) statusSelect.selectedIndex = 0;
			resetPriorityStars();

			closeModal();
		});
	}

	// Delegated actions: edit / delete
	const listEl = document.getElementById('todo-list');
	if (listEl) {
		// sorting control: when changed, re-order list
		if (sortSelect) {
			sortSelect.addEventListener('change', function () { sortList(); });
		}

		// filtering control: show/hide items by status
		if (filterSelect) {
			filterSelect.addEventListener('change', function () { filterList(); });
		}

		function filterList() {
			const list = document.getElementById('todo-list');
			if (!list) return;
			const mode = (filterSelect && filterSelect.value) || 'All';
			const items = Array.from(list.querySelectorAll('li.todo-item'));
			items.forEach(function (li) {
				const st = (li.dataset.status || 'All');
				if (mode === 'All' || mode === st) {
					li.style.display = '';
				} else {
					li.style.display = 'none';
				}
			});
		}

		function sortList() {
			const list = document.getElementById('todo-list');
			if (!list) return;
			const items = Array.from(list.querySelectorAll('li.todo-item'));
			const mode = (sortSelect && sortSelect.value) || 'time';
			items.sort(function (a, b) {
				if (mode === 'title') {
					const A = (a.dataset.title || '').toLowerCase();
					const B = (b.dataset.title || '').toLowerCase();
					return A.localeCompare(B);
				}
				if (mode === 'rating') {
					const pa = Number(a.dataset.priority) || 0;
					const pb = Number(b.dataset.priority) || 0;
					return pb - pa; // descending
				}
				// default: time (newest first)
				const ta = Number(a.dataset.ts) || 0;
				const tb = Number(b.dataset.ts) || 0;
				return tb - ta;
			});
			// re-append in order
			items.forEach(it => list.appendChild(it));
			// persist ordering
			persistList();
		}

		// persist and load helpers
		function persistList() {
			const list = document.getElementById('todo-list');
			if (!list) return;
			const items = Array.from(list.querySelectorAll('li.todo-item')).map(li => ({
				id: li.dataset.id,
				title: li.dataset.title,
				status: li.dataset.status,
				priority: li.dataset.priority,
				createdAt: li.dataset.createdAt,
				createdTs: li.dataset.ts
			}));
			try {
				localStorage.setItem('todoList', JSON.stringify(items));
			} catch (e) { /* ignore storage errors */ }
		}

		function loadList() {
			const raw = localStorage.getItem('todoList');
			if (!raw) return;
			let items = [];
			try { items = JSON.parse(raw) || []; } catch (e) { items = []; }
			const list = document.getElementById('todo-list');
			if (!list) return;
			items.forEach(it => {
				const li = createListItem({ title: it.title, status: it.status, priority: it.priority, createdAt: it.createdAt, createdTs: it.createdTs }, it.id);
				list.appendChild(li);
			});
			// apply current controls
			if (sortSelect) sortList();
			if (filterSelect) filterList();
		}
		listEl.addEventListener('click', function (ev) {
			const btn = ev.target.closest('.icon-button');
			if (!btn) return;
			const li = btn.closest('li.todo-item');
			if (!li) return;
			const id = btn.dataset.id || li.dataset.id;

			if (btn.classList.contains('delete')) {
				li.remove();
				// persist
				if (typeof persistList === 'function') persistList();
				return;
			}

			if (btn.classList.contains('edit')) {
				// populate modal with existing values and open
				if (titleInput) titleInput.value = li.dataset.title || '';
				if (statusSelect) statusSelect.value = li.dataset.status || (statusSelect.options[0] && statusSelect.options[0].value) || '';
				// set priority stars from dataset
				const p = Number(li.dataset.priority) || 0;
				setPriorityStars(p);
				if (modal) modal.dataset.editId = id;
				openModal();
				return;
			}
		});

		// load saved list on startup
		loadList();
	}
});
