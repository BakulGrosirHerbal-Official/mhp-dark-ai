const supabase = require('../config/supabase');

// ========== API KEYS ==========

// Ambil semua API key user
async function getAPIKeys(userId) {
    const { data, error } = await supabase
        .from('user_api_keys')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });
    if (error) return { error: error.message };
    return { keys: data || [] };
}

// Tambah API key baru
async function addAPIKey(userId, name, apiKey, provider) {
    if (!name || !apiKey) return { error: 'Nama dan API key diperlukan' };
    
    // Deteksi provider dari key
    let detectedProvider = provider || 'openrouter';
    if (!provider) {
        if (apiKey.startsWith('AIza') || apiKey.startsWith('sk-')) detectedProvider = 'gemini';
        else if (apiKey.startsWith('sk-or-')) detectedProvider = 'openrouter';
    }
    
    // Kalau ini key pertama, jadikan default
    const { data: existing } = await supabase
        .from('user_api_keys')
        .select('id')
        .eq('user_id', userId);
    const isDefault = !existing || existing.length === 0;
    
    const { data, error } = await supabase
        .from('user_api_keys')
        .insert({
            user_id: userId,
            name,
            api_key: apiKey,
            provider: detectedProvider,
            is_default: isDefault
        })
        .select()
        .single();
    
    if (error) return { error: error.message };
    return { success: true, key: data };
}

// Set key sebagai default
async function setDefaultKey(userId, keyId) {
    // Hapus default lama
    await supabase.from('user_api_keys').update({ is_default: false }).eq('user_id', userId);
    // Set default baru
    const { data, error } = await supabase
        .from('user_api_keys')
        .update({ is_default: true, updated_at: new Date() })
        .eq('id', keyId)
        .eq('user_id', userId)
        .select()
        .single();
    if (error) return { error: error.message };
    return { success: true, key: data };
}

// Hapus API key
async function deleteAPIKey(userId, keyId) {
    const { error } = await supabase
        .from('user_api_keys')
        .delete()
        .eq('id', keyId)
        .eq('user_id', userId);
    if (error) return { error: error.message };
    return { success: true };
}

// ========== PROMPT & MODEL ==========

async function getUserSettings(userId) {
    const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
    if (error) return { error: error.message };
    return data || { system_instruction: '', model: 'deepseek/deepseek-chat' };
}

async function savePrompt(userId, systemInstruction) {
    const { data, error } = await supabase
        .from('user_settings')
        .upsert({ user_id: userId, system_instruction: systemInstruction || '', updated_at: new Date() }, { onConflict: 'user_id' })
        .select().single();
    if (error) return { error: error.message };
    return { success: true };
}

async function saveModel(userId, modelName) {
    const { data, error } = await supabase
        .from('user_settings')
        .upsert({ user_id: userId, model: modelName || 'deepseek/deepseek-chat', updated_at: new Date() }, { onConflict: 'user_id' })
        .select().single();
    if (error) return { error: error.message };
    return { success: true };
}

module.exports = { getAPIKeys, addAPIKey, setDefaultKey, deleteAPIKey, getUserSettings, savePrompt, saveModel };
