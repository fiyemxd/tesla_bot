import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const STATE_FILE = join(__dirname, 'state.json');

/**
 * Son bilinen durumu yükler
 * @returns {Promise<{available: boolean, lastCheck: string|null}>}
 */
export async function loadState() {
  try {
    const data = await fs.readFile(STATE_FILE, 'utf-8');
    const state = JSON.parse(data);
    return {
      available: state.available || false,
      lastCheck: state.lastCheck || null
    };
  } catch (error) {
    // Dosya yoksa veya okunamazsa varsayılan durum döndür
    if (error.code === 'ENOENT') {
      return {
        available: false,
        lastCheck: null
      };
    }
    throw error;
  }
}

/**
 * Durumu kaydeder
 * @param {boolean} available - Mevcut durum
 * @returns {Promise<void>}
 */
export async function saveState(available) {
  const state = {
    available,
    lastCheck: new Date().toISOString()
  };
  
  await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

/**
 * Durum değişikliğini kontrol eder
 * @param {boolean} newAvailable - Yeni durum
 * @param {boolean} oldAvailable - Eski durum
 * @returns {boolean} true = durum değişti (UNAVAILABLE → AVAILABLE)
 */
export function hasStateChanged(newAvailable, oldAvailable) {
  // Sadece UNAVAILABLE → AVAILABLE geçişini bildir
  return !oldAvailable && newAvailable;
}

