import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getStravaClient } from "../strava-client.js";

/**
 * Register athlete-related tools on the MCP server.
 */
export function registerAthleteTools(server: McpServer): void {
    const client = getStravaClient();

    // ─── Ping Tool (Troubleshooting) ───────────────────────────────────
    server.tool(
        "ping",
        "A simple tool to verify the MCP server is connected and responding. Returns a 'pong' message.",
        {},
        async () => {
            return {
                content: [
                    {
                        type: "text" as const,
                        text: "pong! Strava MCP server is alive and responding.",
                    },
                ],
            };
        }
    );

    // ─── Get Athlete Profile ────────────────────────────────────────────
    server.tool(
        "get_athlete_profile",
        "Returns the authenticated athlete's profile including name, weight, FTP, location, clubs, and bio.",
        {},
        async () => {
            try {
                const athlete = await client.get("/athlete");
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(athlete, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error fetching athlete profile: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );

    // ─── Get Athlete Stats ──────────────────────────────────────────────
    server.tool(
        "get_athlete_stats",
        "Returns the athlete's activity statistics — all-time, year-to-date, and recent totals for ride, run, and swim (distance, count, elevation gain, moving time).",
        {
            athlete_id: z
                .number()
                .optional()
                .describe(
                    "Athlete ID. If omitted, auto-detects from the authenticated athlete."
                ),
        },
        async ({ athlete_id }) => {
            try {
                const id = athlete_id ?? (await client.getAthleteId());
                const stats = await client.get(`/athletes/${id}/stats`);
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(stats, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error fetching athlete stats: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );

    // ─── Get Athlete Zones ──────────────────────────────────────────────
    server.tool(
        "get_athlete_zones",
        "Returns the authenticated athlete's heart rate and power zone boundaries. Useful for understanding training intensity distribution.",
        {},
        async () => {
            try {
                const zones = await client.get("/athlete/zones");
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
                            text: `Error fetching athlete zones: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );
}
