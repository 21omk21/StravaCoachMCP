#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { getStravaClient } from "./strava-client.js";
import { registerAthleteTools } from "./tools/athlete.js";
import { registerActivityTools } from "./tools/activities.js";
import { registerRouteTools } from "./tools/routes.js";
import { registerSegmentTools } from "./tools/segments.js";

async function main() {
    // Authenticate with Strava — opens browser login if no tokens exist
    const client = getStravaClient();
    await client.authenticate();

    const server = new McpServer({
        name: "strava-mcp-server",
        version: "1.0.0",
    });

    // Register all tool groups
    registerAthleteTools(server);
    registerActivityTools(server);
    registerRouteTools(server);
    registerSegmentTools(server);

    // Connect via stdio transport
    const transport = new StdioServerTransport();
    await server.connect(transport);

    console.error("Strava MCP Server running on stdio");
}

main().catch((error) => {
    console.error("Fatal error starting Strava MCP Server:", error);
    process.exit(1);
});
