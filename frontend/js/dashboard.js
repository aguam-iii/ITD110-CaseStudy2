document.addEventListener('DOMContentLoaded', () => {
    fetchMetrics();
    renderGraph();
    document.getElementById('btn-backup').addEventListener('click', () => {
        window.location.href = 'http://localhost:5001/api/analytics/backup/download';
    });
});

async function fetchMetrics() {
    try {
        const res = await fetch('http://localhost:5001/api/analytics/metrics');
        const data = await res.json();
        document.getElementById('m-total-vol').textContent = data.totalVolunteers;
        document.getElementById('m-avail-vol').textContent = data.availableVolunteers;
        document.getElementById('m-total-teams').textContent = data.totalTeams;
        document.getElementById('m-crit-bar').textContent = data.criticalBarangays;
    } catch (e) { console.error("Error reading log metrics", e); }
}

async function renderGraph() {
    try {
        const res = await fetch('http://localhost:5001/api/analytics/network-map');
        const graphData = await res.json();
        
        const container = document.getElementById('network-canvas');
        const data = { nodes: new vis.DataSet(graphData.nodes), edges: new vis.DataSet(graphData.edges) };
        const options = {
            nodes: { shape: 'box', margin: 10, font: { color: '#ffffff', size: 12, face: 'Courier' } },
            edges: { arrows: 'to', color: '#94a3b8', font: { size: 10, align: 'top' } },
            physics: { barnesHut: { gravitationalConstant: -3000, centralGravity: 0.3, springLength: 95 } }
        };
        new vis.Network(container, data, options);
    } catch (e) { console.error("Error loading visual matrix map", e); }
}