const db = require('../services/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'unifeed_secret_key_123';

const register = async (req, res) => {
    try {
        const { username, password, role, name } = req.body;

        if (!username || !password || !role) {
            return res.status(400).json({ error: 'Username, password and role are required' });
        }

        // Check if user exists
        const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (existingUser) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const userId = 'user_' + Date.now();

        const insert = db.prepare(`
            INSERT INTO users (id, username, password, role, name)
            VALUES (?, ?, ?, ?, ?)
        `);

        insert.run(userId, username, hashedPassword, role, name || username);

        // Auto-login after registration
        const token = jwt.sign({ id: userId, role }, JWT_SECRET, { expiresIn: '7d' });

        return res.status(201).json({
            message: 'User registered successfully',
            user: { id: userId, username, role, name: name || username, credits: 0, levelName: 'Hungry Helper' },
            token
        });

    } catch (error) {
        console.error('Registration Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const login = async (req, res) => {
    try {
        const { username, password } = req.body;

        const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
        if (!user) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

        return res.json({
            message: 'Login successful',
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                name: user.name,
                credits: user.credits,
                levelName: user.level_name
            },
            token
        });

    } catch (error) {
        console.error('Login Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const updateProfile = async (req, res) => {
    try {
        const { id, name } = req.body;

        if (!id || !name) {
            return res.status(400).json({ error: 'User ID and name are required' });
        }

        const update = db.prepare('UPDATE users SET name = ? WHERE id = ?');
        const result = update.run(name, id);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        return res.json({ message: 'Profile updated successfully', name });

    } catch (error) {
        console.error('Update Profile Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = {
    register,
    login,
    updateProfile
};
