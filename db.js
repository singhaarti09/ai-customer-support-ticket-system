const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'csts_backend_practice',
    password: 'root',
    port: 5432,
});

module.exports = pool;