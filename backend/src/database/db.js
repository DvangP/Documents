const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { logger } = require('../utils/logger');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/dashboard.db');

let db = null;

async function getDatabase() {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const database = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        logger.error('Database connection error:', err);
        reject(err);
      } else {
        db = database;
        db.configure('busyTimeout', 5000);
        logger.info(`Connected to database at ${DB_PATH}`);
        resolve(db);
      }
    });
  });
}

async function initializeDatabase() {
  const database = await getDatabase();

  return new Promise((resolve, reject) => {
    database.serialize(() => {
      // Users table
      database.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT DEFAULT 'user',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) logger.error('Error creating users table:', err);
      });

      // Notes table
      database.run(`
        CREATE TABLE IF NOT EXISTS notes (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          content TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) logger.error('Error creating notes table:', err);
      });

      // Todos table
      database.run(`
        CREATE TABLE IF NOT EXISTS todos (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT,
          completed INTEGER DEFAULT 0,
          priority TEXT DEFAULT 'medium',
          due_date TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) logger.error('Error creating todos table:', err);
      });

      // Calendar events table
      database.run(`
        CREATE TABLE IF NOT EXISTS calendar_events (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT,
          date TEXT NOT NULL,
          time TEXT,
          duration_minutes INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) logger.error('Error creating calendar_events table:', err);
      });

      // Health logs table
      database.run(`
        CREATE TABLE IF NOT EXISTS health_logs (
          id TEXT PRIMARY KEY,
          uptime_seconds INTEGER,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) logger.error('Error creating health_logs table:', err);
        else {
          logger.info('Database tables initialized successfully');
          resolve();
        }
      });
    });
  });
}

function query(sql, params = []) {
  return new Promise(async (resolve, reject) => {
    const database = await getDatabase();
    database.all(sql, params, (err, rows) => {
      if (err) {
        logger.error('Query error:', err);
        reject(err);
      } else {
        resolve(rows || []);
      }
    });
  });
}

function run(sql, params = []) {
  return new Promise(async (resolve, reject) => {
    const database = await getDatabase();
    database.run(sql, params, function(err) {
      if (err) {
        logger.error('Run error:', err);
        reject(err);
      } else {
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    });
  });
}

function get(sql, params = []) {
  return new Promise(async (resolve, reject) => {
    const database = await getDatabase();
    database.get(sql, params, (err, row) => {
      if (err) {
        logger.error('Get error:', err);
        reject(err);
      } else {
        resolve(row || null);
      }
    });
  });
}

module.exports = {
  initializeDatabase,
  getDatabase,
  query,
  run,
  get,
};
