const crypto = require('crypto');
const AdminConfig = require('./models/AdminConfig');

const COOKIE_NAME = '3h_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const SCRYPT_KEYLEN = 64;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_LOGIN_ATTEMPTS = 10;

let cachedAuthSecret = null;
const loginAttempts = new Map();

function sha256Hex(value) {
    return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function timingSafeEqualStrings(a, b) {
    const hashA = crypto.createHash('sha256').update(String(a)).digest();
    const hashB = crypto.createHash('sha256').update(String(b)).digest();
    return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN).toString('hex');
    return `${salt}:${derived}`;
}

function verifyScryptPassword(password, storedHash) {
    if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) {
        return false;
    }
    const [salt, hashHex] = storedHash.split(':');
    if (!salt || !hashHex) return false;
    const expectedBuffer = Buffer.from(hashHex, 'hex');
    const derivedBuffer = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN);
    if (expectedBuffer.length !== derivedBuffer.length) return false;
    return crypto.timingSafeEqual(expectedBuffer, derivedBuffer);
}

async function getAuthSecret() {
    if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim()) {
        return process.env.AUTH_SECRET.trim();
    }
    if (cachedAuthSecret) {
        return cachedAuthSecret;
    }

    const generated = crypto.randomBytes(32).toString('hex');
    const doc = await AdminConfig.findOneAndUpdate(
        { key: 'auth_secret' },
        { $setOnInsert: { key: 'auth_secret', value: generated } },
        { upsert: true, returnDocument: 'after' }
    );
    cachedAuthSecret = doc.value;
    return cachedAuthSecret;
}

async function verifyAdminPassword(password) {
    const envPassword = process.env.ADMIN_PASSWORD || '';
    const currentEnvHash = envPassword ? sha256Hex(envPassword) : '';
    const dbDoc = await AdminConfig.findOne({ key: 'admin_password' });

    if (dbDoc) {
        // If ADMIN_PASSWORD in env was newly added or changed since last UI password change, honor the env var
        if (envPassword && dbDoc.envHash !== currentEnvHash) {
            const valid = timingSafeEqualStrings(password, envPassword);
            if (valid) {
                await AdminConfig.deleteOne({ key: 'admin_password' });
            }
            return { configured: true, valid };
        }
        return { configured: true, valid: verifyScryptPassword(password, dbDoc.value) };
    }

    if (envPassword) {
        return { configured: true, valid: timingSafeEqualStrings(password, envPassword) };
    }

    return { configured: false, valid: false };
}

async function updateAdminPassword(newPassword) {
    const envPassword = process.env.ADMIN_PASSWORD || '';
    const currentEnvHash = envPassword ? sha256Hex(envPassword) : '';
    const hashed = hashPassword(newPassword);

    await AdminConfig.findOneAndUpdate(
        { key: 'admin_password' },
        {
            key: 'admin_password',
            value: hashed,
            envHash: currentEnvHash,
            updatedAt: new Date()
        },
        { upsert: true, returnDocument: 'after' }
    );
}

async function createSessionToken() {
    const secret = await getAuthSecret();
    const now = Date.now();
    const payload = {
        role: 'admin',
        iat: now,
        exp: now + SESSION_TTL_MS
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = crypto
        .createHmac('sha256', secret)
        .update(payloadB64)
        .digest('base64url');
    return `${payloadB64}.${signature}`;
}

async function verifySessionToken(token) {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [payloadB64, providedSig] = parts;
    if (!payloadB64 || !providedSig) return null;

    const secret = await getAuthSecret();
    const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(payloadB64)
        .digest('base64url');

    const providedBuf = Buffer.from(providedSig);
    const expectedBuf = Buffer.from(expectedSig);
    if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
        return null;
    }

    try {
        const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
        if (payload.role !== 'admin' || typeof payload.exp !== 'number' || payload.exp <= Date.now()) {
            return null;
        }
        return payload;
    } catch (err) {
        return null;
    }
}

function parseCookies(req) {
    const header = req.headers.cookie;
    const cookies = {};
    if (!header || typeof header !== 'string') return cookies;

    header.split(';').forEach(pair => {
        const idx = pair.indexOf('=');
        if (idx <= 0) return;
        const key = pair.slice(0, idx).trim();
        const rawVal = pair.slice(idx + 1).trim();
        try {
            cookies[key] = decodeURIComponent(rawVal);
        } catch {
            cookies[key] = rawVal;
        }
    });
    return cookies;
}

function extractTokenFromRequest(req) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }
    const cookies = parseCookies(req);
    return cookies[COOKIE_NAME] || null;
}

function setSessionCookie(req, res, token) {
    const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
    const parts = [
        `${COOKIE_NAME}=${encodeURIComponent(token)}`,
        'HttpOnly',
        'Path=/api',
        'SameSite=Strict',
        `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
    ];
    if (isSecure) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
    const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
    const parts = [
        `${COOKIE_NAME}=`,
        'HttpOnly',
        'Path=/api',
        'SameSite=Strict',
        'Max-Age=0'
    ];
    if (isSecure) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
}

function getClientIp(req) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
        return forwarded.split(',')[0].trim();
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
}

function checkLoginRateLimit(ip) {
    const now = Date.now();
    const record = loginAttempts.get(ip);
    if (!record || record.resetAt <= now) {
        return { blocked: false };
    }
    if (record.count >= MAX_LOGIN_ATTEMPTS) {
        return { blocked: true, retryAfterSeconds: Math.ceil((record.resetAt - now) / 1000) };
    }
    return { blocked: false };
}

function recordFailedLogin(ip) {
    const now = Date.now();
    const record = loginAttempts.get(ip);
    if (!record || record.resetAt <= now) {
        loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    } else {
        record.count += 1;
    }
}

function clearFailedLogins(ip) {
    loginAttempts.delete(ip);
}

async function requireAdmin(req, res, next) {
    try {
        const token = extractTokenFromRequest(req);
        const payload = await verifySessionToken(token);
        if (!payload) {
            return res.status(401).json({ error: 'Unauthorized: Admin authentication required' });
        }
        res.setHeader('Cache-Control', 'no-store');
        req.admin = payload;
        return next();
    } catch (error) {
        console.error('Auth verification error:', error);
        return res.status(500).json({ error: 'Authentication verification failed' });
    }
}

module.exports = {
    COOKIE_NAME,
    verifyAdminPassword,
    updateAdminPassword,
    createSessionToken,
    verifySessionToken,
    extractTokenFromRequest,
    setSessionCookie,
    clearSessionCookie,
    getClientIp,
    checkLoginRateLimit,
    recordFailedLogin,
    clearFailedLogins,
    requireAdmin
};
