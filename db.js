const mysql = require('mysql2/promise');

const settings = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || ''
};
const database = process.env.DB_NAME || 'planify';

if (!/^\w+$/.test(database)) throw new Error('DB_NAME may only contain letters, numbers and underscores');

let pool;

async function init() {
  const setup = await mysql.createConnection(settings);
  await setup.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4`);
  await setup.end();

  pool = mysql.createPool({
    ...settings,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      title       VARCHAR(120) NOT NULL,
      description VARCHAR(1000) NOT NULL DEFAULT '',
      status      ENUM('todo', 'in-progress', 'done') NOT NULL DEFAULT 'todo',
      priority    ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
      due_date    DATE NULL,
      created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4
  `);
}

async function all() {
  const [rows] = await pool.execute('SELECT * FROM tasks ORDER BY id DESC');
  return rows;
}

async function get(id) {
  const [rows] = await pool.execute('SELECT * FROM tasks WHERE id = ?', [id]);
  return rows[0] || null;
}

async function create(task) {
  const [result] = await pool.execute(
    'INSERT INTO tasks (title, description, status, priority, due_date) VALUES (?, ?, ?, ?, ?)',
    [task.title, task.description, task.status, task.priority, task.due_date]
  );
  return get(result.insertId);
}

async function update(id, task) {
  await pool.execute(
    'UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?, due_date = ? WHERE id = ?',
    [task.title, task.description, task.status, task.priority, task.due_date, id]
  );
  return get(id);
}

async function remove(id) {
  const [result] = await pool.execute('DELETE FROM tasks WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { init, all, get, create, update, remove };