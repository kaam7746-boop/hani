/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// ذاكرة احتياطية للبيانات المحلية في حال عدم سماح المتصفح أو بيئة الـ iFrame بالوصول إلى Storage
const memoryStorage: Record<string, string> = {};

export const safeLocalStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn(`LocalStorage reading error for key "${key}", falling back to memory.`, e);
      return memoryStorage[key] || null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn(`LocalStorage writing error for key "${key}", falling back to memory.`, e);
      memoryStorage[key] = value;
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn(`LocalStorage deletion error for key "${key}", falling back to memory.`, e);
      delete memoryStorage[key];
    }
  }
};

const sessionMemoryStorage: Record<string, string> = {};

export const safeSessionStorage = {
  getItem: (key: string): string | null => {
    try {
      return sessionStorage.getItem(key);
    } catch (e) {
      console.warn(`SessionStorage reading error for key "${key}", falling back to memory.`, e);
      return sessionMemoryStorage[key] || null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      sessionStorage.setItem(key, value);
    } catch (e) {
      console.warn(`SessionStorage writing error for key "${key}", falling back to memory.`, e);
      sessionMemoryStorage[key] = value;
    }
  },
  removeItem: (key: string): void => {
    try {
      sessionStorage.removeItem(key);
    } catch (e) {
      console.warn(`SessionStorage deletion error for key "${key}", falling back to memory.`, e);
      delete sessionMemoryStorage[key];
    }
  }
};
