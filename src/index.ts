import dotenv from 'dotenv';
import { redis } from './redis.js'
import { saveContentVersion } from './db.js';

dotenv.config();

const STREAM = "autosave:stream";
const GROUP = "autosave-group";
const CONSUMER = `worker-${process.pid}`;

async function startWorker() {
    try {
        await redis.xgroup('CREATE', STREAM, GROUP, '$', 'MKSTREAM');
        console.log("Created consumer group (or it existed).");
    } catch (err: any) {
        if (err.message.includes('BUSYGROUP')) {
            console.log("Consumer group exists.");
        } else {
            console.error("Failed to create consumer group:", err);
        }
    }

    console.log("Autosave worker started");

    while (true) {
        try {
            const response = await (redis as any).xreadgroup(
                "GROUP",
                GROUP,
                CONSUMER,
                "BLOCK",
                "5000",
                "COUNT",
                "10",
                "STREAMS",
                STREAM,
                ">"
            );

            if (!response) continue;

            const streamEntry = response[0];
            if (!streamEntry) continue;
            const [, messages] = streamEntry as any;

            for (const [id, fields] of messages) {
                if (!fields || fields.length < 2) continue;
                const rawData = fields[1];
                if (!rawData) continue;
                const data = JSON.parse(rawData);
                console.log("data", data.snapShort)

                try {
                    await saveContentVersion(data.id, data.snapShort, data.message, data.contentId);

                    // ACK first
                    await redis.xack(STREAM, GROUP, id);

                    // Then delete (optional but you want it)
                    await redis.xdel(STREAM, id);

                    console.log(`Saved & deleted message ${id}`);
                } catch (err) {
                    console.error("DB write failed, will retry", err);
                    // DO NOT ACK → message stays pending
                }
            }
        } catch (err) {
            console.error("Worker loop error", err);
            await new Promise(r => setTimeout(r, 1000));
        }
    }
}

startWorker();
