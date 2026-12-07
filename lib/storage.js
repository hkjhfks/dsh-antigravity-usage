import { existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
export const CURRENCY_RATES_FROM_USD = {
    USD: {
        symbol: '$',
        rate: 1,
        label: 'USD ($)'
    },
    CNY: {
        symbol: '¥',
        rate: 7.25,
        label: 'CNY (¥)'
    },
    EUR: {
        symbol: '€',
        rate: 0.92,
        label: 'EUR (€)'
    },
    JPY: {
        symbol: '¥',
        rate: 154,
        label: 'JPY (¥)'
    },
    GBP: {
        symbol: '£',
        rate: 0.79,
        label: 'GBP (£)'
    },
    HKD: {
        symbol: 'HK$',
        rate: 7.78,
        label: 'HKD (HK$)'
    },
    TWD: {
        symbol: 'NT$',
        rate: 32.5,
        label: 'TWD (NT$)'
    }
};
export const SUBSCRIPTION_PLANS = {
    free: {
        name: 'Free',
        monthlyUsd: 0
    },
    pro: {
        name: 'Google AI Pro',
        monthlyUsd: 19.99
    },
    ultra: {
        name: 'Google AI Ultra',
        monthlyUsd: 249.99
    },
    custom: {
        name: 'Custom',
        monthlyUsd: 20
    }
};
export function resolveDshHome(override) {
    if (override && override.trim().length > 0) return override.trim();
    if (process.env['DSH_HOME'] && process.env['DSH_HOME'].trim().length > 0) {
        return process.env['DSH_HOME'].trim();
    }
    return join(homedir(), '.dsh');
}
export function resolvePluginDataDir(dshHome) {
    return join(resolveDshHome(dshHome), 'data', 'dsh-antigravity-usage');
}
export function defaultSettings() {
    return {
        mergeLocalAgyCli: false,
        localAgyCliDir: join(homedir(), '.gemini', 'antigravity-cli'),
        planId: 'pro',
        customMonthlyPriceUsd: 20,
        currency: 'USD',
        exchangeRateToUsd: 1
    };
}
export function normalizeSettings(raw) {
    const base = defaultSettings();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
    const rec = raw;
    const planIdRaw = typeof rec['planId'] === 'string' ? rec['planId'] : base.planId;
    const planId = planIdRaw === 'free' || planIdRaw === 'pro' || planIdRaw === 'ultra' || planIdRaw === 'custom' ? planIdRaw : base.planId;
    const currencyRaw = typeof rec['currency'] === 'string' ? rec['currency'].toUpperCase() : base.currency;
    const currency = currencyRaw in CURRENCY_RATES_FROM_USD ? currencyRaw : base.currency;
    const customMonthlyPriceUsd = typeof rec['customMonthlyPriceUsd'] === 'number' && Number.isFinite(rec['customMonthlyPriceUsd']) && rec['customMonthlyPriceUsd'] >= 0 ? Math.min(100_000, Math.round(rec['customMonthlyPriceUsd'] * 100) / 100) : base.customMonthlyPriceUsd;
    const defaultRate = CURRENCY_RATES_FROM_USD[currency].rate;
    const exchangeRateToUsd = typeof rec['exchangeRateToUsd'] === 'number' && Number.isFinite(rec['exchangeRateToUsd']) && rec['exchangeRateToUsd'] > 0 ? Math.min(10_000, rec['exchangeRateToUsd']) : defaultRate;
    return {
        mergeLocalAgyCli: typeof rec['mergeLocalAgyCli'] === 'boolean' ? rec['mergeLocalAgyCli'] : base.mergeLocalAgyCli,
        localAgyCliDir: typeof rec['localAgyCliDir'] === 'string' && rec['localAgyCliDir'].trim().length > 0 ? rec['localAgyCliDir'].trim() : base.localAgyCliDir,
        planId,
        customMonthlyPriceUsd,
        currency,
        exchangeRateToUsd
    };
}
export function readJsonSafe(filePath, fallback) {
    try {
        if (!existsSync(filePath)) return fallback;
        const raw = readFileSync(filePath, 'utf8');
        if (!raw.trim()) return fallback;
        return JSON.parse(raw);
    } catch  {
        return fallback;
    }
}
export function writeJsonAtomic(filePath, data) {
    const dir = dirname(filePath);
    mkdirSync(dir, {
        recursive: true
    });
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    try {
        writeFileSync(tmpPath, JSON.stringify(data), 'utf8');
        renameSync(tmpPath, filePath);
    } catch (err) {
        try {
            if (existsSync(tmpPath)) unlinkSync(tmpPath);
        } catch  {}
        throw err;
    }
}
export function fileSizeSafe(filePath) {
    try {
        return statSync(filePath).size;
    } catch  {
        return 0;
    }
}
export class UsageStorage {
    dataDir;
    archivePath;
    calibrationPath;
    settingsPath;
    constructor(dataDir){
        this.dataDir = dataDir ?? resolvePluginDataDir();
        this.archivePath = join(this.dataDir, 'archive-v1.json');
        this.calibrationPath = join(this.dataDir, 'quota-calibration.json');
        this.settingsPath = join(this.dataDir, 'settings.json');
    }
    loadSettings() {
        return normalizeSettings(readJsonSafe(this.settingsPath, null));
    }
    saveSettings(patch) {
        const current = this.loadSettings();
        const mergedRaw = {
            ...current,
            ...patch
        };
        if (patch.currency && patch.currency !== current.currency && patch.exchangeRateToUsd === undefined) {
            const code = patch.currency.toUpperCase();
            if (code in CURRENCY_RATES_FROM_USD) {
                mergedRaw['exchangeRateToUsd'] = CURRENCY_RATES_FROM_USD[code].rate;
            }
        }
        const next = normalizeSettings(mergedRaw);
        writeJsonAtomic(this.settingsPath, next);
        return next;
    }
    loadArchive() {
        const empty = {
            version: 1,
            updatedAt: 0,
            agyDbs: {},
            dshSessions: {}
        };
        const parsed = readJsonSafe(this.archivePath, null);
        if (!parsed || parsed.version !== 1) return empty;
        return {
            version: 1,
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
            agyDbs: parsed.agyDbs && typeof parsed.agyDbs === 'object' ? parsed.agyDbs : {},
            dshSessions: parsed.dshSessions && typeof parsed.dshSessions === 'object' ? parsed.dshSessions : {}
        };
    }
    saveArchive(archive) {
        archive.updatedAt = Date.now();
        writeJsonAtomic(this.archivePath, archive);
    }
    loadCalibration() {
        const empty = {
            version: 2,
            updatedAt: 0,
            entries: {}
        };
        const parsed = readJsonSafe(this.calibrationPath, null);
        if (!parsed || parsed.version !== 2) return empty;
        return {
            version: 2,
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
            entries: parsed.entries && typeof parsed.entries === 'object' ? parsed.entries : {}
        };
    }
    saveCalibration(cal) {
        cal.updatedAt = Date.now();
        writeJsonAtomic(this.calibrationPath, cal);
    }
    archiveBytes() {
        return fileSizeSafe(this.archivePath);
    }
}


//# sourceURL=storage.ts