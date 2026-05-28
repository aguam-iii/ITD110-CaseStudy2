const API = 'http://localhost:5001/api/volunteers';
const TEAMS_API = 'http://localhost:5001/api/teams';

let isEditing = false;

document.addEventListener('DOMContentLoaded', () => {
    loadTeamsDropdowns();
    loadVolunteers();
    
    document.getElementById('volunteer-form').addEventListener('submit', saveForm);
    document.getElementById('cancel-btn').addEventListener('click', resetForm);
    document.getElementById('btn-search').addEventListener('click', () => loadVolunteers(document.getElementById('search-skill').value.trim()));
    document.getElementById('select-all-volunteers').addEventListener('change', toggleAllChecks);
    document.getElementById('btn-bulk-deploy').addEventListener('click', executeBulkDeploy);
});

async function loadTeamsDropdowns() {
    const res = await fetch(TEAMS_API);
    const teams = await res.json();
    const select = document.getElementById('team-select');
    const bulkSelect = document.getElementById('bulk-team-select');
    
    teams.forEach(t => {
        const opt = `<option value="${t._id}">${t.teamName} (${t.type})</option>`;
        select.innerHTML += opt;
        bulkSelect.innerHTML += opt;
    });
}

async function loadVolunteers(q = '') {
    const url = q ? `${API}?q=${encodeURIComponent(q)}` : API;
    const res = await fetch(url);
    const vList = await res.json();
    const tbody = document.getElementById('volunteer-tbody');
    tbody.innerHTML = '';

    vList.forEach(v => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><input type="checkbox" class="vol-check" value="${v._id}" onchange="checkBulkState()"></td>
            <td><strong>${v.name}</strong></td>
            <td>${v.phone}</td>
            <td>${v.skills.map(s => `<span style="background:#e2e8f0; padding:2px 6px; font-size:0.75rem; border-radius:4px; margin-right:4px;">${s}</span>`).join('')}</td>
            <td style="color:${v.status==='Available'?'#16a34a':'#ea580c'}; font-weight:bold;">${v.status}</td>
            <td>${v.team ? v.team.teamName : '<span style="color:#94a3b8">Standby</span>'}</td>
            <td>
                <button class="btn-secondary btn-action" onclick="editVol('${v._id}')">Edit</button>
                <button class="btn-danger btn-action" onclick="deleteVol('${v._id}')">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
    checkBulkState();
}

async function saveForm(e) {
    e.preventDefault();
    const payload = {
        name: document.getElementById('name').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        skills: document.getElementById('skills').value.trim(),
        teamId: document.getElementById('team-select').value
    };
    const id = document.getElementById('volunteer-id').value;
    const url = isEditing ? `${API}/${id}` : API;
    const method = isEditing ? 'PUT' : 'POST';

    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    resetForm();
    loadVolunteers();
}

async function editVol(id) {
    const res = await fetch(`${API}/${id}`);
    const v = await res.json();
    document.getElementById('volunteer-id').value = v._id;
    document.getElementById('name').value = v.name;
    document.getElementById('phone').value = v.phone;
    document.getElementById('skills').value = v.skills.join(', ');
    document.getElementById('team-select').value = v.team ? v.team._id : '';
    
    isEditing = true;
    document.getElementById('form-title').textContent = "UPDATE: Volunteer Details";
    document.getElementById('submit-btn').textContent = "Update";
    document.getElementById('cancel-btn').classList.remove('hidden');
}

async function deleteVol(id) {
    if (confirm('Delete this entry?')) {
        await fetch(`${API}/${id}`, { method: 'DELETE' });
        loadVolunteers();
    }
}

function toggleAllChecks(e) {
    document.querySelectorAll('.vol-check').forEach(c => c.checked = e.target.checked);
    checkBulkState();
}

function checkBulkState() {
    const checked = document.querySelectorAll('.vol-check:checked');
    const box = document.getElementById('bulk-controls');
    if (checked.length > 0) box.classList.remove('hidden');
    else box.classList.add('hidden');
}

async function executeBulkDeploy() {
    const checked = document.querySelectorAll('.vol-check:checked');
    const volunteerIds = Array.from(checked).map(c => c.value);
    const teamId = document.getElementById('bulk-team-select').value;
    
    if(!teamId) return alert('Select target response unit deployment channel');

    await fetch(`${API}/bulk-assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ volunteerIds, teamId })
    });
    
    document.getElementById('select-all-volunteers').checked = false;
    loadVolunteers();
}

function resetForm() {
    document.getElementById('volunteer-form').reset();
    document.getElementById('volunteer-id').value = '';
    isEditing = false;
    document.getElementById('form-title').textContent = "ADD: New Volunteer Responder";
    document.getElementById('submit-btn').textContent = "Add Volunteer";
    document.getElementById('cancel-btn').classList.add('hidden');
}