const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const multer = require('multer');
const supabase = require('../config/supabase'); 
const { v4: uuidv4 } = require('uuid');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');
const { handleChatStream } = require('../controllers/darkaiModel');
const { YoutubeTranscript } = require('youtube-transcript');
const cheerio = require('cheerio');
const axios = require('axios');
const mammoth = require('mammoth');
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');
const os = require('os');

const upload = multer({ 
    storage: multer.diskStorage({
        destination: os.tmpdir(),
        filename: (req, file, cb) => cb(null, `${Date.now()}-${uuidv4()}-${file.originalname}`)
    }), 
    limits: { fileSize: 50 * 1024 * 1024 } 
});

const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS } });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: "Terlalu banyak percobaan." });

const uploadMiddleware = (req, res, next) => { 
    upload.array('file_attachment', 10)(req, res, function (err) { 
        if (err) return res.status(400).json({ success: false, message: "Upload Error: Maksimal 10 file diizinkan." }); 
        next(); 
    }); 
};

async function sendDiscordError(context, error) {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) return;
    try {
        const errorMsg = error instanceof Error ? error.stack : String(error);
        await axios.post(webhookUrl, {
            username: "Dark-AI System Monitor",
            embeds: [{
                title: `❌ Error: ${context}`,
                description: `\`\`\`js\n${errorMsg.substring(0, 4000)}\n\`\`\``,
                color: 16711680,
                timestamp: new Date().toISOString(),
                footer: { text: "Dark-AI AI Server" }
            }]
        });
    } catch (e) { }
}

function getCookie(req, name) { 
    if (req.cookies && req.cookies[name]) return req.cookies[name]; 
    if (!req.headers.cookie) return null; 
    const value = `; ${req.headers.cookie}`; 
    const parts = value.split(`; ${name}=`); 
    if (parts.length === 2) return parts.pop().split(';').shift(); 
    return null; 
}

async function checkUserAuth(req, res, next) { 
    if (req.session && req.session.userAccount) return next(); 
    const userId = getCookie(req, 'darkai_uid'); 
    if (userId) { 
        try { 
            const { data: user } = await supabase.from('dardcor_users').select('*').eq('id', userId).single(); 
            if (user) { 
                req.session.userAccount = user; 
                const tenYears = 1000 * 60 * 60 * 24 * 365 * 10; 
                req.session.cookie.expires = new Date(Date.now() + tenYears); 
                req.session.cookie.maxAge = tenYears; 
                return req.session.save(() => next()); 
            } 
        } catch (e) {
            sendDiscordError("Auth Middleware", e);
        } 
    } 
    if (req.xhr || req.headers.accept.indexOf('json') > -1) { 
        return res.status(401).json({ success: false, redirectUrl: '/darkai' }); 
    } 
    res.redirect('/darkai'); 
}
// ==================== DAFTAR RUTE ====================

// Home page - redirect jika sudah login
router.get('/', (req, res) => { 
    if ((req.session && req.session.userAccount) || getCookie(req, 'darkai_uid')) 
        return res.redirect('/darkaichat/darkai-ai'); 
    res.render('index', { user: null }); 
});

// Login page
router.get('/darkai', (req, res) => { 
    if ((req.session && req.session.userAccount) || getCookie(req, 'darkai_uid')) 
        return res.redirect('/darkaichat/darkai-ai'); 
    res.render('darkai', { error: null }); 
});

// Register page
router.get('/register', (req, res) => { 
    if ((req.session && req.session.userAccount) || getCookie(req, 'darkai_uid')) 
        return res.redirect('/darkaichat/darkai-ai'); 
    res.render('register', { error: null }); 
});
// Halaman Settings
router.get('/darkaichat/setting', checkUserAuth, (req, res) => {
    res.render('darkaichat/setting', { user: req.session.userAccount });
});
// ==================== VERIFIKASI OTP ====================
// Halaman verifikasi OTP (TANPA proteksi session)
router.get('/verify-otp', (req, res) => {
    res.render('verify', { email: req.query.email });
});

// POST verify-otp sudah ditangani di routes/auth.js
// Tidak perlu ada POST verify-otp di sini

