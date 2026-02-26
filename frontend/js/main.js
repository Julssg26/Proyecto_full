// FILE: frontend/js/main.js
document.addEventListener('DOMContentLoaded', async () => {
  // Auth guard
  if (!getToken()) { window.location.href = 'login.html'; return; }

  const user = getUser();
  if (user) {
    document.getElementById('userInfo').textContent = `${user.name} (${user.role})`;
  }

  // ─── Logout ───
  document.getElementById('btnLogout').addEventListener('click', () => {
    removeToken();
    window.location.href = 'login.html';
  });

  // ─── Alert helper ───
  function showAlert(msg, type = 'success', containerId = 'alertEquip') {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.textContent = msg;
    el.className = `alert alert-${type}`;
    setTimeout(() => { el.className = 'alert alert-hidden'; }, 4000);
  }

  // ─── Badge helpers ───
  function badgeEquip(status) {
    const map = { active: 'badge-active', maintenance: 'badge-maintenance', inactive: 'badge-inactive' };
    return `<span class="badge ${map[status] || ''}">${status}</span>`;
  }
  function badgeMaint(status) {
    const map = { pending: 'badge-pending', in_progress: 'badge-in_progress', completed: 'badge-completed' };
    return `<span class="badge ${map[status] || ''}">${status.replace('_',' ')}</span>`;
  }

  // ══════════════════════════════════════
  //   EQUIPMENT
  // ══════════════════════════════════════
  let equipmentData = [];

  async function loadEquipment() {
    try {
      equipmentData = await equipment.list();
      renderEquipmentTable(equipmentData);
      updateStats(equipmentData);
      populateEquipmentSelector(equipmentData);
    } catch (err) {
      showAlert('Error loading equipment: ' + err.message, 'error', 'alertEquip');
    }
  }

  function updateStats(data) {
    document.getElementById('statTotal').textContent    = data.length;
    document.getElementById('statActive').textContent   = data.filter(e => e.status === 'active').length;
    document.getElementById('statMaint').textContent    = data.filter(e => e.status === 'maintenance').length;
    document.getElementById('statInactive').textContent = data.filter(e => e.status === 'inactive').length;
  }

  function renderEquipmentTable(data) {
    const tbody = document.getElementById('equipmentBody');
    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No equipment found</td></tr>';
      return;
    }
    tbody.innerHTML = data.map(eq => `
      <tr>
        <td>${eq.id}</td>
        <td><strong>${eq.code}</strong></td>
        <td>${eq.type}</td>
        <td>${eq.model}</td>
        <td>${eq.area || '—'}</td>
        <td>${badgeEquip(eq.status)}</td>
        <td>${parseFloat(eq.hours_used).toFixed(1)}</td>
        <td>
          <button class="btn btn-warning btn-sm" onclick="openEditEquip(${eq.id})">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteEquip(${eq.id})">Delete</button>
        </td>
      </tr>`).join('');
  }

  function populateEquipmentSelector(data) {
    const sel = document.getElementById('mEquipmentId');
    const old = document.getElementById('editMEquipmentId');
    const opts = data.map(e => `<option value="${e.id}">${e.code} - ${e.type}</option>`).join('');
    sel.innerHTML  = '<option value="">-- Select Equipment --</option>' + opts;
    old.innerHTML  = '<option value="">-- Select Equipment --</option>' + opts;
  }

  // ── Create Equipment ──
  document.getElementById('equipForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      code:      document.getElementById('eCode').value.trim(),
      type:      document.getElementById('eType').value.trim(),
      model:     document.getElementById('eModel').value.trim(),
      area:      document.getElementById('eArea').value.trim(),
      status:    document.getElementById('eStatus').value,
      hours_used: document.getElementById('eHours').value || 0,
    };
    try {
      await equipment.create(body);
      showAlert('Equipment created successfully!', 'success', 'alertEquip');
      document.getElementById('equipForm').reset();
      await loadEquipment();
    } catch (err) {
      const d = err.details ? ' ' + err.details.join(', ') : '';
      showAlert((err.message || 'Error') + d, 'error', 'alertEquip');
    }
  });

  // ── Edit Equipment ──
  window.openEditEquip = async (id) => {
    try {
      const eq = await equipment.get(id);
      document.getElementById('editEId').value     = eq.id;
      document.getElementById('editECode').value   = eq.code;
      document.getElementById('editEType').value   = eq.type;
      document.getElementById('editEModel').value  = eq.model;
      document.getElementById('editEArea').value   = eq.area || '';
      document.getElementById('editEStatus').value = eq.status;
      document.getElementById('editEHours').value  = eq.hours_used;
      document.getElementById('modalEquip').classList.remove('hidden');
    } catch (err) {
      showAlert('Error loading equipment: ' + err.message, 'error', 'alertEquip');
    }
  };

  document.getElementById('editEquipForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id   = document.getElementById('editEId').value;
    const body = {
      code:      document.getElementById('editECode').value.trim(),
      type:      document.getElementById('editEType').value.trim(),
      model:     document.getElementById('editEModel').value.trim(),
      area:      document.getElementById('editEArea').value.trim(),
      status:    document.getElementById('editEStatus').value,
      hours_used: document.getElementById('editEHours').value || 0,
    };
    try {
      await equipment.update(id, body);
      closeModal('modalEquip');
      showAlert('Equipment updated!', 'success', 'alertEquip');
      await loadEquipment();
    } catch (err) {
      showAlert(err.message || 'Update failed', 'error', 'alertEquip');
    }
  });

  // ── Delete Equipment ──
  window.deleteEquip = async (id) => {
    if (!confirm('Delete this equipment? Related maintenance will also be deleted.')) return;
    try {
      await equipment.remove(id);
      showAlert('Equipment deleted.', 'success', 'alertEquip');
      await loadEquipment();
      await loadMaintenance();
    } catch (err) {
      showAlert(err.message || 'Delete failed', 'error', 'alertEquip');
    }
  };

  // ══════════════════════════════════════
  //   MAINTENANCE
  // ══════════════════════════════════════

  async function loadMaintenance(filterEqId = null) {
    try {
      const data = await maintenance.list(filterEqId);
      renderMaintenanceTable(data);
    } catch (err) {
      showAlert('Error loading maintenance: ' + err.message, 'error', 'alertMaint');
    }
  }

  function renderMaintenanceTable(data) {
    const tbody = document.getElementById('maintBody');
    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No maintenance records found</td></tr>';
      return;
    }
    tbody.innerHTML = data.map(m => `
      <tr>
        <td>${m.id}</td>
        <td><strong>${m.equipment_code}</strong></td>
        <td>${m.description.length > 40 ? m.description.slice(0,40)+'…' : m.description}</td>
        <td>${m.date ? m.date.slice(0,10) : '—'}</td>
        <td>${badgeMaint(m.status)}</td>
        <td>$${parseFloat(m.cost || 0).toFixed(2)}</td>
        <td>
          <button class="btn btn-warning btn-sm" onclick="openEditMaint(${m.id})">Edit</button>
          <button class="btn btn-danger btn-sm"  onclick="deleteMaint(${m.id})">Delete</button>
        </td>
      </tr>`).join('');
  }

  // ── Filter maintenance ──
  document.getElementById('btnFilterMaint').addEventListener('click', async () => {
    const eqId = document.getElementById('filterEquipId').value;
    await loadMaintenance(eqId || null);
  });
  document.getElementById('btnClearFilter').addEventListener('click', async () => {
    document.getElementById('filterEquipId').value = '';
    await loadMaintenance();
  });

  // ── Create Maintenance ──
  document.getElementById('maintForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      equipment_id: document.getElementById('mEquipmentId').value,
      description:  document.getElementById('mDescription').value.trim(),
      date:         document.getElementById('mDate').value,
      status:       document.getElementById('mStatus').value,
      cost:         document.getElementById('mCost').value || 0,
    };
    try {
      await maintenance.create(body);
      showAlert('Maintenance record created!', 'success', 'alertMaint');
      document.getElementById('maintForm').reset();
      await loadMaintenance();
    } catch (err) {
      const d = err.details ? ' ' + err.details.join(', ') : '';
      showAlert((err.message || 'Error') + d, 'error', 'alertMaint');
    }
  });

  // ── Edit Maintenance ──
  window.openEditMaint = async (id) => {
    try {
      const m = await maintenance.get(id);
      document.getElementById('editMId').value          = m.id;
      document.getElementById('editMEquipmentId').value = m.equipment_id;
      document.getElementById('editMDescription').value = m.description;
      document.getElementById('editMDate').value        = m.date ? m.date.slice(0,10) : '';
      document.getElementById('editMStatus').value      = m.status;
      document.getElementById('editMCost').value        = m.cost;
      document.getElementById('modalMaint').classList.remove('hidden');
    } catch (err) {
      showAlert('Error: ' + err.message, 'error', 'alertMaint');
    }
  };

  document.getElementById('editMaintForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id   = document.getElementById('editMId').value;
    const body = {
      equipment_id: document.getElementById('editMEquipmentId').value,
      description:  document.getElementById('editMDescription').value.trim(),
      date:         document.getElementById('editMDate').value,
      status:       document.getElementById('editMStatus').value,
      cost:         document.getElementById('editMCost').value || 0,
    };
    try {
      await maintenance.update(id, body);
      closeModal('modalMaint');
      showAlert('Maintenance updated!', 'success', 'alertMaint');
      await loadMaintenance();
    } catch (err) {
      showAlert(err.message || 'Update failed', 'error', 'alertMaint');
    }
  });

  // ── Delete Maintenance ──
  window.deleteMaint = async (id) => {
    if (!confirm('Delete this maintenance record?')) return;
    try {
      await maintenance.remove(id);
      showAlert('Maintenance deleted.', 'success', 'alertMaint');
      await loadMaintenance();
    } catch (err) {
      showAlert(err.message || 'Delete failed', 'error', 'alertMaint');
    }
  };

  // ── Modal helpers ──
  window.closeModal = (id) => {
    document.getElementById(id).classList.add('hidden');
  };

  // ─── Initial load ───
  await loadEquipment();
  await loadMaintenance();
});
