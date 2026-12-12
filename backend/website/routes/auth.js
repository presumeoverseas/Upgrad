const express = require('express');
const crypto = require('node:crypto');
const {
  phoneKey,
  findUserByEmail,
  findUserByPhone,
  createOrUpdateWebsiteUser,
} = require('../db/usersDb');
const registrationSync = require('../services/registrationSync');

const router = express.Router();

function getPepper() {
  return process.env.PASSWORD_PEPPER || 'presume-crm-default-pepper';
}

function pepperPassword(password) {
  return crypto.createHmac('sha256', getPepper()).update(String(password)).digest('hex');
}

function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const peppered = pepperPassword(password);
    crypto.scrypt(peppered, salt, 64, { N: 16384, r: 8, p: 1 }, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`scrypt$${salt}$${derivedKey.toString('hex')}`);
    });
  });
}

function validatePasswordStrength(password, email) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (email && password.toLowerCase() === String(email).trim().toLowerCase()) {
    return 'Password cannot be the same as your email address.';
  }
  return null;
}

// 1. SIGNUP ROUTE (Line 23 spec: validates email & phone, hashes password, saves login in users.sqlite, queues CRM sync)
router.post('/signup', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      country,
      state,
      city,
      phone,
      email: rawEmail,
      password,
      preferredCountry,
      preferredCourse,
      intake,
      budget,
    } = req.body || {};

    const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
    const rawPhoneStr = String(phone || '').trim();
    const allDigits = rawPhoneStr.replace(/\D/g, '');
    const normalizedPhone = phoneKey(phone);

    if (
      !email ||
      email.length > 120 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      /[^0-9+\s-]/.test(rawPhoneStr) ||
      allDigits.length < 10 ||
      allDigits.length > 15 ||
      normalizedPhone.length !== 10
    ) {
      return res.status(400).json({ error: 'A valid email (max 120 chars) and 10–15 digit phone number are required.' });
    }

    const cleanFirst = String(firstName || '').trim().slice(0, 40);
    const cleanLast = String(lastName || '').trim().slice(0, 40);
    if (cleanFirst && !/^[a-zA-Z\s.'-]+$/.test(cleanFirst)) {
      return res.status(400).json({ error: 'First name must contain only alphabet letters.' });
    }
    if (cleanLast && !/^[a-zA-Z\s.'-]+$/.test(cleanLast)) {
      return res.status(400).json({ error: 'Last name must contain only alphabet letters.' });
    }
    if (typeof password === 'string' && password.length > 128) {
      return res.status(400).json({ error: 'Password must be 128 characters or fewer.' });
    }

    const existingByEmail = findUserByEmail(email);
    const existingByPhone = findUserByPhone(normalizedPhone);
    if (existingByEmail || existingByPhone) {
      return res.status(409).json({
        error: 'Email or mobile number already registered. Please log in or contact support.',
      });
    }

    const pwdError = validatePasswordStrength(password, email);
    if (pwdError) {
      return res.status(400).json({ error: pwdError });
    }

    const hashedPassword = await hashPassword(password);

    const newUser = createOrUpdateWebsiteUser({
      firstName: (firstName || email.split('@')[0] || 'Student').trim(),
      lastName: (lastName || '').trim(),
      country,
      state,
      city,
      phone: normalizedPhone,
      email,
      password: hashedPassword,
      passwordChangedAt: new Date().toISOString(),
      role: 'student',
      preferredCountry,
      preferredCourse,
      intake,
      budget,
      leadSource: 'Website',
    });

    // Queue CRM sync (creates/finds Lead in dev.db + student_profile/<Name>_<Phone>/details/<Name>_<Phone>.db)
    registrationSync.enqueue('student', newUser.id);

    return res.status(201).json({
      success: true,
      user: {
        id: newUser.id,
        firstName: newUser.first_name,
        lastName: newUser.last_name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
      },
    });
  } catch (err) {
    console.error('[Website Signup Error]', err);
    return res.status(500).json({ error: err.message || 'Signup failed' });
  }
});

module.exports = router;