// ==================== LOGIN DENGAN EMAIL/PASSWORD ====================
router.post('/darkai-login', authLimiter, async (req, res) => { 
    let { email, password } = req.body; 
    try { 
        const { data: user } = await supabase
            .from('dardcor_users')
            .select('*')
            .eq('email', email.trim().toLowerCase())
            .single(); 
            
        if (!user || !await bcrypt.compare(password, user.password)) {
            return res.status(400).json({ success: false, message: 'Login gagal.' }); 
        }
        
        req.session.userAccount = user; 
        const tenYears = 1000 * 60 * 60 * 24 * 365 * 10; 
        req.session.cookie.expires = new Date(Date.now() + tenYears); 
        req.session.cookie.maxAge = tenYears; 
        res.cookie('darkai_uid', user.id, { 
            maxAge: tenYears, 
            httpOnly: true, 
            secure: false, 
            sameSite: 'lax' 
        }); 
        
        req.session.save((err) => { 
            if (err) { 
                sendDiscordError("Session Save Login", err); 
                return res.status(500).json({ success: false }); 
            } 
            res.status(200).json({ success: true, redirectUrl: '/darkaichat/darkai-ai' }); 
        }); 
    } catch (err) { 
        sendDiscordError("Login Route", err); 
        res.status(500).json({ success: false }); 
    } 
});

// Logout
router.get('/darkai-logout', (req, res) => { 
    res.clearCookie('darkai_uid'); 
    req.session.destroy(() => { 
        res.clearCookie('connect.sid'); 
        res.redirect('/darkai'); 
    }); 
});

// ==================== REGISTER TANPA OTP (DINONAKTIFKAN) ====================
// Endpoint POST /register lama sudah dinonaktifkan
// Sekarang pakai routes/auth.js untuk OTP

// ==================== PROFILE ====================
router.get('/darkaichat/profile', checkUserAuth, (req, res) => { 
    res.render('darkaichat/profile', { user: req.session.userAccount, success: null, error: null }); 
});

router.post('/darkai/profile/update', checkUserAuth, upload.single('profile_image'), async (req, res) => { 
    const userId = req.session.userAccount.id; 
    let updates = { username: req.body.username }; 
    try { 
        if (req.body.password && req.body.password.trim() !== "") { 
            if (req.body.password !== req.body.confirm_password) 
                return res.render('darkaichat/profile', { user: req.session.userAccount, error: "Password beda.", success: null }); 
            updates.password = await bcrypt.hash(req.body.password.trim(), 12); 
        } 
        if (req.file) { 
            const fileBuffer = fs.readFileSync(req.file.path);
            const fileName = `${userId}-${Date.now()}.${req.file.originalname.split('.').pop()}`; 
            await supabase.storage.from('avatars').upload(fileName, fileBuffer, { contentType: req.file.mimetype, upsert: true }); 
            const { data } = supabase.storage.from('avatars').getPublicUrl(fileName); 
            updates.profile_image = data.publicUrl; 
            fs.unlink(req.file.path, () => {});
        } 
        const { data } = await supabase.from('dardcor_users').update(updates).eq('id', userId).select().single(); 
        req.session.userAccount = data; 
        req.session.save(() => { 
            res.render('darkaichat/profile', { user: data, success: "Sukses!", error: null }); 
        }); 
    } catch (err) { 
        sendDiscordError("Profile Update", err);
        if (req.file && req.file.path) fs.unlink(req.file.path, () => {});
        res.render('darkaichat/profile', { user: req.session.userAccount, error: err.message, success: null }); 
    } 
});

// ==================== CHAT ====================
router.get('/darkaichat/darkai-ai', checkUserAuth, (req, res) => { 
    res.redirect(`/darkaichat/darkai-ai/${uuidv4()}`); 
});

