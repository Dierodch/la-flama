let currentPage = 1;
let deleteTargetId = null;
let deleteTargetName = null;

document.addEventListener('DOMContentLoaded', () => {
  initLogin();
});

// ── Toast notifications ──────────────────────────────────────────────────────

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const palettes = {
    success: 'bg-green-950 border-green-700/50 text-green-300',
    error:   'bg-red-950 border-red-700/50 text-red-300',
    info:    'bg-carbon-mid border-oro/40 text-oro',
  };

  const icons = {
    success: `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>`,
    error:   `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>`,
    info:    `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 110 20A10 10 0 0112 2z"/></svg>`,
  };

  const toast = document.createElement('div');
  toast.className = `flex items-center gap-3 px-4 py-3 rounded-lg border shadow-2xl text-sm
    transition-all duration-300 ease-out opacity-0 translate-x-4 pointer-events-auto
    ${palettes[type] || palettes.info}`;
  toast.innerHTML = `
    ${icons[type] || icons.info}
    <span class="flex-1">${message}</span>
    <button class="opacity-50 hover:opacity-100 transition-opacity ml-1 text-base leading-none" onclick="this.closest('[data-toast]').remove()" aria-label="Cerrar">×</button>
  `;
  toast.setAttribute('data-toast', '');
  container.appendChild(toast);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      toast.classList.remove('opacity-0', 'translate-x-4');
    });
  });

  const timer = setTimeout(() => dismissToast(toast), 3800);
  toast.addEventListener('mouseenter', () => clearTimeout(timer));
  toast.addEventListener('mouseleave', () => setTimeout(() => dismissToast(toast), 1500));
}

function dismissToast(toast) {
  if (!toast || !toast.parentElement) return;
  toast.classList.add('opacity-0', 'translate-x-4');
  setTimeout(() => toast.remove(), 300);
}

// ── Login ────────────────────────────────────────────────────────────────────

function initLogin() {
  const form = document.getElementById('loginForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('loginPassword').value;
    const errorEl  = document.getElementById('loginError');
    const btn      = document.getElementById('loginBtn');
    const btnText  = document.getElementById('loginBtnText');
    const spinner  = document.getElementById('loginSpinner');

    errorEl.classList.add('hidden');
    btn.disabled = true;
    btnText.textContent = 'Verificando...';
    spinner.classList.remove('hidden');

    try {
      const res  = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();

      if (data.success) {
        document.getElementById('loginOverlay').classList.add('hidden');
        document.getElementById('adminPanel').classList.remove('hidden');
        initAdmin();
      } else {
        errorEl.textContent = data.message || 'Contraseña incorrecta.';
        errorEl.classList.remove('hidden');
        document.getElementById('loginPassword').value = '';
        document.getElementById('loginPassword').focus();
      }
    } catch {
      errorEl.textContent = 'Error de conexión. Intenta de nuevo.';
      errorEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btnText.textContent = 'Ingresar';
      spinner.classList.add('hidden');
    }
  });
}

// ── Admin panel ──────────────────────────────────────────────────────────────

function initAdmin() {
  loadData();

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    document.getElementById('adminPanel').classList.add('hidden');
    document.getElementById('loginOverlay').classList.remove('hidden');
    document.getElementById('loginPassword').value = '';
    currentPage = 1;
  });

  document.getElementById('applyFilters').addEventListener('click', () => {
    currentPage = 1;
    loadData();
  });

  document.getElementById('clearFilters').addEventListener('click', () => {
    document.getElementById('searchInput').value  = '';
    document.getElementById('filterFecha').value  = '';
    document.getElementById('filterEstado').value = '';
    currentPage = 1;
    loadData();
  });

  document.getElementById('searchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { currentPage = 1; loadData(); }
  });

  document.getElementById('prevPage').addEventListener('click', () => {
    if (currentPage > 1) { currentPage--; loadData(); }
  });

  document.getElementById('nextPage').addEventListener('click', () => {
    currentPage++;
    loadData();
  });

  document.getElementById('cancelDelete').addEventListener('click', closeDeleteModal);
  document.getElementById('confirmDelete').addEventListener('click', executeDelete);
}

