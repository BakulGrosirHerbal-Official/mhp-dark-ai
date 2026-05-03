const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

const INTIP_DIR = '/storage/emulated/0/Download/MHP_Intip';

// Deteksi Teknologi
const TECH_PATTERNS = {
    'WordPress': /wp-content|wp-includes|wp-json/i,
    'Joomla': /joomla|com_content/i,
    'Drupal': /drupal|sites\/default/i,
    'Laravel': /laravel|artisan|csrf-token/i,
    'React': /react|__REACT_DEVTOOLS__/i,
    'Vue.js': /vue|v-bind|v-if/i,
    'Angular': /angular|ng-app/i,
    'jQuery': /jquery/i,
    'Bootstrap': /bootstrap/i,
    'Tailwind': /tailwind/i,
    'Cloudflare': /cloudflare/i
};

function saveJSON(url, data) {
    try {
        if (!fs.existsSync(INTIP_DIR)) fs.mkdirSync(INTIP_DIR, { recursive: true });
        const hostname = new URL(url).hostname;
        const ts = new Date().toISOString().replace(/[:.]/g, '-');
        const filepath = path.join(INTIP_DIR, `${hostname}_${ts}.json`);
        fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
        return filepath;
    } catch (e) { return null; }
}

function saveFullHTML(url, html) {
    try {
        if (!fs.existsSync(INTIP_DIR)) fs.mkdirSync(INTIP_DIR, { recursive: true });
        const hostname = new URL(url).hostname;
        const ts = new Date().toISOString().replace(/[:.]/g, '-');
        const filepath = path.join(INTIP_DIR, `${hostname}_${ts}.html`);
        fs.writeFileSync(filepath, html);
        return filepath;
    } catch (e) { return null; }
}

async function intipSource(targetUrl) {
    let url = targetUrl.trim();
    if (!url.startsWith('http')) url = 'https://' + url;

    try {
        const res = await axios.get(url, {
            timeout: 15000,
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MHPBot/1.0)' },
            maxRedirects: 5
        });

        const source = res.data;
        const $ = cheerio.load(source);

        // Info dasar
        const title = $('title').text().trim() || 'Tidak ada';
        const metaDesc = $('meta[name="description"]').attr('content') || 'Tidak ada';

        // Scripts
        const scripts = [];
        $('script[src]').each((i, el) => { const s = $(el).attr('src'); if (s) scripts.push(s); });

        // CSS
        const css = [];
        $('link[rel="stylesheet"]').each((i, el) => { const h = $(el).attr('href'); if (h) css.push(h); });

        // Links
        const internal = [], external = [];
        $('a[href]').each((i, el) => {
            const h = $(el).attr('href');
            if (!h || h === '#' || h.startsWith('javascript')) return;
            if (h.startsWith('http') || h.startsWith('//')) external.push(h);
            else if (h.startsWith('/') || h.startsWith('.')) internal.push(h);
        });

        // Forms
        const forms = [];
        $('form').each((i, el) => {
            forms.push({
                action: $(el).attr('action') || 'Tidak ada',
                method: ($(el).attr('method') || 'GET').toUpperCase(),
                inputs: $(el).find('input').length,
                names: $(el).find('input[name]').map((j, inp) => $(inp).attr('name')).get()
            });
        });

        // Teknologi
        const tech = [];
        for (const [t, p] of Object.entries(TECH_PATTERNS)) {
            if (p.test(source)) tech.push(t);
        }

        // Rekomendasi
        const rek = [];
        if (forms.length > 0) rek.push('💉 Ada form → coba /sqlscan ' + url);
        if (source.includes('upload') || source.includes('file')) rek.push('📤 Ada upload → coba /uploadscan ' + url);
        if (source.includes('.env')) rek.push('🔑 Ada .env → coba /dbdump ' + url);

        // Simpan file
        const resultData = { url, size: source.length, title, description: metaDesc, scripts: [...new Set(scripts)], css: [...new Set(css)], internalLinks: [...new Set(internal)], externalLinks: [...new Set(external)], forms: forms.slice(0, 10), technology: tech, rekomendasi: rek };
        
        const jsonPath = saveJSON(url, resultData);
        const htmlPath = saveFullHTML(url, source);

        return {
            success: true,
            ...resultData,
            internalLinks: [...new Set(internal)].slice(0, 50),
            externalLinks: [...new Set(external)].slice(0, 30),
            saved_to: jsonPath,
            html_saved: htmlPath,
            sourcePreview: source.substring(0, 3000),
            sourceFullPath: htmlPath
        };

    } catch (e) {
        return { success: false, error: e.message };
    }
}

module.exports = { intipSource };
