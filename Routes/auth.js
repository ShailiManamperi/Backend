import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../utils/db.js';

const router = express.Router();
const saltRounds = 10;

// --------------------------
// Customer Login
// --------------------------
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    try {
        const [rows] = await db.query(`SELECT * FROM customer_log WHERE email = ?`, [username]);

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const user = rows[0];

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return res.status(401).json({ success: false, message: "Invalid password" });
        }

        const [custRows] = await db.query(`SELECT * FROM customer WHERE c_Id = ?`, [user.name]);
        const customer = custRows[0];

        return res.status(200).json({
            success: true,
            message: "Customer found successfully",
            data: {
                firstName: customer.FtName,
                lastName: customer.SrName,
                custid: customer.c_ID
            }
        });

    } catch (err) {
        console.error('Error during customer login:', err.message);
        res.status(500).json({ message: 'Internal server error.' });
    }
});

// --------------------------
// Customer Sign-up
// --------------------------
router.post('/sign-in', async (req, res) => {
    const { fname, lname, email, password } = req.body;

    if (!fname || !lname || !email || !password) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    try {
        const [rows] = await db.query(`SELECT * FROM customer_log WHERE email = ?`, [email]);
        if (rows.length > 0) {
            return res.status(409).json({ success: false, message: 'Email already in use' });
        }

        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const Cust_id = await generateNewId("Customer", "c_ID", "Cus");

        await db.query(`INSERT INTO Customer (c_ID, FtName, SrName) VALUES (?, ?, ?)`, [Cust_id, fname, lname]);
        await db.query(`INSERT INTO customer_log (name, email, password) VALUES (?, ?, ?)`, [Cust_id, email, hashedPassword]);

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            data: {
                firstName: fname,
                lastName: lname,
                custid: Cust_id
            }
        });

    } catch (err) {
        console.error('Error during customer sign-up:', err.message);
        res.status(500).json({ message: 'Internal server error.' });
    }
});

// --------------------------
// Employee Sign-up
// --------------------------
router.post('/emp/signup', async (req, res) => {
    const { password, role, contactNumber } = req.body;

    if (!password || !role || !contactNumber) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    try {
        const [empRows] = await db.query(`SELECT * FROM Employee WHERE contact = ?`, [contactNumber]);
        if (empRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Employee not found.' });
        }

        const employee = empRows[0];

        const [userExists] = await db.query(`SELECT * FROM user WHERE E_Id = ?`, [employee.E_Id]);
        if (userExists.length > 0) {
            return res.status(409).json({ success: false, message: 'User already registered.' });
        }

        const hashedPassword = await bcrypt.hash(password, saltRounds);

        await db.query(
            `INSERT INTO user (contact, password, type, E_Id) VALUES (?, ?, ?, ?)`,
            [contactNumber, hashedPassword, role, employee.E_Id]
        );

        return res.status(201).json({ success: true, message: 'User registered successfully.' });

    } catch (err) {
        console.error("Error during employee sign-up:", err.message);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
});

// --------------------------
// Employee Login
// --------------------------
router.post('/emp/login', async (req, res) => {
    const { contact, password } = req.body;

    if (!contact || !password) {
        return res.status(400).json({ success: false, message: 'Contact and password required.' });
    }

    try {
        const [userRows] = await db.query(`SELECT * FROM user WHERE contact = ?`, [contact]);
        if (userRows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });

        const user = userRows[0];
        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) return res.status(401).json({ success: false, message: 'Invalid password.' });

        const token = jwt.sign(
            { id: user.id, role: user.type },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        await db.query(`INSERT INTO sessionlogs (user, LoginTime, Token) VALUES (?, ?, ?)`, [user.id, new Date(), token]);

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            data: {
                token,
                role: user.type,
                E_Id: user.E_Id,
                contact: user.contact
            }
        });

    } catch (err) {
        console.error("Error during employee login:", err.message);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
});

// --------------------------
// Utility: Generate New ID
// --------------------------
const generateNewId = async (table, column, prefix) => {
    const [rows] = await db.query(`SELECT ${column} FROM ${table} ORDER BY ${column} DESC LIMIT 1`);
    if (rows.length === 0) return `${prefix}_001`;
    const lastId = rows[0][column];
    const lastNum = parseInt(lastId.split("_")[1], 10) + 1;
    return `${prefix}_${String(lastNum).padStart(3, "0")}`;
};

export default router;
