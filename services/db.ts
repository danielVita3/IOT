import Dexie, { Table } from 'dexie';

export interface SensorRecord {
    id?: number;
    topic: string;
    value: number;
    timestamp: number;
}

export class SmartGarageDB extends Dexie {
    readings!: Table<SensorRecord, number>;

    constructor() {
        super('SmartGarageDB');
        (this as any).version(1).stores({
            readings: '++id, topic, timestamp'
        });
    }
}

export const db = new SmartGarageDB();

/**
 * Save a new reading to the database
 */
export const saveReading = async (topic: string, value: number) => {
    try {
        await db.readings.add({
            topic,
            value,
            timestamp: Date.now()
        });
    } catch (error) {
        console.error("Errore salvataggio DB:", error);
    }
};

/**
 * Get readings for a specific topic within a time range (in hours)
 */
export const getHistoryByTopic = async (topic: string, hours: number = 24): Promise<SensorRecord[]> => {
    // If hours is 0 or negative, return all data (use with caution on huge datasets)
    if (hours <= 0) {
         return await db.readings
            .where('topic').equals(topic)
            .sortBy('timestamp');
    }

    const cutoffTime = Date.now() - (hours * 60 * 60 * 1000);
    return await db.readings
        .where('topic').equals(topic)
        .and(record => record.timestamp >= cutoffTime)
        .sortBy('timestamp');
};

/**
 * Clear old data to prevent DB from getting too huge (keeps last 30 days)
 */
export const pruneOldData = async () => {
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    await db.readings.where('timestamp').below(thirtyDaysAgo).delete();
};