router.get('/darkaichat/darkai-ai/:conversationId', checkUserAuth, async (req, res) => { 
    const userId = req.session.userAccount.id; 
    const requestedId = req.params.conversationId; 
    try { 
        const { data: conversationList } = await supabase
            .from('conversations')
            .select('*')
            .eq('user_id', userId)
            .order('updated_at', { ascending: false }); 
            
        let activeId = requestedId; 
        if (!activeId || activeId.length < 10) { 
            activeId = uuidv4(); 
            return res.redirect(`/darkaichat/darkai-ai/${activeId}`); 
        } 
        
        const { data: activeChatHistory } = await supabase
            .from('history_chat')
            .select('*')
            .eq('conversation_id', activeId)
            .order('created_at', { ascending: true }); 
            
        req.session.currentConversationId = activeId; 
        res.render('darkaichat/layout', { 
            user: req.session.userAccount, 
            chatHistory: activeChatHistory || [], 
            conversationList: conversationList || [], 
            activeConversationId: activeId, 
            contentPage: 'darkai-ai' 
        }); 
    } catch (err) { 
        sendDiscordError("Load Chat UI", err);
        res.redirect('/darkai'); 
    } 
});

router.get('/api/chat/:conversationId', checkUserAuth, async (req, res) => { 
    const userId = req.session.userAccount.id; 
    try { 
        const { data: history } = await supabase
            .from('history_chat')
            .select('*')
            .eq('conversation_id', req.params.conversationId)
            .eq('user_id', userId)
            .order('created_at', { ascending: true }); 

        if (history && history.length > 0) {
            await Promise.all(history.map(async (msg) => {
                if (msg.file_metadata && Array.isArray(msg.file_metadata)) {
                    const updatedFiles = await Promise.all(msg.file_metadata.map(async (file) => {
                        if (file.storage_path) {
                            try {
                                const { data: signedData } = await supabase
                                    .storage
                                    .from('chat-attachments')
                                    .createSignedUrl(file.storage_path, 3600);
                                
                                if (signedData && signedData.signedUrl) {
                                    file.url = signedData.signedUrl;
                                    file.path = signedData.signedUrl; 
                                    return file;
                                }
                            } catch (e) {}
                        }
                        return file;
                    }));
                    msg.file_metadata = updatedFiles;
                }
            }));
        }

        req.session.currentConversationId = req.params.conversationId; 
        req.session.save(); 
        res.json({ success: true, history: history || [] }); 
    } catch (err) { 
        sendDiscordError("API Chat History", err);
        res.status(500).json({ success: false }); 
    } 
});

// New chat
router.post('/darkaichat/ai/new-chat', checkUserAuth, (req, res) => { 
    req.session.currentConversationId = null; 
    req.session.save(() => { 
        res.json({ success: true, redirectUrl: `/darkaichat/darkai-ai/${uuidv4()}` }); 
    }); 
});

// Rename chat
router.post('/darkaichat/ai/rename-chat', checkUserAuth, async (req, res) => { 
    try { 
        await supabase.from('conversations')
            .update({ title: req.body.newTitle })
            .eq('id', req.body.conversationId)
            .eq('user_id', req.session.userAccount.id); 
        res.json({ success: true }); 
    } catch (error) { 
        sendDiscordError("Rename Chat", error); 
        res.status(500).json({ success: false }); 
    } 
});

// Delete chat
router.post('/darkaichat/ai/delete-chat-history', checkUserAuth, async (req, res) => { 
    try { 
        await supabase.from('conversations')
            .delete()
            .eq('id', req.body.conversationId)
            .eq('user_id', req.session.userAccount.id); 
        res.json({ success: true }); 
    } catch (error) { 
        sendDiscordError("Delete Chat", error); 
        res.status(500).json({ success: false }); 
    } 
});
// Halaman Jasa AI
router.get('/jasa-ai', (req, res) => {
    res.render('jasa-ai', { user: req.session?.userAccount || null });
});
// ==================== HALAMAN TOOLS ====================
router.get('/dorking', (req, res) => {
    res.render('dorking', { user: req.session?.userAccount || null });
});

router.get('/dbdump', (req, res) => {
    res.render('dbdump', { user: req.session?.userAccount || null });
});

router.get('/faq', (req, res) => {
    res.render('faq', { user: req.session?.userAccount || null });
});

router.get('/tentang', (req, res) => {
    res.render('tentang');
});

