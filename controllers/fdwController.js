const supabase = require('../config/supabase');
const mysql = require('mysql2/promise');
const { Pool } = require('pg');

// ========== 1. TAMBAH KONEKSI ==========
async function addConnection(userId, connName, dbType, host, port, dbName, username, password) {
    if (!connName || !dbType || !host || !port || !dbName) {
        return { success: false, error: 'Semua field wajib diisi' };
    }

    // Test koneksi dulu
    try {
        if (dbType === 'mysql') {
            const conn = await mysql.createConnection({ host, port, database: dbName, user: username, password, connectTimeout: 5000 });
            await conn.end();
        } else if (dbType === 'postgresql') {
            const pool = new Pool({ host, port, database: dbName, user: username, password, connectionTimeoutMillis: 5000 });
            const client = await pool.connect();
            client.release();
            await pool.end();
        } else {
            return { success: false, error: 'Tipe database tidak didukung. Gunakan mysql atau postgresql' };
        }
    } catch (e) {
        return { success: false, error: `Gagal konek: ${e.message}` };
    }

    // Simpan ke Supabase
    const { data, error } = await supabase
        .from('fdw_connections')
        .upsert({ user_id: userId, name: connName, db_type: dbType, host, port: parseInt(port), database: dbName, username, password })
        .select()
        .single();

    if (error) return { success: false, error: error.message };
    return { success: true, message: `✅ Koneksi '${connName}' berhasil ditambahkan!`, connection: data };
}

// ========== 2. LIST KONEKSI ==========
async function listConnections(userId) {
    const { data, error } = await supabase
        .from('fdw_connections')
        .select('id, name, db_type, host, port, database, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) return { success: false, error: error.message };
    if (!data || data.length === 0) return { success: true, connections: [], message: 'Belum ada koneksi FDW.' };
    return { success: true, connections: data };
}

// ========== 3. HAPUS KONEKSI ==========
async function removeConnection(userId, connName) {
    const { error } = await supabase
        .from('fdw_connections')
        .delete()
        .eq('user_id', userId)
        .eq('name', connName);

    if (error) return { success: false, error: error.message };
    return { success: true, message: `🗑️ Koneksi '${connName}' dihapus.` };
}

// ========== 4. EKSEKUSI QUERY ==========
async function executeQuery(userId, connName, query) {
    if (!query) return { success: false, error: 'Query SQL diperlukan' };

    // Ambil koneksi dari Supabase
    const { data: conn, error } = await supabase
        .from('fdw_connections')
        .select('*')
        .eq('user_id', userId)
        .eq('name', connName)
        .single();

    if (error || !conn) return { success: false, error: `Koneksi '${connName}' tidak ditemukan.` };

    try {
        let result;
        if (conn.db_type === 'mysql') {
            const connection = await mysql.createConnection({
                host: conn.host, port: conn.port, database: conn.database,
                user: conn.username, password: conn.password, connectTimeout: 10000
            });
            const [rows] = await connection.execute(query);
            await connection.end();
            result = { rows, rowCount: rows.length };
        } else if (conn.db_type === 'postgresql') {
            const pool = new Pool({
                host: conn.host, port: conn.port, database: conn.database,
                user: conn.username, password: conn.password, connectionTimeoutMillis: 10000
            });
            const client = await pool.connect();
            const res = await client.query(query);
            client.release();
            await pool.end();
            result = { rows: res.rows, rowCount: res.rowCount };
        } else {
            return { success: false, error: 'Tipe database tidak didukung.' };
        }

        // Batasi output biar tidak terlalu panjang
        const rows = result.rows.slice(0, 50);
        return { success: true, rows, rowCount: result.rowCount };
    } catch (e) {
        return { success: false, error: `Query gagal: ${e.message}` };
    }
}

module.exports = { addConnection, listConnections, removeConnection, executeQuery };