// ── Data loading ─────────────────────────────────────────────────────────────

async function loadData() {
  const buscar = document.getElementById('searchInput').value.trim();
  const fecha  = document.getElementById('filterFecha').value;
  const estado = document.getElementById('filterEstado').value;

  const params = new URLSearchParams({ page: currentPage });
  if (buscar) params.set('buscar', buscar);
  if (fecha)  params.set('fecha', fecha);
  if (estado) params.set('estado', estado);

  const tbody = document.getElementById('tableBody');
  tbody.innerHTML = `
    <tr>
      <td colspan="7" class="px-5 py-12 text-center">
        <svg class="w-6 h-6 animate-spin text-oro mx-auto" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      </td>
    </tr>`;

  try {
    const res = await fetch(`/api/admin/reservaciones?${params}`);

    if (res.status === 401) {
      document.getElementById('adminPanel').classList.add('hidden');
      document.getElementById('loginOverlay').classList.remove('hidden');
      return;
    }

    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    updateStats(data.stats);
    renderTable(data.reservaciones);
    renderPagination(data.page, data.totalPages, data.total);
  } catch (err) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="px-5 py-12 text-center">
          <p class="text-red-400 text-sm mb-3">Error al cargar los datos</p>
          <button onclick="loadData()" class="text-oro text-xs underline hover:no-underline">Reintentar</button>
        </td>
      </tr>`;
  }
}

// ── Stats ────────────────────────────────────────────────────────────────────

function updateStats(stats) {
  document.getElementById('statTotal').textContent      = stats.total;
  document.getElementById('statPendientes').textContent = stats.pendientes;
  document.getElementById('statConfirmadas').textContent = stats.confirmadas;
  document.getElementById('statPersonas').textContent   = stats.total_personas;
}

// ── Table ────────────────────────────────────────────────────────────────────

function renderTable(reservaciones) {
  const tbody = document.getElementById('tableBody');

  if (!reservaciones.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="px-5 py-16 text-center">
          <svg class="w-10 h-10 text-gray-700 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
          </svg>
          <p class="text-gray-600 text-sm">No se encontraron reservaciones</p>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = reservaciones.map(r => {
    const fecha = new Date(r.fecha + 'T00:00:00').toLocaleDateString('es-MX', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
    const hora        = r.hora.slice(0, 5);
    const badgeClass  = `badge-${r.estado}`;
    const estadoLabel = r.estado.charAt(0).toUpperCase() + r.estado.slice(1);

    return `
      <tr class="border-b border-gray-800/70 hover:bg-white/[0.02] transition-colors group">
        <td class="px-5 py-4 text-gray-600 text-xs">#${r.id}</td>
        <td class="px-5 py-4">
          <p class="text-white font-medium text-sm">${escapeHtml(r.nombre)}</p>
          ${r.notas
            ? `<p class="text-gray-600 text-xs mt-0.5 max-w-[200px] truncate" title="${escapeHtml(r.notas)}">${escapeHtml(r.notas)}</p>`
            : ''}
        </td>
        <td class="px-5 py-4 hidden md:table-cell">
          <p class="text-gray-300 text-sm">${escapeHtml(r.email)}</p>
          <p class="text-gray-500 text-xs mt-0.5">${escapeHtml(r.telefono)}</p>
        </td>
        <td class="px-5 py-4">
          <p class="text-gray-200 text-sm">${fecha}</p>
          <p class="text-gray-500 text-xs mt-0.5">${hora} hrs</p>
        </td>
        <td class="px-5 py-4 hidden sm:table-cell text-gray-300 text-sm">${r.personas}</td>
        <td class="px-5 py-4">
          <div class="relative">
            <select
              class="estado-select text-xs rounded px-2 py-1.5 ${badgeClass} bg-transparent cursor-pointer border-0 focus:ring-0 pr-6 appearance-none"
              data-id="${r.id}"
              data-original="${r.estado}"
              aria-label="Estado de la reservación">
              <option value="pendiente"  ${r.estado === 'pendiente'  ? 'selected' : ''} class="bg-[#111] text-gray-200">Pendiente</option>
              <option value="confirmada" ${r.estado === 'confirmada' ? 'selected' : ''} class="bg-[#111] text-gray-200">Confirmada</option>
              <option value="cancelada"  ${r.estado === 'cancelada'  ? 'selected' : ''} class="bg-[#111] text-gray-200">Cancelada</option>
            </select>
            <svg class="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
          </div>
        </td>
        <td class="px-5 py-4">
          <button
            class="delete-btn text-gray-600 hover:text-red-400 transition-colors p-1.5 rounded hover:bg-red-900/20"
            data-id="${r.id}"
            data-nombre="${escapeHtml(r.nombre)}"
            aria-label="Eliminar reservación">
            <svg class="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.estado-select').forEach(select => {
    select.addEventListener('change', async (e) => {
      await updateEstado(e.target.dataset.id, e.target.value, e.target);
    });
  });

  tbody.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      deleteTargetId   = btn.dataset.id;
      deleteTargetName = btn.dataset.nombre;
      openDeleteModal(deleteTargetName);
    });
  });
}

