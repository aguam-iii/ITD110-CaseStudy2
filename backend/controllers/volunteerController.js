const { getDriver } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const formatVolunteer = (record) => {
    const node = record.get('v').properties;
    const team = record.has('t') ? record.get('t') : null;
    return {
        _id: node.id,
        name: node.name,
        phone: node.phone,
        skills: node.skills || [],
        status: node.status || 'Available',
        team: team ? { _id: team.properties.id, teamName: team.properties.teamName } : null,
        createdAt: node.createdAt,
        updatedAt: node.updatedAt
    };
};

const getVolunteers = async (req, res) => {
    const session = getDriver().session();
    try {
        const { q } = req.query;
        let query = `
            MATCH (v:Volunteer)
            OPTIONAL MATCH (v)-[:MEMBER_OF]->(t:ResponseTeam)
            WITH v, t
        `;

        // Flexible search across name, phone, and skills
        if (q) {
            query += ` WHERE toLower(v.name) CONTAINS toLower($q) OR toLower(v.phone) CONTAINS toLower($q) OR ANY(s IN v.skills WHERE toLower(s) CONTAINS toLower($q)) `;
        }

        query += ` RETURN v, t ORDER BY v.createdAt DESC`;

        const result = await session.run(query, { q });
        res.json(result.records.map(formatVolunteer));
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const getVolunteer = async (req, res) => {
    const session = getDriver().session();
    try {
        const result = await session.run(
            `MATCH (v:Volunteer {id: $id})
             OPTIONAL MATCH (v)-[:MEMBER_OF]->(t:ResponseTeam)
             RETURN v, t`,
            { id: req.params.id }
        );
        if (result.records.length === 0) return res.status(404).json({ message: 'Volunteer not found' });
        res.json(formatVolunteer(result.records[0]));
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const createVolunteer = async (req, res) => {
    const session = getDriver().session();
    try {
        const { name, phone, skills, teamId } = req.body;
        const id = uuidv4();
        const now = new Date().toISOString();
        const skillArray = Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim());

        await session.run(
            `CREATE (v:Volunteer {
                id: $id,
                name: $name,
                phone: $phone,
                skills: $skillArray,
                status: $status,
                createdAt: $now,
                updatedAt: $now
            })`,
            { id, name, phone, skillArray, status: teamId ? 'Assigned' : 'Available', now }
        );

        if (teamId) {
            await session.run(
                `MATCH (v:Volunteer {id: $id}), (t:ResponseTeam {id: $teamId})
                 MERGE (v)-[:MEMBER_OF]->(t)`,
                { id, teamId }
            );
        }

        const result = await session.run(`MATCH (v:Volunteer {id: $id}) OPTIONAL MATCH (v)-[:MEMBER_OF]->(t:ResponseTeam) RETURN v, t`, { id });
        res.status(201).json(formatVolunteer(result.records[0]));
    } catch (error) {
        res.status(400).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const updateVolunteer = async (req, res) => {
    const session = getDriver().session();
    try {
        const { name, phone, skills, teamId } = req.body;
        const now = new Date().toISOString();
        const skillArray = Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim());

        const updateResult = await session.run(
            `MATCH (v:Volunteer {id: $id})
             SET v.name = $name, v.phone = $phone, v.skills = $skillArray, v.status = $status, v.updatedAt = $now
             RETURN v`,
            { id: req.params.id, name, phone, skillArray, status: teamId ? 'Assigned' : 'Available', now }
        );

        if (updateResult.records.length === 0) return res.status(404).json({ message: 'Volunteer not found' });

        await session.run(`MATCH (v:Volunteer {id: $id})-[r:MEMBER_OF]->() DELETE r`, { id: req.params.id });

        if (teamId) {
            await session.run(
                `MATCH (v:Volunteer {id: $id}), (t:ResponseTeam {id: $teamId})
                 MERGE (v)-[:MEMBER_OF]->(t)`,
                { id: req.params.id, teamId }
            );
        }

        const result = await session.run(`MATCH (v:Volunteer {id: $id}) OPTIONAL MATCH (v)-[:MEMBER_OF]->(t:ResponseTeam) RETURN v, t`, { id: req.params.id });
        res.json(formatVolunteer(result.records[0]));
    } catch (error) {
        res.status(400).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const bulkAssignVolunteers = async (req, res) => {
    const session = getDriver().session();
    try {
        const { volunteerIds, teamId } = req.body;
        if (!volunteerIds || volunteerIds.length === 0) return res.status(400).json({ message: 'No volunteers selected' });

        await session.run(
            `UNWIND $volunteerIds AS vId
             MATCH (v:Volunteer {id: vId})
             OPTIONAL MATCH (v)-[r:MEMBER_OF]->() DELETE r
             WITH v
             MATCH (t:ResponseTeam {id: $teamId})
             MERGE (v)-[:MEMBER_OF]->(t)
             SET v.status = 'Assigned'`,
            { volunteerIds, teamId }
        );
        res.json({ message: `Successfully assigned ${volunteerIds.length} volunteers to team.` });
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

const deleteVolunteer = async (req, res) => {
    const session = getDriver().session();
    try {
        const result = await session.run('MATCH (v:Volunteer {id: $id}) DETACH DELETE v RETURN count(v) AS deleted', { id: req.params.id });
        if (result.records[0].get('deleted').toNumber() === 0) return res.status(404).json({ message: 'Volunteer not found' });
        res.json({ message: 'Volunteer profile removed successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.close();
    }
};

module.exports = { getVolunteers, getVolunteer, createVolunteer, updateVolunteer, deleteVolunteer, bulkAssignVolunteers };