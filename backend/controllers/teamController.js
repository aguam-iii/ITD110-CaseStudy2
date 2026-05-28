const { getDriver } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const formatTeam = (record) => {
    const node = record.get('t').properties;
    const members = record.has('members') ? record.get('members') : [];
    const assignments = record.has('barangays') ? record.get('barangays') : [];
    return {
        _id: node.id,
        teamName: node.teamName,
        type: node.type,
        members: members.filter(m => m != null).map(m => ({ _id: m.properties.id, name: m.properties.name })),
        barangays: assignments.filter(b => b != null).map(b => ({ _id: b.properties.id, name: b.properties.name })),
        createdAt: node.createdAt
    };
};

const getTeams = async (req, res) => {
    const session = getDriver().session();
    try {
        const { q } = req.query;
        let query = `MATCH (t:ResponseTeam)
             OPTIONAL MATCH (v:Volunteer)-[:MEMBER_OF]->(t)
             OPTIONAL MATCH (t)-[:DEPLOYED_TO]->(b:Barangay)
             WITH t, collect(DISTINCT v) AS members, collect(DISTINCT b) AS barangays`;

        if (q) {
            query += ` WHERE toLower(t.teamName) CONTAINS toLower($q) OR toLower(t.type) CONTAINS toLower($q)`;
        }

        query += ` RETURN t, members, barangays ORDER BY t.teamName ASC`;

        const result = await session.run(query, { q });
        res.json(result.records.map(formatTeam));
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const getTeam = async (req, res) => {
    const session = getDriver().session();
    try {
        const result = await session.run(
            `MATCH (t:ResponseTeam {id: $id})
             OPTIONAL MATCH (v:Volunteer)-[:MEMBER_OF]->(t)
             OPTIONAL MATCH (t)-[:DEPLOYED_TO]->(b:Barangay)
             WITH t, collect(DISTINCT v) AS members, collect(DISTINCT b) AS barangays
             RETURN t, members, barangays`,
            { id: req.params.id }
        );
        if (result.records.length === 0) return res.status(404).json({ message: 'Team not found' });
        res.json(formatTeam(result.records[0]));
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const createTeam = async (req, res) => {
    const session = getDriver().session();
    try {
        const { teamName, type, barangayIds } = req.body;
        const id = uuidv4();
        const now = new Date().toISOString();

        await session.run(
            `CREATE (t:ResponseTeam { id: $id, teamName: $teamName, type: $type, createdAt: $now })`,
            { id, teamName, type, now }
        );

        if (barangayIds && barangayIds.length > 0) {
            await session.run(
                `MATCH (t:ResponseTeam {id: $id})
                 UNWIND $barangayIds AS bId
                 MATCH (b:Barangay {id: bId})
                 MERGE (t)-[:DEPLOYED_TO]->(b)`,
                { id, barangayIds }
            );
        }
        res.status(201).json({ id, teamName, type });
    } catch (error) {
        res.status(400).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const updateTeam = async (req, res) => {
    const session = getDriver().session();
    try {
        const { teamName, type, barangayIds } = req.body;

        const updateResult = await session.run(
            `MATCH (t:ResponseTeam {id: $id})
             SET t.teamName = $teamName, t.type = $type
             RETURN t`,
            { id: req.params.id, teamName, type }
        );
        if (updateResult.records.length === 0) return res.status(404).json({ message: 'Team not found' });

        await session.run(`MATCH (t:ResponseTeam {id: $id})-[r:DEPLOYED_TO]->() DELETE r`, { id: req.params.id });

        if (barangayIds && barangayIds.length > 0) {
            await session.run(
                `MATCH (t:ResponseTeam {id: $id})
                 UNWIND $barangayIds AS bId
                 MATCH (b:Barangay {id: bId})
                 MERGE (t)-[:DEPLOYED_TO]->(b)`,
                { id: req.params.id, barangayIds }
            );
        }
        res.json({ message: 'Team updated successfully' });
    } catch (error) {
        res.status(400).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const recallTeam = async (req, res) => {
    const session = getDriver().session();
    try {
        await session.run(`MATCH (t:ResponseTeam {id: $id})-[r:DEPLOYED_TO]->() DELETE r`, { id: req.params.id });
        res.json({ message: 'Team stood down and recalled to base quarters.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const deleteTeam = async (req, res) => {
    const session = getDriver().session();
    try {
        await session.run(`MATCH (v:Volunteer)-[r:MEMBER_OF]->(t:ResponseTeam {id: $id}) SET v.status = 'Available' `, { id: req.params.id });
        const result = await session.run('MATCH (t:ResponseTeam {id: $id}) DETACH DELETE t RETURN count(t) AS deleted', { id: req.params.id });
        if (result.records[0].get('deleted').toNumber() === 0) return res.status(404).json({ message: 'Team not found' });
        res.json({ message: 'Team dissolved successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

module.exports = { getTeams, getTeam, createTeam, updateTeam, deleteTeam, recallTeam };