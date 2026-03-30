// ============================================================================
// database.js — Module de base de données SQLite (sql.js)
// ============================================================================
// ⚠️ VULNÉRABILITÉS INTENTIONNELLES (pour démonstration OWASP SAMM) :
//   1. Mots de passe stockés en clair (pas de hachage)
//   2. Requêtes SQL construites par concaténation (injection SQL)
//   3. Pas de validation des données avant insertion
//   4. Données sensibles sans chiffrement
// ============================================================================

const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'paybook.db');
let db = null;

// Sauvegarder la BDD sur disque après chaque écriture
function saveDb() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

// ── Initialisation ────────────────────────────────────────────────────────

async function initDatabase() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT NOT NULL,
      password TEXT NOT NULL,
      full_name TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sessions_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      ip_address TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ⚠️ VULN: Mot de passe admin en dur, prévisible
  const admin = db.exec("SELECT id FROM users WHERE username = 'admin'");
  if (admin.length === 0 || admin[0].values.length === 0) {
    db.run(`
      INSERT INTO users (username, email, password, full_name, role)
      VALUES ('admin', 'admin@paybook.local', 'admin123', 'Administrateur', 'admin')
    `);
    console.log('[DB] Compte admin créé (admin / admin123)');
  }

  saveDb();
  console.log('[DB] Base de données initialisée avec succès');
  return db;
}

// ── Helpers ───────────────────────────────────────────────────────────────

function queryOne(sql, params) {
  const stmt = db.prepare(sql);
  if (params) stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

function queryAll(sql, params) {
  const results = [];
  const stmt = db.prepare(sql);
  if (params) stmt.bind(params);
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

// ── Opérations utilisateur ────────────────────────────────────────────────

// ⚠️ VULN: Injection SQL — requête construite par concaténation
function findUserByUsername(username) {
  try {
    const query = `SELECT * FROM users WHERE username = '${username}'`;
    const result = db.exec(query);
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      const values = result[0].values[0];
      const user = {};
      columns.forEach((col, i) => { user[col] = values[i]; });
      return user;
    }
    return null;
  } catch (err) {
    console.error('[DB] Erreur findUserByUsername:', err.message);
    return null;
  }
}

// ⚠️ VULN: Mot de passe stocké en clair
function createUser(username, email, password, fullName) {
  try {
    db.run(
      `INSERT INTO users (username, email, password, full_name) VALUES (?, ?, ?, ?)`,
      [username, email, password, fullName || '']
    );
    saveDb();
    const row = db.exec("SELECT last_insert_rowid() as id");
    const userId = row[0].values[0][0];
    return { success: true, userId };
  } catch (err) {
    if (err.message.includes('UNIQUE constraint')) {
      return { success: false, error: "Ce nom d'utilisateur existe déjà" };
    }
    return { success: false, error: err.message };
  }
}

// ⚠️ VULN: Comparaison de mot de passe en clair
function authenticateUser(username, password) {
  const user = findUserByUsername(username);
  if (!user) return null;
  if (user.password === password) {
    db.run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
    saveDb();
    return user;
  }
  return null;
}

function getUserById(id) {
  return queryOne('SELECT * FROM users WHERE id = ?', [id]);
}

// ⚠️ VULN: Pas de validation des champs
function updateUserProfile(id, data) {
  const { full_name, email, phone, address } = data;
  try {
    db.run(
      `UPDATE users SET full_name = ?, email = ?, phone = ?, address = ? WHERE id = ?`,
      [full_name, email, phone, address, id]
    );
    saveDb();
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

// ⚠️ VULN: Pas de vérification de l'ancien mot de passe
function changePassword(id, newPassword) {
  try {
    db.run('UPDATE users SET password = ? WHERE id = ?', [newPassword, id]);
    saveDb();
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

function getAllUsers() {
  // ⚠️ VULN: Retourne aussi les mots de passe
  return queryAll('SELECT * FROM users ORDER BY created_at DESC');
}

function deleteUser(id) {
  db.run('DELETE FROM users WHERE id = ?', [id]);
  saveDb();
}

function logSession(userId, action, ip) {
  db.run(
    `INSERT INTO sessions_log (user_id, action, ip_address) VALUES (?, ?, ?)`,
    [userId, action, ip]
  );
  saveDb();
}

module.exports = {
  initDatabase,
  findUserByUsername,
  createUser,
  authenticateUser,
  getUserById,
  updateUserProfile,
  changePassword,
  getAllUsers,
  deleteUser,
  logSession,
};
