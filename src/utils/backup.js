// utils/backup.js
import { BACKUP_KEY, BACKUP_HISTORY_KEY, APP_VERSION } from '../constants/config.js';
import { loadData, saveData } from './storage.js';
import { validateBackup } from '../helpers/validation.js';
import { toast } from './toast.js';

export class BackupManager {
  constructor(store) {
    this.store = store;
  }

  /**
   * Create a full backup
   * @param {string} label - Optional label for the backup
   * @returns {Object} Backup object
   */
  createBackup(label = '') {
    try {
      const data = this.store.exportData();
      const backup = {
        version: this.store.schemaVersion || 2,
        appVersion: APP_VERSION,
        timestamp: new Date().toISOString(),
        label: label || 'Auto Backup',
        data: data,
        checksum: this.generateChecksum(data)
      };

      // Save current backup
      saveData(BACKUP_KEY, backup);

      // Add to history
      const history = loadData(BACKUP_HISTORY_KEY) || [];
      history.push({
        ...backup,
        id: Date.now().toString(36)
      });
      
      // Keep only last 20 backups
      if (history.length > 20) {
        history.splice(0, history.length - 20);
      }
      
      saveData(BACKUP_HISTORY_KEY, history);

      return backup;
    } catch (error) {
      console.error('Failed to create backup:', error);
      toast('ব্যাকআপ তৈরি ব্যর্থ', 'err');
      return null;
    }
  }

  /**
   * Restore from a backup
   * @param {Object} backupData - Backup data to restore
   * @returns {boolean}
   */
  restoreBackup(backupData) {
    try {
      // Validate backup
      const validation = validateBackup(backupData);
      if (!validation.valid) {
        toast(`ভুল ব্যাকআপ: ${validation.errors.join(', ')}`, 'err');
        return false;
      }

      // Check if data format is compatible
      if (backupData.version > this.store.schemaVersion) {
        toast('এই ব্যাকআপ নতুন ভার্সনের। প্রথমে অ্যাপ আপডেট করুন।', 'err');
        return false;
      }

      // Restore data
      this.store.importData(backupData.data);
      toast('✅ ব্যাকআপ রিস্টোর হয়েছে', 'ok');
      return true;
    } catch (error) {
      console.error('Failed to restore backup:', error);
      toast('ব্যাকআপ রিস্টোর ব্যর্থ', 'err');
      return false;
    }
  }

  /**
   * Get backup history
   * @returns {Array}
   */
  getBackupHistory() {
    return loadData(BACKUP_HISTORY_KEY) || [];
  }

  /**
   * Delete a backup from history
   * @param {string} id - Backup ID
   * @returns {boolean}
   */
  deleteBackup(id) {
    try {
      const history = this.getBackupHistory();
      const filtered = history.filter(b => b.id !== id);
      saveData(BACKUP_HISTORY_KEY, filtered);
      return true;
    } catch (error) {
      console.error('Failed to delete backup:', error);
      return false;
    }
  }

  /**
   * Download backup as JSON file
   * @param {Object} backup - Backup object
   */
  downloadBackup(backup) {
    try {
      const json = JSON.stringify(backup, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hisabnikash_backup_${backup.timestamp.slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast('✅ ব্যাকআপ ডাউনলোড হয়েছে', 'ok');
    } catch (error) {
      console.error('Failed to download backup:', error);
      toast('ডাউনলোড ব্যর্থ', 'err');
    }
  }

  /**
   * Import backup from file
   * @param {File} file - Backup file
   * @returns {Promise<Object>}
   */
  importBackupFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const backup = JSON.parse(e.target.result);
          const validation = validateBackup(backup);
          if (!validation.valid) {
            reject(new Error(validation.errors.join(', ')));
            return;
          }
          resolve(backup);
        } catch (error) {
          reject(new Error('ফাইল সঠিক নয়'));
        }
      };
      reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
      reader.readAsText(file);
    });
  }

  /**
   * Generate a checksum for data
   * @param {Object} data - Data to checksum
   * @returns {string}
   */
  generateChecksum(data) {
    try {
      return btoa(JSON.stringify(data)).slice(0, 20);
    } catch (error) {
      return Date.now().toString(36);
    }
  }

  /**
   * Schedule automatic backup
   * @param {number} interval - Interval in milliseconds
   */
  scheduleAutoBackup(interval = 300000) { // 5 minutes default
    setInterval(() => {
      this.createBackup('Auto Backup');
    }, interval);
  }

  /**
   * Get backup statistics
   * @returns {Object}
   */
  getStats() {
    const history = this.getBackupHistory();
    const latest = history.length > 0 ? history[history.length - 1] : null;
    
    return {
      totalBackups: history.length,
      latestBackup: latest ? latest.timestamp : null,
      hasBackup: latest !== null,
      lastBackupAge: latest ? Math.floor((Date.now() - new Date(latest.timestamp)) / 86400000) + ' days' : 'N/A'
    };
  }
}