require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const { GoogleGenAI } = require('@google/genai');
const cors = require('cors');

// Mock DOM objects for Vercel / serverless environment to prevent pdf-parse from crashing
global.DOMMatrix = class DOMMatrix { };
global.ImageData = class ImageData { };
global.Path2D = class Path2D { };
const pdfParse = require('pdf-parse');
const nodemailer = require('nodemailer');

const Job = require('./models/Job');
const Application = require('./models/Application');

const path = require('path');
const {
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
} = require('./auth');

const app = express();

const ALLOWED_ORIGINS = new Set([
    'https://3hgrouppk.com',
    'https://www.3hgrouppk.com',
    'http://localhost:3001',
    'http://127.0.0.1:3001'
]);
if (process.env.ALLOWED_ORIGIN) {
    process.env.ALLOWED_ORIGIN.split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .forEach(origin => ALLOWED_ORIGINS.add(origin));
}

app.use(cors((req, callback) => {
    const origin = req.headers.origin;
    if (!origin) {
        return callback(null, { origin: false });
    }
    const requestHost = req.headers['x-forwarded-host'] || req.headers.host;
    let isSameHost = false;
    try {
        isSameHost = Boolean(requestHost && new URL(origin).host === requestHost);
    } catch {
        isSameHost = false;
    }
    if (isSameHost || ALLOWED_ORIGINS.has(origin)) {
        return callback(null, { origin: true, credentials: true });
    }
    return callback(null, { origin: false });
}));
app.use(express.json());

// Memory storage for Vercel compatibility
const ALLOWED_RESUME_MIME_TYPES = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
]);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        if (ALLOWED_RESUME_MIME_TYPES.has(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF and image files (JPG, PNG, WEBP, GIF) are allowed'));
        }
    }
});

let mongooseConnected = false;
async function connectDB() {
    if (mongooseConnected) return;
    if (!process.env.MONGODB_URI) {
        console.warn("MONGODB_URI is not set!");
        return;
    }
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        mongooseConnected = true;
        console.log("Connected to MongoDB");
    } catch (err) {
        console.error("MongoDB connection error:", err);
    }
}

// Ensure DB is connected for every request in serverless environment
app.use(async (req, res, next) => {
    await connectDB();
    next();
});

// --- ADMIN AUTH API ---

app.post('/api/admin/login', async (req, res) => {
    try {
        const ip = getClientIp(req);
        const rateStatus = checkLoginRateLimit(ip);
        if (rateStatus.blocked) {
            return res.status(429).json({
                error: `Too many login attempts. Try again in ${rateStatus.retryAfterSeconds} seconds.`
            });
        }

        const password = req.body && typeof req.body.password === 'string' ? req.body.password : '';
        if (!password) {
            return res.status(400).json({ error: 'Password is required' });
        }

        const result = await verifyAdminPassword(password);
        if (!result.configured) {
            return res.status(503).json({
                error: 'Admin password is not configured on the server. Set ADMIN_PASSWORD in environment variables.'
            });
        }

        if (!result.valid) {
            recordFailedLogin(ip);
            await new Promise(resolve => setTimeout(resolve, 400));
            return res.status(401).json({ error: 'Incorrect password' });
        }

        clearFailedLogins(ip);
        const token = await createSessionToken();
        setSessionCookie(req, res, token);
        res.setHeader('Cache-Control', 'no-store');
        return res.json({ authenticated: true });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ error: 'Authentication failed' });
    }
});

app.post('/api/admin/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ authenticated: false });
});

app.get('/api/admin/session', async (req, res) => {
    try {
        const token = extractTokenFromRequest(req);
        const payload = await verifySessionToken(token);
        res.setHeader('Cache-Control', 'no-store');
        if (!payload) {
            return res.status(401).json({ authenticated: false });
        }
        return res.json({ authenticated: true });
    } catch (error) {
        return res.status(500).json({ error: 'Failed to check session' });
    }
});

app.post('/api/admin/change-password', requireAdmin, async (req, res) => {
    try {
        const currentPassword = req.body && typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
        const newPassword = req.body && typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Current password and new password are required' });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({ error: 'New password must be at least 6 characters' });
        }

        const check = await verifyAdminPassword(currentPassword);
        if (!check.configured || !check.valid) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }

        await updateAdminPassword(newPassword);
        const token = await createSessionToken();
        setSessionCookie(req, res, token);
        return res.json({ success: true, message: 'Password updated successfully' });
    } catch (error) {
        console.error('Change password error:', error);
        return res.status(500).json({ error: 'Failed to update password' });
    }
});