// ── Estado update ─────────────────────────────────────────────────────────────

async function updateEstado(id, estado, selectEl) {
  const previous = selectEl.dataset.original;

  selectEl.disabled = true;
  selectEl.classList.add('opacity-50');

  try {
    const res  = await fetch(`/api/admin/reservaciones/${id}/estado`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado }),
    });
    const data = await res.json();

    if (!data.success) throw new Error(data.message);

    selectEl.dataset.original = estado;
    selectEl.className = selectEl.className.replace(/badge-\w+/, `badge-${estado}`);

    const labels = { pendiente: 'Pendiente', confirmada: 'Confirmada', cancelada: 'Cancelada' };
    showToast(`Estado actualizado a <strong>${labels[estado]}</strong>`, 'success');
  } catch (err) {
    selectEl.value = previous;
    showToast(`No se pudo actualizar el estado: ${err.message}`, 'error');
  } finally {
    selectEl.disabled = false;
    selectEl.classList.remove('opacity-50');
  }
}

// ── Delete ────────────────────────────────────────────────────────────────────

function openDeleteModal(nombre) {
  document.getElementById('deleteModalName').textContent = nombre;
  const modal = document.getElementById('deleteModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeDeleteModal() {
  const modal = document.getElementById('deleteModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  deleteTargetId   = null;
  deleteTargetName = null;
}

async function executeDelete() {
  if (!deleteTargetId) return;

  const confirmBtn = document.getElementById('confirmDelete');
  confirmBtn.disabled = true;
  confirmBtn.textContent = 'Eliminando...';

  try {
    const res  = await fetch(`/api/admin/reservaciones/${deleteTargetId}`, { method: 'DELETE' });
    const data = await res.json();

    if (!data.success) throw new Error(data.message);

    closeDeleteModal();
    showToast('Reservación eliminada correctamente.', 'success');
    loadData();
  } catch (err) {
    closeDeleteModal();
    showToast(`No se pudo eliminar: ${err.message}`, 'error');
  } finally {
    confirmBtn.disabled = false;
    confirmBtn.textContent = 'Eliminar';
  }
}

// ── Pagination ────────────────────────────────────────────────────────────────

function renderPagination(page, totalPages, total) {
  const container = document.getElementById('pagination');
  const info      = document.getElementById('paginationInfo');
  const prevBtn   = document.getElementById('prevPage');
  const nextBtn   = document.getElementById('nextPage');
  const countEl   = document.getElementById('resultCount');

  countEl.textContent = `${total} ${total === 1 ? 'resultado' : 'resultados'}`;

  if (totalPages <= 1) {
    container.classList.add('hidden');
    return;
  }

  container.classList.remove('hidden');
  info.textContent  = `Página ${page} de ${totalPages}`;
  prevBtn.disabled  = page <= 1;
  nextBtn.disabled  = page >= totalPages;
}

// ── Utils ─────────────────────────────────────────────────────────────────────

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#039;');
}
