const axios = require('axios');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

// Wordlist default
const DEFAULT_WORDLIST = path.join(__dirname, '../wordlists/common.txt');

// Fungsi brute-force directory
async function bruteDirectory(targetUrl, wordlistPath = null, maxThreads = 10) {
    const wordlistFile = wordlistPath || DEFAULT_WORDLIST;

    // Baca wordlist
    let words = [];
    try {
        const content = fs.readFileSync(wordlistFile, 'utf8');
        words = content.split('\n').map(w => w.trim()).filter(w => w && !w.startsWith('#'));
    } catch (e) {
        words = ['admin', 'backup', 'uploads', 'wp-admin', 'config', '.git', '.env'];
    }

    // Bersihkan URL target
    let baseUrl = targetUrl.trim();
    if (!baseUrl.startsWith('http')) baseUrl = 'http://' + baseUrl;
    if (!baseUrl.endsWith('/')) baseUrl += '/';

    console.log(`🔍 [BRUTE] Scanning ${baseUrl} with ${words.length} words`);

    const results = [];
    const batchSize = maxThreads;

    // Scan per batch
    for (let i = 0; i < words.length; i += batchSize) {
        const batch = words.slice(i, i + batchSize);
        const promises = batch.map(word => scanPath(baseUrl, word));
        const batchResults = await Promise.all(promises);
        results.push(...batchResults.filter(r => r !== null));

        // Progress
        if ((i + batchSize) % 50 === 0) {
            console.log(`   📊 Progress: ${i + batchSize}/${words.length}`);
        }
    }

    // Hapus duplikat
    const uniqueResults = [];
    const seen = new Set();
    for (const r of results) {
        const key = r.full_url;
        if (!seen.has(key)) {
            seen.add(key);
            uniqueResults.push(r);
        }
    }

    // Auto-crawl isi folder yang ditemukan
    const crawledFolders = [];
    for (const r of uniqueResults) {
        if (r.status === 200 || r.status === 301 || r.status === 302) {
            console.log(`   📂 Crawling: ${r.full_url}`);
            const content = await crawlDirectory(r.full_url);
            if (content.files.length > 0 || content.subfolders.length > 0) {
                crawledFolders.push({
                    folder: r.full_url,
                    files: content.files.slice(0, 20),
                    subfolders: content.subfolders.slice(0, 10)
                });
            }
        }
    }

    return {
        target: baseUrl,
        total_scanned: words.length,
        found: uniqueResults.length,
        results: uniqueResults.sort((a, b) => a.status - b.status),
        crawled: crawledFolders
    };
}

// Scan satu path
async function scanPath(baseUrl, word) {
    const url = baseUrl + word;
    try {
        const response = await axios.get(url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MHPBot/1.0)' },
            timeout: 5000,
            maxRedirects: 0,
            validateStatus: (status) => status < 500
        });

        const status = response.status;
        if (status === 200 || status === 403 || status === 301 || status === 302) {
            return {
                path: '/' + word,
                full_url: url,
                status: status,
                status_text: getStatusText(status)
            };
        }
    } catch (e) {
        if (e.response) {
            const status = e.response.status;
            if (status === 403 || status === 401) {
                return {
                    path: '/' + word,
                    full_url: url,
                    status: status,
                    status_text: getStatusText(status)
                };
            }
        }
    }
    return null;
}

// Crawl isi folder yang ditemukan
async function crawlDirectory(folderUrl) {
    try {
        const response = await axios.get(folderUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MHPBot/1.0)' },
            timeout: 8000,
            maxRedirects: 5
        });

        const html = response.data;
        const files = [];
        const subfolders = [];

        const $ = cheerio.load(html);
        $('a').each((i, el) => {
            const href = $(el).attr('href');
            const text = $(el).text().trim();
            if (href && text && href !== '../' && !href.startsWith('?') && !href.startsWith('/')) {
                const fullUrl = folderUrl + href;
                if (href.endsWith('/')) {
                    subfolders.push({ name: text, url: fullUrl });
                } else {
                    files.push({ name: text, url: fullUrl });
                }
            }
        });

        return { files, subfolders };
    } catch (e) {
        return { files: [], subfolders: [] };
    }
}

function getStatusText(status) {
    const texts = {
        200: 'OK (Accessible)',
        301: 'Moved Permanently',
        302: 'Found (Redirect)',
        403: 'Forbidden (Exists)',
        401: 'Unauthorized (Exists)'
    };
    return texts[status] || status.toString();
}

module.exports = { bruteDirectory };