// --- JOBS API ---

// Get all jobs (public for careers page)
app.get('/api/jobs', async (req, res) => {
    try {
        const jobs = await Job.find().sort({ createdAt: -1 });
        res.json(jobs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create a new job (admin only)
app.post('/api/jobs', requireAdmin, async (req, res) => {
    try {
        const { title, description } = req.body;
        const job = new Job({ title, description });
        await job.save();
        res.status(201).json(job);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete a job (admin only)
app.delete('/api/jobs/:id', requireAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid job ID' });
        }
        await Job.findByIdAndDelete(req.params.id);
        await Application.deleteMany({ jobId: req.params.id });
        res.json({ message: 'Job and associated applications deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- APPLICATIONS API ---

// Submit an application
app.post('/api/apply', upload.single('resume'), async (req, res) => {
    try {
        const { jobId, name, email, phone, address, answers } = req.body;
        if (!req.file) return res.status(400).json({ error: "Resume file is required" });

        const job = await Job.findById(jobId);
        if (!job) return res.status(404).json({ error: "Job not found" });

        let resumeText = "";

        // Detect image-based files to save tokens
        if (!req.file.mimetype.startsWith('image/')) {
            // Parse PDF locally to save time and API tokens
            try {
                const pdfData = await pdfParse(req.file.buffer);
                if (pdfData.text && pdfData.text.trim().length > 50) {
                    resumeText = pdfData.text;
                }
            } catch (pdfErr) {
                console.error("PDF Parsing Error:", pdfErr);
            }
        }

        // Gemini AI Evaluation
        let aiScore = 0;
        let aiRationale = "AI evaluation failed.";

        if (!resumeText) {
            // Token-Saving Fallback: Skip AI if image or image-based PDF
            aiScore = 0;
            aiRationale = "Image-based CV detected. AI evaluation skipped to conserve API tokens. Please review manually.";
        } else if (process.env.GEMINI_API_KEY) {
            let attempt = 0;
            const maxAttempts = 3;
            let success = false;

            const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

            const prompt = `
You are an expert HR recruiter. Please evaluate the following candidate for the job provided.
Return ONLY a raw JSON object (no markdown formatting, no backticks, just the json) with two keys:
1. "score": a number from 0 to 100 representing how good of a fit they are.
2. "rationale": a short paragraph explaining why.

Job Title: ${job.title}
Job Description: ${job.description}

Candidate Name: ${name}
Candidate Phone: ${phone}
Candidate Address: ${address}
Candidate Answers: ${answers}

Candidate Resume Text:
${resumeText}
`;

            while (attempt < maxAttempts && !success) {
                try {
                    const response = await ai.models.generateContent({
                        model: 'gemini-3.6-flash',
                        contents: [prompt],
                        config: {
                            responseMimeType: "application/json",
                        }
                    });

                    let resultText = response.text;
                    // Clean up potential markdown formatting from the response
                    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();

                    const aiResult = JSON.parse(resultText);
                    aiScore = aiResult.score || 0;
                    aiRationale = aiResult.rationale || "AI evaluation completed.";
                    success = true;
                } catch (aiErr) {
                    let errorMsg = aiErr.message || String(aiErr);
                    try {
                        const parsedErr = JSON.parse(errorMsg);
                        if (parsedErr.error && parsedErr.error.message) {
                            errorMsg = parsedErr.error.message;
                        }
                    } catch (e) {
                        // Ignore parsing error
                    }

                    attempt++;
                    console.error(`AI Evaluation error (attempt ${attempt}):`, aiErr);

                    if (attempt >= maxAttempts) {
                        if (errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("RESOURCE_EXHAUSTED")) {
                            aiRationale = "AI evaluation paused: API rate limit exceeded. Please try again later.";
                        } else if (errorMsg.includes("503") || errorMsg.includes("demand") || errorMsg.includes("UNAVAILABLE")) {
                            aiRationale = "AI evaluation paused: AI models are currently experiencing high demand. Please try again later.";
                        } else {
                            aiRationale = "AI evaluation failed: " + errorMsg;
                        }
                    } else {
                        // Exponential backoff: wait 2s, then 4s
                        await new Promise(resolve => setTimeout(resolve, 2000 * Math.pow(2, attempt - 1)));
                    }
                }
            }
        }

        const application = new Application({
            jobId,
            name,
            email,
            phone,
            address,
            answers,
            resumeText,
            resumeBuffer: req.file.buffer, // Optional: storing the PDF buffer
            aiScore,
            aiRationale
        });
        await application.save();

        res.status(201).json({ message: "Application submitted successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

// Get all applications (admin only)
app.get('/api/applications', requireAdmin, async (req, res) => {
    try {
        const apps = await Application.find()
            .select('-resumeBuffer -resumeText')
            .populate('jobId', 'title')
            .sort({ aiScore: -1 }); // Sort by AI score descending

        res.json(apps);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete all applications (admin only, kept for backward compatibility if needed)
app.delete('/api/applications', requireAdmin, async (req, res) => {
    try {
        await Application.deleteMany({});
        res.json({ message: 'All applications deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete selected applications (admin only)
app.post('/api/applications/bulk-delete', requireAdmin, async (req, res) => {
    try {
        const { applicationIds } = req.body;
        if (!applicationIds || !Array.isArray(applicationIds)) {
            return res.status(400).json({ error: "Invalid application IDs" });
        }
        await Application.deleteMany({ _id: { $in: applicationIds } });
        res.json({ message: 'Selected applications deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Download resume (admin only)
app.get('/api/applications/:id/resume', requireAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send('Invalid application ID');
        }
        const appDoc = await Application.findById(req.params.id);
        if (!appDoc || !appDoc.resumeBuffer) {
            return res.status(404).send('Resume not found');
        }
        const safeName = String(appDoc.name || 'candidate').replace(/[^a-zA-Z0-9._-]/g, '_');
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Disposition', `inline; filename="resume_${safeName}.pdf"`);
        res.send(appDoc.resumeBuffer);
    } catch (error) {
        res.status(500).send('Error retrieving resume');
    }
});

// Retry AI Evaluation (admin only)
app.post('/api/applications/:id/evaluate', requireAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid application ID' });
        }
        const appDoc = await Application.findById(req.params.id).populate('jobId');
        if (!appDoc) return res.status(404).json({ error: "Application not found" });
        if (!appDoc.jobId) return res.status(404).json({ error: "Associated job not found" });

        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
        }

        if (!appDoc.resumeText || appDoc.resumeText.trim().length < 50) {
            appDoc.aiScore = 0;
            appDoc.aiRationale = "Image-based CV detected. AI evaluation skipped to conserve API tokens. Please review manually.";
            await appDoc.save();
            return res.json({ message: "AI Evaluation skipped (Image-based CV)", aiScore: appDoc.aiScore, aiRationale: appDoc.aiRationale });
        }

        let attempt = 0;
        const maxAttempts = 3;
        let success = false;
        let aiScore = 0;
        let aiRationale = "AI evaluation failed.";

        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const prompt = `
You are an expert HR recruiter. Please evaluate the following candidate for the job provided.
Return ONLY a raw JSON object (no markdown formatting, no backticks, just the json) with two keys:
1. "score": a number from 0 to 100 representing how good of a fit they are.
2. "rationale": a short paragraph explaining why.

Job Title: ${appDoc.jobId.title}
Job Description: ${appDoc.jobId.description}

Candidate Name: ${appDoc.name}
Candidate Answers: ${appDoc.answers}

Candidate Resume Text:
${appDoc.resumeText}
`;

        while (attempt < maxAttempts && !success) {
            try {
                const response = await ai.models.generateContent({
                    model: 'gemini-3.6-flash',
                    contents: [prompt],
                    config: {
                        responseMimeType: "application/json",
                    }
                });

                let resultText = response.text;
                resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();

                const aiResult = JSON.parse(resultText);
                aiScore = aiResult.score || 0;
                aiRationale = aiResult.rationale || "AI evaluation completed.";
                success = true;
            } catch (aiErr) {
                let errorMsg = aiErr.message || String(aiErr);
                try {
                    const parsedErr = JSON.parse(errorMsg);
                    if (parsedErr.error && parsedErr.error.message) {
                        errorMsg = parsedErr.error.message;
                    }
                } catch (e) { }

                attempt++;
                console.error(`AI Evaluation error on retry (attempt ${attempt}):`, aiErr);

                if (attempt >= maxAttempts) {
                    if (errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("RESOURCE_EXHAUSTED")) {
                        aiRationale = "AI evaluation paused: API rate limit exceeded. Please try again later.";
                    } else if (errorMsg.includes("503") || errorMsg.includes("demand") || errorMsg.includes("UNAVAILABLE")) {
                        aiRationale = "AI evaluation paused: AI models are currently experiencing high demand. Please try again later.";
                    } else {
                        aiRationale = "AI evaluation failed: " + errorMsg;
                    }
                } else {
                    await new Promise(resolve => setTimeout(resolve, 2000 * Math.pow(2, attempt - 1)));
                }
            }
        }

        appDoc.aiScore = aiScore;
        appDoc.aiRationale = aiRationale;
        await appDoc.save();

        res.json({ message: "AI Evaluation complete", aiScore, aiRationale });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});


// --- AI HR CHATBOT ---
app.post('/api/admin/chat', requireAdmin, async (req, res) => {
    try {
        const { query, jobId } = req.body;
        if (!query) return res.status(400).json({ error: "Query is required" });
        if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: "Gemini API Key is not configured." });

        // Filter by job if provided
        let filter = {};
        if (jobId && jobId !== 'all') {
            filter.jobId = jobId;
        }

        const apps = await Application.find(filter)
            .select('-resumeBuffer')
            .populate('jobId', 'title');

        // Prepare data for AI
        const candidates = apps.map(app => ({
            name: app.name,
            email: app.email,
            jobTitle: app.jobId ? app.jobId.title : 'Unknown Job',
            answers: app.answers,
            aiScore: app.aiScore,
            aiRationale: app.aiRationale,
            resumeText: app.resumeText
        }));

        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

        const prompt = `
You are an expert HR Assistant for 3H GROUP Construction Company. 
Your task is to answer the admin's query based on the following candidate data.

Admin's Query: "${query}"

Here are the candidates:
${JSON.stringify(candidates, null, 2)}

Provide a helpful, well-formatted response (using markdown if needed) to answer the admin's query based on the candidate data provided above.
`;

        let attempt = 0;
        const maxAttempts = 3;
        let success = false;
        let replyText = "";

        while (attempt < maxAttempts && !success) {
            try {
                const response = await ai.models.generateContent({
                    model: 'gemini-3.6-flash',
                    contents: [prompt],
                });
                replyText = response.text;
                success = true;
            } catch (aiErr) {
                let errorMsg = aiErr.message || String(aiErr);
                try {
                    const parsedErr = JSON.parse(errorMsg);
                    if (parsedErr.error && parsedErr.error.message) {
                        errorMsg = parsedErr.error.message;
                    }
                } catch (e) {
                    // ignore
                }

                attempt++;
                console.error(`Chat API Error (attempt ${attempt}):`, aiErr);

                if (attempt >= maxAttempts) {
                    if (errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("RESOURCE_EXHAUSTED")) {
                        throw new Error("Chat unavailable: API rate limit exceeded. Please try again later or upgrade your plan.");
                    } else if (errorMsg.includes("503") || errorMsg.includes("demand") || errorMsg.includes("UNAVAILABLE")) {
                        throw new Error("Chat unavailable: AI models are currently experiencing high demand. Please try again later.");
                    } else {
                        throw new Error("AI Chat failed: " + errorMsg);
                    }
                } else {
                    // Exponential backoff
                    await new Promise(resolve => setTimeout(resolve, 2000 * Math.pow(2, attempt - 1)));
                }
            }
        }

        res.json({ reply: replyText });
    } catch (error) {
        console.error("Chat API Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Admin: Send Interview Email
app.post('/api/send-interview-email', requireAdmin, async (req, res) => {
    try {
        const { applicationIds, date, time, numbers } = req.body;
        if (!applicationIds || applicationIds.length === 0 || !date || !time || !numbers) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const applications = await Application.find({ _id: { $in: applicationIds } })
            .select('-resumeBuffer -resumeText')
            .populate('jobId');
        if (!applications || applications.length === 0) {
            return res.status(404).json({ error: 'Applications not found' });
        }

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            return res.status(500).json({ error: 'Email configuration is missing on server' });
        }

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        const formatDate = (dateString) => {
            const d = new Date(dateString);
            const nth = (d) => {
                if (d > 3 && d < 21) return 'th';
                switch (d % 10) {
                    case 1: return "st";
                    case 2: return "nd";
                    case 3: return "rd";
                    default: return "th";
                }
            };
            const dateNum = d.getDate();
            const month = d.toLocaleString('default', { month: 'long' });
            const year = d.getFullYear();
            const dayName = d.toLocaleString('default', { weekday: 'long' });
            return `${dayName}, ${dateNum}${nth(dateNum)} ${month} ${year}`;
        };

        const formattedDate = formatDate(date);

        // Convert 24h time string (e.g. "14:30") to 12h format ("02:30 PM")
        const formatTime = (timeStr) => {
            const [h, m] = timeStr.split(':');
            const hNum = parseInt(h, 10);
            const ampm = hNum >= 12 ? 'PM' : 'AM';
            const h12 = hNum % 12 || 12;
            return `${h12}:${m} ${ampm}`;
        };
        const formattedTime = formatTime(time);

        let emailsSent = 0;

        for (const app of applications) {
            const mailText = `Dear Candidate,

We are pleased to inform you that you have been shortlisted for an interview with 3H Group.

Your interview is scheduled for ${formattedDate}, at ${formattedTime} at the 3H Group Office.

About 3H Group:
3H Group comprises 3H Contractors, 3H Consultants, and 3H Marketing. We are committed to excellence in construction, engineering consultancy, and business solutions, while providing a professional environment that promotes innovation, integrity, professional development, and career growth.

Please bring the following documents:
• Updated CV
• Original CNIC
• Copies of educational and professional certificates, if available

Kindly arrive 10–15 minutes before your scheduled interview to complete the necessary formalities.

We look forward to meeting you and discussing the opportunity with you.

Human Resources Department
3H Group

For any queries or assistance, please contact:
${numbers}`;

            const mailOptions = {
                from: `"3H Group HR" <${process.env.EMAIL_USER}>`,
                to: app.email,
                subject: 'Interview Invitation - 3H Group',
                text: mailText
            };

            await transporter.sendMail(mailOptions);
            emailsSent++;
        }

        res.json({ success: true, count: emailsSent });
    } catch (error) {
        console.error("Email API Error:", error);
        res.status(500).json({ error: error.message });
    }
});


// Admin: Send Custom Email
app.post('/api/send-custom-email', requireAdmin, async (req, res) => {
    try {
        const { email, subject, body } = req.body;
        if (!email || !subject || !body) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            return res.status(500).json({ error: 'Email configuration is missing on server' });
        }

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        const mailOptions = {
            from: `"3H Group HR" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: subject,
            text: body
        };

        await transporter.sendMail(mailOptions);
        res.json({ success: true });
    } catch (error) {
        console.error("Custom Email API Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Return JSON 404 for unknown API routes before static fallback
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
});

// Handle multer / JSON errors cleanly
app.use((err, req, res, next) => {
    if (err && (err.name === 'MulterError' || err.message?.includes('Only PDF and image files'))) {
        return res.status(400).json({ error: err.message });
    }
    return next(err);
});

// Block sensitive server/project files when serving locally via Express
const BLOCKED_STATIC_PATTERNS = [
    /^\/\.env/i,
    /^\/\.git/i,
    /^\/api(\/|$)/i,
    /^\/node_modules(\/|$)/i,
    /^\/package(-lock)?\.json$/i,
    /^\/vercel\.json$/i,
    /\.py$/i,
    /^\/test_.*\.js$/i
];
app.use((req, res, next) => {
    if (BLOCKED_STATIC_PATTERNS.some(pattern => pattern.test(req.path))) {
        return res.status(404).send('Not found');
    }
    return next();
});
app.use(express.static(path.join(__dirname, '..'), { dotfiles: 'deny' }));

module.exports = app;

if (require.main === module) {
    const port = process.env.PORT || 3001;
    app.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });
}

