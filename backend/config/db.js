const neo4j = require('neo4j-driver');
require('dotenv').config();

let driver;

const connectDB = async () => {
    try {
        // Fallback to local defaults if your .env isn't loaded yet
        const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
        const user = process.env.NEO4J_USER || 'neo4j';
        const password = process.env.NEO4J_PASSWORD || 'password';

        driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
        
        // Verify the connection to the Neo4j instance
        await driver.verifyConnectivity();
        console.log('🚀 Successfully connected to Neo4j Graph Database.');
    } catch (error) {
        console.error('❌ Neo4j connection failure:', error.message);
        process.exit(1);
    }
};

const getDriver = () => {
    if (!driver) {
        throw new Error('Database driver not initialized. Call connectDB() first.');
    }
    return driver;
};

module.exports = { connectDB, getDriver };