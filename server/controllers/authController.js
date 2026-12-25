const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool } = require('../config/db');

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET || 'jobtrack_ai_super_secret_jwt_token_2026_xyz',
    { expiresIn: '30d' }
  );
}

async function register(req, res) {
  try {
    const { name, email, password, target_title } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    const pool = getPool();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, target_title) VALUES (?, ?, ?, ?)',
      [name.trim(), email.toLowerCase().trim(), password_hash, target_title || 'Software Engineer']
    );

    const user = {
      id: result.insertId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      target_title: target_title || 'Software Engineer'
    };

    const token = generateToken(user);
    res.status(201).json({ success: true, token, user });
  } catch (error) {
    console.error('[Register Error]:', error);
    res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const pool = getPool();
    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (users.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        target_title: user.target_title,
        avatar_url: user.avatar_url
      }
    });
  } catch (error) {
    console.error('[Login Error]:', error);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
}

async function demoLogin(req, res) {
  try {
    const pool = getPool();
    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', ['demo@jobtrack.ai']);
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Demo user not found. Ensure seeder has run.' });
    }

    const user = users[0];
    const token = generateToken(user);
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        target_title: user.target_title,
        avatar_url: user.avatar_url
      }
    });
  } catch (error) {
    console.error('[Demo Login Error]:', error);
    res.status(500).json({ success: false, message: 'Server error during demo login.' });
  }
}

async function getMe(req, res) {
  try {
    const pool = getPool();
    const [users] = await pool.query('SELECT id, name, email, target_title, avatar_url, created_at FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.json({ success: true, user: users[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching user.' });
  }
}

module.exports = {
  register,
  login,
  demoLogin,
  getMe,
};
