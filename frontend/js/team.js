const API = 'http://localhost:5001/api/teams';
const BARANGAY_API = 'http://localhost:5001/api/barangays';

let isEditing = false;

document.addEventListener('DOMContentLoaded', () => {
    loadBarangaySelect();
    loadTeams();
    document.getElementById('team-search-btn').addEventListener('click', () => loadTeams(document.getElementById('team-search').value.trim()));
    document.getElementById('team-form').addEventListener('submit', saveTeam);
    document.getElementById('cancel-btn').addEventListener('click', resetForm);
});

async function loadBarangaySelect() {
    const res = await fetch(BARANGAY_API);
    const bList = await res.json();
    const select = document.getElementById('barangays');
    bList.forEach(b => { select.innerHTML += `<option value="${b._id}">${b.name} (${b.urgencyLevel} Alert)</option>`; });
}

async function loadTeams(q = '') {
    const url = q ? `${API}?q=${encodeURIComponent(q)}` : API;
    const res = await fetch(url);
    const teams = await res.json();
    const tbody = document.getElementById('team-tbody');
    tbody.innerHTML = '';

    teams.forEach(t => {
        const sectors = t.barangays.length > 0 ? t.barangays.map(b => b.name).join(', ') : '<span>None</span>';
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${t.teamName}</strong></td>
            <td><span style="border: 1px solid #94a3b8; padding:2px 6px; border-radius:4px; font-size:0.8rem;">${t.type}</span></td>
            <td>${t.members.length} Responders</td>
            <td>${sectors}</td>
            <td>
                <button class="btn-secondary btn-action" onclick="editTeam('${t._id}')">Edit</button>
                <button class="btn-danger btn-action" style="background:#ea580c" onclick="recallTeam('${t._id}')">Uassign from Sector/s</button>
                <button class="btn-danger btn-action" onclick="deleteTeam('${t._id}')">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function saveTeam(e) {
    e.preventDefault();
    const selectedOptions = Array.from(document.getElementById('barangays').selectedOptions).map(o => o.value);
    const payload = {
        teamName: document.getElementById('teamName').value.trim(),
        type: document.getElementById('type').value,
        barangayIds: selectedOptions
    };
    const id = document.getElementById('team-id').value;
    const url = isEditing ? `${API}/${id}` : API;
    const method = isEditing ? 'PUT' : 'POST';

    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    resetForm();
    loadTeams();
}

async function editTeam(id) {
    const res = await fetch(`${API}/${id}`);
    const t = await res.json();
    document.getElementById('team-id').value = t._id;
    document.getElementById('teamName').value = t.teamName;
    document.getElementById('type').value = t.type;
    
    const select = document.getElementById('barangays');
    const targetIds = t.barangays.map(b => b._id);
    Array.from(select.options).forEach(opt => opt.selected = targetIds.includes(opt.value));

    isEditing = true;
    document.getElementById('form-title').textContent = "UPDATE: Task Unit/Response Team Details";
    document.getElementById('submit-btn').textContent = "Update";
    document.getElementById('cancel-btn').classList.remove('hidden');
}

async function recallTeam(id) {
    if (confirm('Unassigning this team from the assigned sector?')) {
        await fetch(`${API}/${id}/recall`, { method: 'POST' });
        loadTeams();
    }
}

async function deleteTeam(id) {
    if (confirm('Delete this team?')) {
        await fetch(`${API}/${id}`, { method: 'DELETE' });
        loadTeams();
    }
}

function resetForm() {
    document.getElementById('team-form').reset();
    document.getElementById('team-id').value = '';
    isEditing = false;
    document.getElementById('form-title').textContent = "ADD: New Task Unit/Response Team";
    document.getElementById('submit-btn').textContent = "Add Unit/Team";
    document.getElementById('cancel-btn').classList.add('hidden');
}