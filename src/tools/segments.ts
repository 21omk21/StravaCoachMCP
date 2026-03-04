import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getStravaClient } from "../strava-client.js";

/**
 * Register segment-related tools on the MCP server.
 */
export function registerSegmentTools(server: McpServer): void {
    const client = getStravaClient();

    // ─── List Starred Segments ─────────────────────────────────────────
    server.tool(
        "list_starred_segments",
        "Returns the authenticated athlete's starred (bookmarked) segments — name, distance, average grade, climb category, and more.",
        {
            page: z.number().optional().describe("Page number (default: 1)."),
            per_page: z
                .number()
                .optional()
                .describe("Number of items per page (default: 30)."),
        },
        async ({ page, per_page }) => {
            try {
                const segments = await client.get("/segments/starred", {
                    page,
                    per_page,
                });
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(segments, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error listing starred segments: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );

    // ─── Get Segment ───────────────────────────────────────────────────
    server.tool(
        "get_segment",
        "Returns detailed information for a specific segment by ID — distance, average grade, maximum grade, elevation (high/low), climb category, total effort count, athlete's segment effort count, and star count.",
        {
            segment_id: z.number().describe("The Strava segment ID."),
        },
        async ({ segment_id }) => {
            try {
                const segment = await client.get(`/segments/${segment_id}`);
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(segment, null, 2),
                        },
                    ],
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error fetching segment: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                    isError: true,
                };
            }
        }
    );
}
