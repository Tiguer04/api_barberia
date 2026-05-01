const mysql = require('mysql2');
require('dotenv').config();

// Crear pool de conexiones

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const promisePool = pool.promise();

async function testConnection() {
  
  try {
    
    const [rows] = await promisePool.query('SELECT 1');
    
    console.log('Conexión exitosa a MYSQL');

    return true;

  } catch (error) {
    
    console.log('Error en la ejecución a MYSQL: ', error.message());

    return false;

  }

}

module.exports = {pool: promisePool, testConnection};