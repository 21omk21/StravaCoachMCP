import { StravaClient } from "./dist/strava-client.js";
import dotenv from "dotenv";
dotenv.config();

async function run() {
    try {
        const client = new StravaClient();
        const activities = await client.get("/athlete/activities", { per_page: 1 });

        if (activities.length === 0) {
            console.log("No activities found.");
            return;
        }

        const lastActivity = activities[0];
        const details = await client.get(`/activities/${lastActivity.id}`);
        console.log(JSON.stringify(details, null, 2));
    } catch (err) {
        console.error("Error:", err.message);
        process.exit(1);
    }
}

run();
