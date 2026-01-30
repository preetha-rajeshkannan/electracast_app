require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function main() {
    // 1. Load Config
    const config = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD,
        multipleStatements: true // Required to run the full script
    };

    if (!config.password && config.password !== '') {
        console.warn("WARNING: DB_PASSWORD is not set in .env. Attempting to connect without a password...");
    }

    console.log(`Connecting to MySQL at ${config.host} as ${config.user}...`);

    let connection;
    try {
        connection = await mysql.createConnection(config);
        console.log('Connected to MySQL server.');
    } catch (err) {
        console.error('❌ Connection failed:', err.message);
        console.log('👉 Please check your .env file. Ensure DB_USER and DB_PASSWORD are correct.');
        process.exit(1);
    }

    try {
        // 2. Read SQL File
        const sqlPath = path.join(__dirname, 'create_db.sql');
        console.log(`Reading SQL script from: ${sqlPath}`);
        const sql = fs.readFileSync(sqlPath, 'utf8');

        // 3. Execute
        console.log('Executing database creation script...');
        await connection.query(sql);
        console.log('✅ Database electracast_db created and tables set up successfully!');

    } catch (err) {
        console.error('❌ Failed to execute SQL script:', err.message);
    } finally {
        if (connection) await connection.end();
    }
}

main();
