const { getDriver } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const formatBarangay = (record) => {
    const node = record.get('b').properties;
    const teams = record.has('teams') ? record.get('teams') : [];
    return {
        _id: node.id,
        name: node.name,
        currentIncident: node.currentIncident || 'None',
        urgencyLevel: node.urgencyLevel || 'Low',
        deployedTeams: teams.filter(t => t != null).map(t => ({ _id: t.properties.id, teamName: t.properties.teamName, type: t.properties.type })),
        createdAt: node.createdAt
    };
};

const getBarangays = async (req, res) => {
    const session = getDriver().session();
    try {
        const { q } = req.query;
        let query = `MATCH (b:Barangay)
             OPTIONAL MATCH (t:ResponseTeam)-[:DEPLOYED_TO]->(b)
             WITH b, collect(DISTINCT t) AS teams`;

        if (q) {
            query += ` WHERE toLower(b.name) CONTAINS toLower($q) OR toLower(b.currentIncident) CONTAINS toLower($q)`;
        }

        query += ` RETURN b, teams ORDER BY b.urgencyLevel DESC, b.name ASC`;

        const result = await session.run(query, { q });
        res.json(result.records.map(formatBarangay));
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const getBarangay = async (req, res) => {
    const session = getDriver().session();
    try {
        const result = await session.run(
            `MATCH (b:Barangay {id: $id})
             OPTIONAL MATCH (t:ResponseTeam)-[:DEPLOYED_TO]->(b)
             WITH b, collect(DISTINCT t) AS teams
             RETURN b, teams`,
            { id: req.params.id }
        );
        if (result.records.length === 0) return res.status(404).json({ message: 'Barangay data profile not found' });
        res.json(formatBarangay(result.records[0]));
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const createBarangay = async (req, res) => {
    const session = getDriver().session();
    try {
        const { name, currentIncident, urgencyLevel } = req.body;
        const id = uuidv4();
        const now = new Date().toISOString();

        await session.run(
            `CREATE (b:Barangay {
                id: $id,
                name: $name,
                currentIncident: $currentIncident,
                urgencyLevel: $urgencyLevel,
                createdAt: $now
            })`,
            { id, name, currentIncident: currentIncident || 'None', urgencyLevel: urgencyLevel || 'Low', now }
        );
        res.status(201).json({ id, name, currentIncident, urgencyLevel });
    } catch (error) {
        res.status(400).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const updateBarangay = async (req, res) => {
    const session = getDriver().session();
    try {
        const { name, currentIncident, urgencyLevel } = req.body;

        const result = await session.run(
            `MATCH (b:Barangay {id: $id})
             SET b.name = $name, b.currentIncident = $currentIncident, b.urgencyLevel = $urgencyLevel
             RETURN b`,
            { id: req.params.id, name, currentIncident, urgencyLevel }
        );
        if (result.records.length === 0) return res.status(404).json({ message: 'Barangay not found' });
        res.json({ message: 'Barangay indicators verified and modified' });
    } catch (error) {
        res.status(400).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const deleteBarangay = async (req, res) => {
    const session = getDriver().session();
    try {
        const result = await session.run('MATCH (b:Barangay {id: $id}) DETACH DELETE b RETURN count(b) AS deleted', { id: req.params.id });
        if (result.records[0].get('deleted').toNumber() === 0) return res.status(404).json({ message: 'Barangay not found' });
        res.json({ message: 'Geographic entity removed from incident log tracker.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

module.exports = { getBarangays, getBarangay, createBarangay, updateBarangay, deleteBarangay };