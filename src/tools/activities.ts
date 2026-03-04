import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getStravaClient } from "../strava-client.js";

/**
 * Register activity-related tools on the MCP server.
 */
export function registerActivityTools(server: McpServer): void {
    const client = getStravaClient();

    // ─── List Activities ────────────────────────────────────────────────
    server.tool(
        "list_activities",
        "Returns a paginated list of the authenticated athlete's activities. Use 'before' and 'after' to filter by date range. Great for reviewing training history.",
        {
            before: z
                .number()
                .optional()
                .describe(
                    "Only return activities before this epoch timestamp (seconds)."
                ),
            after: z
                .number()
                .optional()
                .describe(
                    "Only return activities after this epoch timestamp (seconds)."
                ),
            page: z.number().optional().describe("Page number (default: 1)."),
            per_page: z
                .number()
                .optional()
                .describe("Number of items per page (default: 30, max: 200)."),
        },
        async ({ before, after, page, per_page }) => {
            try {
                const activities = await client.get("/athlete/activities", {
                    before,
                    after,
                    page,
                    per_page,
                });
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(activities, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error listing activities: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );

    // ─── Get Activity ──────────────────────────────────────────────────
    server.tool(
        "get_activity",
        "Returns detailed information for a specific activity by ID — distance, moving time, elapsed time, pace, heart rate, power, calories, segments, gear, and more.",
        {
            activity_id: z.number().describe("The Strava activity ID."),
            include_all_efforts: z
                .boolean()
                .optional()
                .describe(
                    "Include all segment efforts (default: false). Set to true for full segment analysis."
                ),
        },
        async ({ activity_id, include_all_efforts }) => {
            try {
                const activity = await client.get(`/activities/${activity_id}`, {
                    include_all_efforts,
                });
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(activity, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error fetching activity: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );

    // ─── Get Activity Laps ─────────────────────────────────────────────
    server.tool(
        "get_activity_laps",
        "Returns lap-by-lap splits for an activity — each lap's distance, elapsed time, moving time, average speed, average HR, average cadence, and more.",
        {
            activity_id: z.number().describe("The Strava activity ID."),
        },
        async ({ activity_id }) => {
            try {
                const laps = await client.get(`/activities/${activity_id}/laps`);
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(laps, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error fetching activity laps: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );

    // ─── Get Activity Zones ────────────────────────────────────────────
    server.tool(
        "get_activity_zones",
        "Returns the time-in-zone distribution for an activity — how many seconds were spent in each heart rate and/or power zone.",
        {
            activity_id: z.number().describe("The Strava activity ID."),
        },
        async ({ activity_id }) => {
            try {
                const zones = await client.get(`/activities/${activity_id}/zones`);
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(zones, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error fetching activity zones: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );

    // ─── Get Activity Streams ──────────────────────────────────────────
    server.tool(
        "get_activity_streams",
        "Returns time-series data streams for an activity. Available stream types: time, distance, latlng, altitude, velocity_smooth, heartrate, cadence, watts, temp, moving, grade_smooth. Returns second-by-second data for deep analysis.",
        {
            activity_id: z.number().describe("The Strava activity ID."),
            stream_types: z
                .array(
                    z.enum([
                        "time",
                        "distance",
                        "latlng",
                        "altitude",
                        "velocity_smooth",
                        "heartrate",
                        "cadence",
                        "watts",
                        "temp",
                        "moving",
                        "grade_smooth",
                    ])
                )
                .optional()
                .describe(
                    "Which data streams to return. Defaults to all available streams."
                ),
        },
        async ({ activity_id, stream_types }) => {
            try {
                const keys = stream_types?.length
                    ? stream_types.join(",")
                    : "time,distance,latlng,altitude,velocity_smooth,heartrate,cadence,watts,temp,moving,grade_smooth";

                const streams = await client.get(
                    `/activities/${activity_id}/streams`,
                    {
                        keys,
                        key_by_type: true,
                    }
                );
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(streams, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error fetching activity streams: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );
}
