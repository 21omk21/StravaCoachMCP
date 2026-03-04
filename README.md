# 🏃 Strava MCP Server — Athlete Coach Data Layer

An MCP (Model Context Protocol) server that exposes your Strava data to LLMs, enabling AI-powered coaching and training analysis.

## What It Does

This server connects your Strava account to any MCP-compatible LLM client (like Claude Desktop) via **12 read-only tools**:

| Category | Tools | What You Get |
|----------|-------|-------------|
| **Athlete** | `get_athlete_profile`, `get_athlete_stats`, `get_athlete_zones` | Profile, all-time/YTD/recent stats, HR & power zones |
| **Activities** | `list_activities`, `get_activity`, `get_activity_laps`, `get_activity_zones`, `get_activity_streams` | Full training history with laps, zone breakdown, second-by-second data |
| **Routes** | `list_routes`, `get_route` | Saved routes with distance, elevation, waypoints |
| **Segments** | `list_starred_segments`, `get_segment` | Starred segments with grade, elevation, effort counts |

> **Read-only** — this server never creates, modifies, or deletes any Strava data.

---

## Setup

### 1. Create a Strava API Application

1. Go to [strava.com/settings/api](https://www.strava.com/settings/api)
2. Create an application with these settings:
   - **Application Name**: `My MCP Coach` (or anything you like)
   - **Category**: `Visualizer` or `Other`
   - **Club**: (Leave empty)
   - **Website**: `http://localhost`
   - **Application Description**: `Personal MCP server for activity analysis`
   - **Authorization Callback Domain**: `localhost` (This is **required** for the login flow)
3. Note your **Client ID** and **Client Secret** after saving.

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your Strava API app credentials:
```env
STRAVA_CLIENT_ID=12345
STRAVA_CLIENT_SECRET=abc123...
```

> **That's it!** You don't need to manually generate any tokens. The server handles authentication automatically.

### 3. Build & Run

```bash
npm install
npm run build
npm start
```

On first run, your **browser will open automatically** to the Strava login page. After you authorize the app, tokens are saved to `tokens.json` and reused for future sessions.

---

## How Authentication Works

```
First run:
  ┌────────────┐     ┌─────────────────┐     ┌──────────┐
  │ MCP Server │────▶│ Opens Browser   │────▶│ Strava   │
  │ starts     │     │ to Strava Login │     │ OAuth    │
  └────────────┘     └─────────────────┘     └──────────┘
                                                   │
                           ┌───────────────────────┘
                           ▼
                     ┌──────────────┐     ┌───────────────┐
                     │ localhost    │────▶│ tokens.json   │
                     │ callback     │     │ saved to disk │
                     └──────────────┘     └───────────────┘

Subsequent runs:
  ┌────────────┐     ┌───────────────┐
  │ MCP Server │────▶│ tokens.json   │──▶ auto-refreshes as needed
  │ starts     │     │ loaded        │
  └────────────┘     └───────────────┘
```

---

## Claude Desktop Configuration

Add this to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "strava": {
      "command": "node",
      "args": ["c:/Users/21omk/OneDrive/Desktop/MyAgent/dist/index.js"],
      "env": {
        "STRAVA_CLIENT_ID": "your_client_id",
        "STRAVA_CLIENT_SECRET": "your_client_secret"
      }
    }
  }
}
```

> **Note:** On first launch from Claude Desktop, the browser login will open. After that, `tokens.json` handles everything automatically.

---

## Testing with MCP Inspector

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

This opens a web UI where you can interactively test each tool.

---

## Example Coaching Prompts

Once connected, try asking your LLM:

- *"Analyze my last 10 runs and tell me if my pace is improving"*
- *"Look at my heart rate zones from yesterday's ride — was I overtraining?"*
- *"Compare my this month's stats to last month"*
- *"What's my longest ride this year and how did my power hold up?"*
- *"Look at my activity streams from my last run and analyze my cadence patterns"*

---

## Available Tools Reference

### Athlete
- **`get_athlete_profile`** — Name, weight, FTP, location, bio
- **`get_athlete_stats`** — All-time, YTD, and recent totals for ride/run/swim
- **`get_athlete_zones`** — Heart rate and power zone boundaries

### Activities
- **`list_activities`** — Paginated list with date filters (`before`/`after`)
- **`get_activity`** — Full details: distance, time, pace, HR, power, calories, segments
- **`get_activity_laps`** — Lap-by-lap splits
- **`get_activity_zones`** — Time-in-zone distribution (HR/power)
- **`get_activity_streams`** — Second-by-second data (HR, watts, cadence, altitude, speed, GPS, etc.)

### Routes
- **`list_routes`** — Athlete's saved routes
- **`get_route`** — Route details with distance, elevation, waypoints

### Segments
- **`list_starred_segments`** — Bookmarked segments
- **`get_segment`** — Segment details: grade, elevation, climb category, effort counts

---

## License

MIT
