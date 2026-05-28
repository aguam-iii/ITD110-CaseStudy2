const { getDriver } = require('../config/db');

// Fetches metric calculations for the layout summary metrics cards
const getDashboardMetrics = async (req, res) => {
    const session = getDriver().session();
    try {
        const result = await session.run(`
            OPTIONAL MATCH (v:Volunteer) WITH count(v) as totalVolunteers
            OPTIONAL MATCH (v2:Volunteer {status: 'Available'}) WITH totalVolunteers, count(v2) as availVolunteers
            OPTIONAL MATCH (t:ResponseTeam) WITH totalVolunteers, availVolunteers, count(t) as totalTeams
            OPTIONAL MATCH (b:Barangay) WHERE b.urgencyLevel IN ['High', 'Medium'] WITH totalVolunteers, availVolunteers, totalTeams, count(b) as criticalBarangays
            RETURN totalVolunteers, availVolunteers, totalTeams, criticalBarangays
        `);
        
        const record = result.records[0];
        res.json({
            totalVolunteers: record.get('totalVolunteers').toNumber(),
            availableVolunteers: record.get('availVolunteers').toNumber(),
            totalTeams: record.get('totalTeams').toNumber(),
            criticalBarangays: record.get('criticalBarangays').toNumber()
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

// Generates the structure targeted by Vis.js/Cytoscape engines
const getNetworkGraph = async (req, res) => {
    const session = getDriver().session();
    try {
        const nodeResult = await session.run(`
            MATCH (n) 
            RETURN id(n) as systemId, n.id as uuid, labels(n)[0] as label, n.name as name, n.teamName as teamName, n.urgencyLevel as urgency, n.status as status
        `);
        const edgeResult = await session.run(`
            MATCH (n)-[r]->(m) 
            RETURN id(n) as source, id(m) as target, type(r) as relType
        `);

        const nodes = nodeResult.records.map(rec => {
            const labelType = rec.get('label');
            let displayName = rec.get('name') || rec.get('teamName') || 'Unnamed';
            let color = '#7f8c8d';
            
            if (labelType === 'Volunteer') color = rec.get('status') === 'Available' ? '#2ecc71' : '#e67e22';
            if (labelType === 'ResponseTeam') color = '#3498db';
            if (labelType === 'Barangay') color = rec.get('urgency') === 'High' ? '#e74c3c' : (rec.get('urgency') === 'Medium' ? '#f1c40f' : '#2c3e50');

            return { id: rec.get('systemId').toNumber(), label: `${labelType}\n(${displayName})`, color: color };
        });

        const edges = edgeResult.records.map(rec => ({
            from: rec.get('source').toNumber(),
            to: rec.get('target').toNumber(),
            label: rec.get('relType')
        }));

        res.json({ nodes, edges });
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

// Runs schema extractions to deliver downloadable standard backup payloads
const downloadBackup = async (req, res) => {
    const session = getDriver().session();
    try {
        const nodesFetch = await session.run('MATCH (n) RETURN n, labels(n)[0] as type');
        const edgesFetch = await session.run('MATCH (n)-[r]->(m) RETURN n.id as source, m.id as target, type(r) as type, properties(r) as props');

        const nodes = nodesFetch.records.map(r => ({
            labels: [r.get('type')],
            properties: r.get('n').properties
        }));

        const relationships = edgesFetch.records.map(r => ({
            sourceId: r.get('source'),
            targetId: r.get('target'),
            type: r.get('type'),
            properties: r.get('props')
        }));

        res.setHeader('Content-disposition', 'attachment; filename=drrm_graph_backup.json');
        res.setHeader('Content-Type', 'application/json');
        res.json({ exportedAt: new Date().toISOString(), nodes, relationships });
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

module.exports = { getDashboardMetrics, getNetworkGraph, downloadBackup };