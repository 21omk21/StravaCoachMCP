import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getStravaClient } from "../strava-client.js";

/**
 * Register route-related tools on the MCP server.
 */
export function registerRouteTools(server: McpServer): void {
    const client = getStravaClient();

    // ─── List Routes ───────────────────────────────────────────────────
    server.tool(
        "list_routes",
        "Returns a paginated list of routes created by the authenticated athlete — including name, distance, elevation gain, and type (ride/run).",
        {
            page: z.number().optional().describe("Page number (default: 1)."),
            per_page: z
                .number()
                .optional()
                .describe("Number of items per page (default: 30)."),
        },
        async ({ page, per_page }) => {
            try {
                const athleteId = await client.getAthleteId();
                const routes = await client.get(`/athletes/${athleteId}/routes`, {
                    page,
                    per_page,
                });
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(routes, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error listing routes: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );

    // ─── Get Route ─────────────────────────────────────────────────────
    server.tool(
        "get_route",
        "Returns detailed information for a specific route by ID — distance, elevation gain, description, estimated moving time, sub_type, segments, and waypoints.",
        {
            route_id: z.number().describe("The Strava route ID."),
        },
        async ({ route_id }) => {
            try {
                const route = await client.get(`/routes/${route_id}`);
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(route, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error fetching route: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );
}
