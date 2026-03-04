import { StravaClient } from "./dist/strava-client.js";
import fs from "fs";
import dotenv from "dotenv";
dotenv.config();

async function run() {
    try {
        const client = new StravaClient();
        const athlete = await client.get("/athlete");
        const stats = await client.get(`/athletes/${athlete.id}/stats`);
        const activities = await client.get("/athlete/activities", { per_page: 5 });

        const data = {
            athlete,
            stats,
            recent_activities: activities
        };

        fs.writeFileSync("athlete_coach_context.json", JSON.stringify(data, null, 2), "utf-8");
        console.log("SUCCESS: Data exported to athlete_coach_context.json");
    } catch (err) {
        console.error("Error:", err.message);
        process.exit(1);
    }
}

run();