// ==================== FIREBASE AUTH (GOOGLE LOGIN) ====================
router.post('/auth/firebase', async (req, res) => {
    const { email, displayName, photoURL } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    try {
        let { data: user } = await supabase
            .from('dardcor_users')
            .select('*')
            .eq('email', email)
            .maybeSingle();

        if (!user) {
            const newUser = {
                email,
                username: displayName || email.split('@')[0],
                password: 'FIREBASE_GOOGLE_AUTH',
                profile_image: photoURL && photoURL.length > 10 ? photoURL : null
            };
            const { data: inserted, error: insertError } = await supabase
                .from('dardcor_users')
                .insert([newUser])
                .select()
                .single();

            if (insertError) throw insertError;
            user = inserted;
        }

        req.session.userAccount = user;
        const tenYears = 1000 * 60 * 60 * 24 * 365 * 10;
        req.session.cookie.expires = new Date(Date.now() + tenYears);
        req.session.cookie.maxAge = tenYears;
        res.cookie('darkai_uid', user.id, { maxAge: tenYears, httpOnly: true, secure: false, sameSite: 'lax' });

        req.session.save(() => {
            res.json({ success: true, redirectUrl: '/darkaichat/darkai-ai' });
        });
    } catch (err) {
        console.error('Firebase auth error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==================== CHAT STREAM (AI) ====================
router.post('/darkaichat/ai/chat-stream', uploadMiddleware, async (req, res) => {
    req.socket.setTimeout(0);
    req.setTimeout(0);

    const userId = req.session?.userAccount?.id || 'test-user';
    let message = req.body.message ? req.body.message.trim() : "";
    const uploadedFiles = req.files || [];
    let conversationId = req.body.conversationId || uuidv4();
    const useWebSearch = req.body.useWebSearch === 'true';

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let botMessageId = null;
    let fullResponse = "";
    let isStreamCompleted = false;

    req.on('close', async () => {
        if (!isStreamCompleted && botMessageId && fullResponse) {
            try {
                await supabase.from('history_chat').update({ message: fullResponse }).eq('id', botMessageId);
            } catch(e) {}
        }
        uploadedFiles.forEach(file => {
            if (file.path) fs.unlink(file.path, () => {});
        });
    });

    try {
        const { data: convCheck } = await supabase.from('conversations').select('id').eq('id', conversationId).single();
        if (!convCheck) await supabase.from('conversations').insert({ id: conversationId, user_id: userId, title: message.substring(0, 30) });
        else await supabase.from('conversations').update({ updated_at: new Date() }).eq('id', conversationId);

        await supabase.from('history_chat').insert({
            user_id: userId,
            conversation_id: conversationId,
            role: 'user',
            message: message
        });

        const { data: botMsg } = await supabase.from('history_chat').insert({
            user_id: userId,
            conversation_id: conversationId,
            role: 'bot',
            message: ''
        }).select('id').single();
        if (botMsg) botMessageId = botMsg.id;

        const { data: historyData } = await supabase.from('history_chat')
            .select('role, message')
            .eq('conversation_id', conversationId)
            .order('created_at', { ascending: true });

        // Gabungkan isi file ke pesan agar AI bisa membaca
        let fileContent = "";
        if (uploadedFiles && uploadedFiles.length > 0) {
            for (const file of uploadedFiles) {
                try {
                    const buffer = fs.readFileSync(file.path);
                    fileContent += `\n[FILE: ${file.originalname}]\n${buffer.toString('utf-8')}\n`;
                    fs.unlinkSync(file.path);
                } catch (e) {}
            }
        }

        if (fileContent) {
            message = `[FILE CONTENTS]\n${fileContent}\n[END FILE]\n\nUSER: ${message}`;
        }

        const stream = await handleChatStream(message, [], historyData, { userId: userId });
        for await (const chunk of stream) {
            const text = chunk.text();
            fullResponse += text;
            res.write(`event: message\ndata: ${JSON.stringify({ chunk: text })}\n\n`);
        }

        isStreamCompleted = true;
        if (botMessageId) await supabase.from('history_chat').update({ message: fullResponse }).eq('id', botMessageId);
        res.write(`event: message\ndata: ${JSON.stringify({ done: true })}\n\n`);
        res.end();

    } catch (error) {
        sendDiscordError("Chat Stream Error", error);
        uploadedFiles.forEach(file => {
            if (file.path && fs.existsSync(file.path)) fs.unlink(file.path, () => {});
        });
        if (botMessageId) {
            const busyMsg = "MHP Dark AI sedang sibuk.";
            await supabase.from('history_chat').update({ message: busyMsg }).eq('id', botMessageId);
            res.write(`event: message\ndata: ${JSON.stringify({ chunk: busyMsg })}\n\n`);
            res.write(`event: message\ndata: ${JSON.stringify({ done: true })}\n\n`);
        } else {
            res.write(`event: error\ndata: ${JSON.stringify({ error: "Terjadi kesalahan server." })}\n\n`);
        }
        res.end();
    }
});
router.post('/darkaichat/ai/store-preview', async (req, res) => { 
    const previewId = uuidv4(); 
    try { 
        await supabase.from('previews_website').insert({ 
            id: previewId, 
            user_id: req.session?.userAccount?.id || 'anonymous', 
            code: req.body.code, 
            type: req.body.type || 'website' 
        }); 
        res.json({ success: true, previewId }); 
    } catch (error) { 
        res.status(500).json({ success: false }); 
    } 
});

router.get('/darkaichat/darkai-ai/preview/:id', async (req, res) => { 
    try { 
        const { data } = await supabase.from('previews_website').select('code').eq('id', req.params.id).single(); 
        if (!data) return res.status(404).send('Not Found'); 
        res.setHeader('Content-Type', 'text/html'); 
        res.send(data.code); 
    } catch (err) { 
        res.status(500).send("Error"); 
    } 
});
// ==================== PROJECT FILES ====================
router.get('/api/project/files', checkUserAuth, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('project_files')
            .select('*')
            .eq('user_id', req.session.userAccount.id);
        if (error) throw error;
        res.json({ success: true, files: data || [] });
    } catch (e) {
        console.error('Project files error:', e.message);
        res.status(500).json({ success: false, error: e.message });
    }
});

router.post('/api/project/save', checkUserAuth, async (req, res) => {
    const { name, content, language, is_folder, path } = req.body;
    if (!name) return res.status(400).json({ success: false, error: 'Nama file diperlukan' });
    
    try {
        const { error } = await supabase
            .from('project_files')
            .upsert({
                user_id: req.session.userAccount.id,
                name,
                content: content || '',
                language: language || 'plaintext',
                is_folder: is_folder || false,
                path: path || 'root',
                updated_at: new Date()
            }, { onConflict: 'user_id, name, path' });
            
        if (error) throw error;
        res.json({ success: true });
    } catch (e) {
        console.error('Project save error:', e.message);
        res.status(500).json({ success: false, error: e.message });
    }
});

router.post('/api/project/delete', checkUserAuth, async (req, res) => {
    const { name, path } = req.body;
    if (!name) return res.status(400).json({ success: false, error: 'Nama file diperlukan' });
    
    try {
        const { error } = await supabase
            .from('project_files')
            .delete()
            .match({ 
                user_id: req.session.userAccount.id, 
                name, 
                path: path || 'root' 
            });
            
        if (error) throw error;
        res.json({ success: true });
    } catch (e) {
        console.error('Project delete error:', e.message);
        res.status(500).json({ success: false, error: e.message });
    }
});
// ==================== DIAGRAM VIEWER ====================
router.get('/darkaichat/darkai-ai/diagram/:id', checkUserAuth, async (req, res) => {
    try {
        const { data } = await supabase
            .from('previews_website')
            .select('code')
            .eq('id', req.params.id)
            .single();
            
        if (!data) return res.status(404).send('Not Found');
        
        const codeBase64 = Buffer.from(data.code).toString('base64');
        res.render('darkaichat/diagram', { code: codeBase64 });
    } catch (err) {
        console.error('Diagram view error:', err.message);
        res.status(500).send('Error loading diagram');
    }
});
module.exports = router;
