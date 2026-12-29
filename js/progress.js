const STORAGE_KEY = 'fuel_transfer_campaign_v1';

/**
 * Persists campaign progression (unlocked and completed levels) in localStorage.
 */
export class ProgressManager {
  /**
   * @param {number} totalLevels
   */
  constructor(totalLevels) {
    this.totalLevels = totalLevels;
    this.data = this._load();
  }

  _defaultData() {
    return {
      unlockedLevel: 1, // 1-based highest unlocked level
      completedLevels: [], // 1-based completed level IDs
      lastLevelIndex: 0, // 0-based index of last played level
    };
  }

  _load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return this._defaultData();

      const parsed = JSON.parse(raw);
      const unlocked = Number.isInteger(parsed.unlockedLevel)
        ? Math.max(1, Math.min(this.totalLevels, parsed.unlockedLevel))
        : 1;
      const completed = Array.isArray(parsed.completedLevels)
        ? [...new Set(parsed.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= this.totalLevels))]
        : [];
      const lastIdx = Number.isInteger(parsed.lastLevelIndex)
        ? Math.max(0, Math.min(unlocked - 1, parsed.lastLevelIndex))
        : 0;

      return {
        unlockedLevel: unlocked,
        completedLevels: completed,
        lastLevelIndex: lastIdx,
      };
    } catch {
      return this._defaultData();
    }
  }

  _save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota/privacy errors so gameplay continues cleanly
    }
  }

  /**
   * @param {number} levelId 1-based level ID
   * @returns {boolean}
   */
  isUnlocked(levelId) {
    return levelId >= 1 && levelId <= this.data.unlockedLevel;
  }

  /**
   * @param {number} levelId 1-based level ID
   * @returns {boolean}
   */
  isCompleted(levelId) {
    return this.data.completedLevels.includes(levelId);
  }

  /**
   * Records that a level was started/entered without shrinking unlocked progress.
   * @param {number} levelIndex 0-based level index
   */
  setLastLevel(levelIndex) {
    if (levelIndex >= 0 && levelIndex < this.data.unlockedLevel) {
      this.data.lastLevelIndex = levelIndex;
      this._save();
    }
  }

  /**
   * Marks a level as completed and unlocks the next level.
   * @param {number} levelId 1-based level ID
   */
  markCompleted(levelId) {
    if (!this.data.completedLevels.includes(levelId)) {
      this.data.completedLevels.push(levelId);
    }
    if (levelId >= this.data.unlockedLevel && levelId < this.totalLevels) {
      this.data.unlockedLevel = levelId + 1;
    }
    this._save();
  }

  /**
   * @returns {number} 0-based index of the last played level
   */
  getLastLevelIndex() {
    return Math.max(0, Math.min(this.data.unlockedLevel - 1, this.data.lastLevelIndex));
  }

  /**
   * @returns {number}
   */
  getUnlockedCount() {
    return this.data.unlockedLevel;
  }

  /**
   * Resets campaign progression back to level 1.
   */
  resetAll() {
    this.data = this._defaultData();
    this._save();
  }
}
