const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { logger } = require('../utils/logger');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/dashboard.db');

let db = null;

async function getDatabase() {
  return new Promise((resolve, reject) => {
    // Reuse a single sqlite connection for the life of the process.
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
        // Give sqlite a chance to wait on file locks instead of failing immediately.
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
    // serialize() forces schema creation to run in order, which keeps first-run setup predictable.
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
          completed_at DATETIME,
          priority TEXT DEFAULT 'medium',
          due_date TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) logger.error('Error creating todos table:', err);
      });

      // Lightweight schema migration for older databases created before completed_at existed.
      database.all('PRAGMA table_info(todos)', (err, columns) => {
        if (err) {
          logger.error('Error inspecting todos table schema:', err);
          return;
        }

        const hasCompletedAt = (columns || []).some((column) => column.name === 'completed_at');
        if (!hasCompletedAt) {
          database.run('ALTER TABLE todos ADD COLUMN completed_at DATETIME', (alterErr) => {
            if (alterErr) {
              logger.error('Error adding completed_at column to todos table:', alterErr);
            }
          });
        }

        // Backfill legacy completed rows so completed tasks can age out after midnight.
        database.run(
          'UPDATE todos SET completed_at = updated_at WHERE completed = 1 AND completed_at IS NULL',
          (backfillErr) => {
            if (backfillErr) {
              logger.error('Error backfilling todos completed_at values:', backfillErr);
            }
          }
        );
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

      // Projects table
      database.run(`
        CREATE TABLE IF NOT EXISTS projects (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          name TEXT NOT NULL,
          priority TEXT DEFAULT 'medium',
          status TEXT DEFAULT 'Planning',
          due_date TEXT,
          owner TEXT,
          progress INTEGER DEFAULT 0,
          key_next_action TEXT,
          notes TEXT,
          category TEXT DEFAULT 'Personal',
          completed_at DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) logger.error('Error creating projects table:', err);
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
    // all() is used for list queries and always returns an array.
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
        // sqlite exposes mutation metadata through the callback context, not a normal return value.
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    });
  });
}

function get(sql, params = []) {
  return new Promise(async (resolve, reject) => {
    const database = await getDatabase();
    // get() is the single-row helper used by auth and ownership checks.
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
