const axios = require('axios');
const fs = require('fs');
const https = require('https');

function formatSize(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
}

async function curlRequest(req, res) {
    const { method, url, headers, data, cookies, insecure, timeout, followRedirect, silent, verbose, saveHeaders } = req.body;
    if (!url) return res.status(400).json({ error: 'URL diperlukan!' });
    
    try {
        const config = {
            method: (method || 'GET').toLowerCase(),
            url: url,
            headers: { 'User-Agent': 'Mozilla/5.0', ...(headers || {}) },
            timeout: timeout || 15000,
            maxRedirects: followRedirect ? 10 : 0,
            validateStatus: (s) => s < 600
        };
        if (data) { try { config.data = JSON.parse(data); } catch { config.data = data; } }
        if (cookies) config.headers['Cookie'] = cookies;
        if (insecure) config.httpsAgent = new https.Agent({ rejectUnauthorized: false });
        
        const response = await axios(config);
        
        let savedHeaderPath = null;
        if (saveHeaders) {
            const headerDir = '/storage/emulated/0/Download/MHP_Headers';
            if (!fs.existsSync(headerDir)) fs.mkdirSync(headerDir, { recursive: true });
            savedHeaderPath = `${headerDir}/headers_${Date.now()}.txt`;
            let ht = `HTTP/${response.status} ${response.statusText}\n`;
            for (const [k, v] of Object.entries(response.headers)) ht += `${k}: ${v}\n`;
            fs.writeFileSync(savedHeaderPath, ht);
        }
        
        if (silent) return res.json({ success: true, silent: true, status: response.status, size: JSON.stringify(response.data).length });
        
        let result = { success: true, status: response.status, statusText: response.statusText, size: JSON.stringify(response.data).length, redirectCount: response.request?._redirectable?._redirectCount || 0 };
        if (verbose) result.verbose = { method: config.method.toUpperCase(), url, requestHeaders: config.headers, responseHeaders: response.headers, redirectCount: result.redirectCount, timeout: timeout || 15000 };
        if (saveHeaders) result.savedHeaders = savedHeaderPath;
        if (!verbose) { result.headers = response.headers; result.data = response.data; }
        
        return res.json(result);
    } catch (e) {
        return res.json({ success: false, error: e.message, status: e.response?.status });
    }
}

async function checkApiKey(req, res) {
    const { provider, key } = req.body;
    if (!provider || !key) return res.status(400).json({ error: 'Provider & API key diperlukan!' });
    
    try {
        if (provider === 'openrouter') {
            const r = await axios.get('https://openrouter.ai/api/v1/models', { headers: { 'Authorization': `Bearer ${key}` }, timeout: 10000 });
            const all = r.data?.data || [];
            const free = all.filter(m => m.id.includes('free'));
            return res.json({ success: true, provider: 'openrouter', total: all.length, free: free.length, free_models: free.slice(0, 20).map(m => m.id) });
        }
        if (provider === 'gemini') {
            const r = await axios.get(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`, { timeout: 10000 });
            return res.json({ success: true, provider: 'gemini', total: r.data?.models?.length || 0 });
        }
        if (provider === 'openai') {
            await axios.get('https://api.openai.com/v1/models', { headers: { 'Authorization': `Bearer ${key}` }, timeout: 10000 });
            return res.json({ success: true, provider: 'openai' });
        }
        return res.json({ success: false, error: 'Provider tidak dikenal' });
    } catch (e) {
        return res.json({ success: false, error: e.response?.data?.error || e.message, status: e.response?.status || 500 });
    }
}

async function uploadFile(req, res) {
    const { url, file } = req.body;
    if (!url || !file) return res.json({ error: 'URL & file path diperlukan!' });
    if (!fs.existsSync(file)) return res.json({ error: 'File tidak ditemukan!' });
    
    try {
        const FormData = require('form-data');
        const form = new FormData();
        form.append('file', fs.createReadStream(file));
        const response = await axios.post(url, form, { headers: form.getHeaders(), timeout: 30000 });
        return res.json({ success: true, status: response.status, data: response.data });
    } catch (e) {
        return res.json({ success: false, error: e.message });
    }
}
async function downloadFile(req, res) {
    const { url, filename } = req.body;
    if (!url) return res.json({ success: false, error: 'URL diperlukan!' });
    
    try {
        const response = await axios.get(url, {
            responseType: 'stream',
            timeout: 30000,
            headers: { 'User-Agent': 'Mozilla/5.0' },
            maxRedirects: 5
        });
        
        let outputFilename = filename;
        if (!outputFilename) {
            const urlPath = new URL(url).pathname;
            outputFilename = urlPath.split('/').pop() || 'download';
        }
        
        const downloadDir = '/storage/emulated/0/Download/MHP_Downloads';
        if (!fs.existsSync(downloadDir)) fs.mkdirSync(downloadDir, { recursive: true });
        
        const filePath = `${downloadDir}/${outputFilename}`;
        const writer = fs.createWriteStream(filePath);
        
        response.data.pipe(writer);
        
        await new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
            setTimeout(() => reject(new Error('Timeout')), 30000);
        });
        
        const stats = fs.statSync(filePath);
        
        // RETURN YANG BENER!
        return res.json({
            success: true,
            filename: outputFilename,
            filepath: filePath,
            size: stats.size,
            size_formatted: formatSize(stats.size)
        });
        
    } catch (e) {
        return res.json({ success: false, error: e.message });
    }
}
module.exports = { curlRequest, checkApiKey, uploadFile, downloadFile };
