// ========================================
// DORKING DATABASE - MHP DARK AI
// ========================================

const DORK_CATEGORIES = {
    "🔐 Password & Credentials": [
        'intitle:"index of" ".env"',
        'intitle:"index of" "wp-config.php"',
        'intitle:"index of" "config.php"',
        'intitle:"index of" "settings.py"',
        'intitle:"index of" "backup.sql"',
        'intitle:"index of" "credentials.txt"',
        'intitle:"index of" "passwords.txt"',
        'intitle:"index of" ".htpasswd"',
        'intitle:"index of" "id_rsa"',
        'intitle:"index of" "AWS_ACCESS_KEY"',
        'filetype:env "DB_PASSWORD"',
        'filetype:env "APP_KEY"',
        'filetype:env "SECRET"',
        'filetype:json "api_key"',
        'filetype:json "password"',
        'filetype:json "token"',
        'filetype:yml "password"',
        'filetype:yaml "secret"',
        'filetype:ini "DB_PASSWORD"',
        'filetype:config "password"',
        'filetype:txt "password"',
        'filetype:txt "username"',
        'filetype:txt "api_key"',
        'filetype:txt "token"'
    ],
    
    "💳 VCC & Carding": [
        '"vcc" "txt" filetype:txt',
        '"cc dump" filetype:txt',
        '"fullz" filetype:txt',
        '"bin list" filetype:txt',
        'intitle:"carding tutorial" filetype:pdf',
        'filetype:log "credit card"',
        'filetype:log "card number"',
        'filetype:log "cvv"',
        'filetype:csv "credit card"',
        'intext:"VISA" "MasterCard"',
        'intext:"card number" "expiry"'
    ],
    
    "🐚 Web Shell & Backdoor": [
        'intitle:"index of" "c99.php"',
        'intitle:"index of" "r57.php"',
        'intitle:"index of" "wso.php"',
        'intitle:"index of" "b374k.php"',
        'intitle:"index of" "shell.php"',
        'intitle:"index of" "uploader.php"',
        'intitle:"index of" "webshell"',
        'intitle:"c99shell"',
        'intitle:"r57shell"',
        'intitle:"b374k"',
        'intitle:"wso"',
        'inurl:shell.php',
        'inurl:c99.php',
        'inurl:r57.php',
        'inurl:wso.php',
        'inurl:cmd.php',
        'inurl:uploader.php',
        'intext:"c99shell"',
        'intext:"r57shell"',
        'intext:"webshell"'
    ],
    
    "📁 Directory Listing": [
        'intitle:"index of"',
        'intitle:"index of" "parent directory"',
        'intitle:"index of" "uploads"',
        'intitle:"index of" "backup"',
        'intitle:"index of" "admin"',
        'intitle:"index of" "logs"',
        'intitle:"index of" ".git"',
        'intitle:"index of" "storage"',
        'intitle:"index of" "database"',
        'intitle:"index of" "robots.txt"',
        'intitle:"index of" "sitemap.xml"',
        'intext:"Index of /"',
        'intext:"Directory listing"'
    ],
    
    "🛢️ Database & SQL": [
        'intitle:"index of" "mysql.sql"',
        'intitle:"index of" "phpmyadmin"',
        'intitle:"index of" "dump.sql"',
        'intitle:"index of" "database.sql"',
        '"sql dump" filetype:sql',
        '"database backup" filetype:sql',
        'filetype:sql inurl:backup',
        'filetype:sql inurl:dump',
        'filetype:sql "INSERT INTO `users`"',
        'filetype:sql "CREATE TABLE `users`"',
        'filetype:sql "password"'
    ],
    
    "🌐 CMS & Frameworks": [
        'intitle:"index of" "wp-config.php"',
        'intitle:"index of" "configuration.php"',
        'intitle:"index of" ".env"',
        'intitle:"index of" "settings.php"',
        'inurl:wp-admin',
        'inurl:administrator',
        'intext:"Powered by Laravel"',
        'intext:"WordPress"',
        'intext:"Drupal"',
        'intext:"Joomla"',
        'intext:"Magento"'
    ],
    
    "🔌 Admin Panel & Login": [
        'inurl:admin',
        'inurl:login',
        'inurl:phpmyadmin',
        'inurl:pma',
        'inurl:webmail',
        'inurl:cpanel',
        'inurl:dashboard',
        'inurl:manager',
        'inurl:backend',
        'inurl:console',
        'intext:"cPanel"',
        'intext:"WHMCS"',
        'intext:"Adminer"'
    ],
    
    "📧 Email & Communication": [
        'intitle:"index of" "roundcube"',
        'intitle:"index of" "webmail"',
        '"@gmail.com" filetype:txt',
        '"@yahoo.com" filetype:txt'
    ],
    
    "🎥 Media & Files": [
        'intitle:"index of" "*.mp4"',
        'intitle:"index of" "*.pdf"',
        'intitle:"index of" "*.zip"',
        'filetype:pdf "confidential"',
        'filetype:xlsx "password"',
        'filetype:doc "confidential"'
    ],
    
    "🔑 API & Tokens": [
        'intitle:"swagger" "api"',
        'inurl:swagger.json',
        'inurl:openapi.json',
        'inurl:graphql',
        'inurl:/api/v1',
        'filetype:json "access_token"',
        'filetype:json "jwt"',
        'filetype:txt "Bearer"',
        'intext:"api_key" filetype:env',
        'intext:"SECRET_KEY"',
        'intext:"JWT_SECRET"'
    ],
    
    "💣 Backup & Sensitif": [
        'filetype:zip inurl:backup',
        'filetype:tar inurl:backup',
        'filetype:gz inurl:backup',
        'filetype:sql.zip',
        'filetype:log inurl:logs',
        'filetype:log "error"',
        'filetype:log "Exception"',
        'intitle:"index of" "error_log"',
        'intitle:"index of" "debug.log"'
    ]
};

// Export untuk digunakan di chat
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DORK_CATEGORIES };
}

