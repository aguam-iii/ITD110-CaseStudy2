const API = 'http://localhost:5001/api/barangays';

let isEditing = false;

document.addEventListener('DOMContentLoaded', () => {
    loadBarangays();
    document.getElementById('barangay-form').addEventListener('submit', saveBarangay);
    document.getElementById('cancel-btn').addEventListener('click', resetForm);
    document.getElementById('barangay-search-btn').addEventListener('click', () => loadBarangays(document.getElementById('barangay-search').value.trim()));
});

async function loadBarangays(q = '') {
    const url = q ? `${API}?q=${encodeURIComponent(q)}` : API;
    const res = await fetch(url);
    const bList = await res.json();
    const tbody = document.getElementById('barangay-tbody');
    tbody.innerHTML = '';

    bList.forEach(b => {
        let alertColor = '#16a34a';
        if(b.urgencyLevel==='Medium') alertColor = '#d97706';
        if(b.urgencyLevel==='High') alertColor = '#dc2626';

        const units = b.deployedTeams.length > 0 ? b.deployedTeams.map(t => `🚒 <strong>${t.teamName}</strong> [${t.type}]`).join('<br>') : '<span style="font-style:italic;">No units assigned</span>';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${b.name}</strong></td>
            <td>${b.currentIncident}</td>
            <td><span style="color:${alertColor}; font-weight:bold; text-transform:uppercase;">● ${b.urgencyLevel}</span></td>
            <td style="font-size:0.9rem;">${units}</td>
            <td>
                <button class="btn-secondary btn-action" onclick="editBarangay('${b._id}')">Update Entry</button>
                <button class="btn-danger btn-action" onclick="deleteBarangay('${b._id}')">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function saveBarangay(e) {
    e.preventDefault();
    const payload = {
        name: document.getElementById('name').value.trim(),
        currentIncident: document.getElementById('currentIncident').value.trim() || 'None',
        urgencyLevel: document.getElementById('urgencyLevel').value
    };
    const id = document.getElementById('barangay-id').value;
    const url = isEditing ? `${API}/${id}` : API;
    const method = isEditing ? 'PUT' : 'POST';

    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    resetForm();
    loadBarangays();
}

async function editBarangay(id) {
    const res = await fetch(`${API}/${id}`);
    const b = await res.json();
    document.getElementById('barangay-id').value = b._id;
    document.getElementById('name').value = b.name;
    document.getElementById('currentIncident').value = b.currentIncident;
    document.getElementById('urgencyLevel').value = b.urgencyLevel;

    isEditing = true;
    document.getElementById('form-title').textContent = "UPDATE: Barangay/Sector Details";
    document.getElementById('submit-btn').textContent = "Update";
    document.getElementById('cancel-btn').classList.remove('hidden');
}

async function deleteBarangay(id) {
    if (confirm('Delete this barangay/sector?')) {
        await fetch(`${API}/${id}`, { method: 'DELETE' });
        loadBarangays();
    }
}

function resetForm() {
    document.getElementById('barangay-form').reset();
    document.getElementById('barangay-id').value = '';
    isEditing = false;
    document.getElementById('form-title').textContent = "ADD: Barangay/Sector";
    document.getElementById('submit-btn').textContent = "Add Sector";
    document.getElementById('cancel-btn').classList.add('hidden');
}