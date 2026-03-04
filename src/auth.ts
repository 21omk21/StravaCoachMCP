import http from "node:http";
import { URL } from "node:url";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKENS_PATH = path.join(__dirname, "..", "tokens.json");

const STRAVA_AUTH_URL = "https://www.strava.com/oauth/authorize";
const STRAVA_TOKEN_URL = "https://www.strava.com/oauth/token";
const REDIRECT_PORT = 8914;
const REDIRECT_URI = `http://localhost:${REDIRECT_PORT}/callback`;
const SCOPES = "activity:read_all,profile:read_all,read_all";

export interface StoredTokens {
    access_token: string;
    refresh_token: string;
    expires_at: number;
}

/**
 * Load saved tokens from disk.
 */
export function loadTokens(): StoredTokens | null {
    try {
        if (fs.existsSync(TOKENS_PATH)) {
            const data = fs.readFileSync(TOKENS_PATH, "utf-8");
            return JSON.parse(data) as StoredTokens;
        }
    } catch {
        // File corrupt or missing — treat as no tokens
    }
    return null;
}

/**
 * Save tokens to disk for future sessions.
 */
export function saveTokens(tokens: StoredTokens): void {
    fs.writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2), "utf-8");
}

/**
 * Open a URL in the user's default browser (cross-platform).
 */
async function openBrowser(url: string): Promise<void> {
    const { exec } = await import("node:child_process");

    const command =
        process.platform === "win32"
            ? `start "" "${url}"`
            : process.platform === "darwin"
                ? `open "${url}"`
                : `xdg-open "${url}"`;

    return new Promise((resolve, reject) => {
        exec(command, (error) => {
            if (error) reject(error);
            else resolve();
        });
    });
}

/**
 * Success page HTML shown after login completes.
 */
function successHtml(): string {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Strava MCP — Authenticated!</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex; justify-content: center; align-items: center;
      min-height: 100vh; margin: 0;
      background: linear-gradient(135deg, #fc4c02 0%, #ff6b35 100%);
      color: white;
    }
    .card {
      text-align: center; padding: 3rem;
      background: rgba(255,255,255,0.15); border-radius: 1rem;
      backdrop-filter: blur(10px);
    }
    h1 { font-size: 2rem; margin-bottom: 0.5rem; }
    p { font-size: 1.1rem; opacity: 0.9; }
    .check { font-size: 4rem; margin-bottom: 1rem; }
  </style>
</head>
<body>
  <div class="card">
    <div class="check">✅</div>
    <h1>Authenticated!</h1>
    <p>Your Strava MCP server is now connected.<br>You can close this tab.</p>
  </div>
</body>
</html>`;
}

/**
 * Run the interactive OAuth flow:
 * 1. Start a local HTTP server to catch the callback
 * 2. Open the Strava authorization page in the browser
 * 3. Exchange the code for tokens
 * 4. Save tokens to disk
 */
export async function runOAuthFlow(
    clientId: string,
    clientSecret: string
): Promise<StoredTokens> {
    return new Promise((resolve, reject) => {
        const server = http.createServer(async (req, res) => {
            try {
                const url = new URL(req.url ?? "/", `http://localhost:${REDIRECT_PORT}`);

                if (url.pathname !== "/callback") {
                    res.writeHead(404);
                    res.end("Not found");
                    return;
                }

                const code = url.searchParams.get("code");
                const error = url.searchParams.get("error");

                if (error) {
                    res.writeHead(400, { "Content-Type": "text/html" });
                    res.end(`<h1>Authorization denied</h1><p>${error}</p>`);
                    server.close();
                    reject(new Error(`Strava auth denied: ${error}`));
                    return;
                }

                if (!code) {
                    res.writeHead(400, { "Content-Type": "text/html" });
                    res.end(`<h1>Missing authorization code</h1>`);
                    server.close();
                    reject(new Error("No authorization code received"));
                    return;
                }

                // Exchange code for tokens
                const tokenResponse = await fetch(STRAVA_TOKEN_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        client_id: clientId,
                        client_secret: clientSecret,
                        code,
                        grant_type: "authorization_code",
                    }),
                });

                if (!tokenResponse.ok) {
                    const errorBody = await tokenResponse.text();
                    res.writeHead(500, { "Content-Type": "text/html" });
                    res.end(`<h1>Token exchange failed</h1><p>${errorBody}</p>`);
                    server.close();
                    reject(new Error(`Token exchange failed: ${errorBody}`));
                    return;
                }

                const data = (await tokenResponse.json()) as {
                    access_token: string;
                    refresh_token: string;
                    expires_at: number;
                };

                const tokens: StoredTokens = {
                    access_token: data.access_token,
                    refresh_token: data.refresh_token,
                    expires_at: data.expires_at,
                };

                saveTokens(tokens);

                // Show success page
                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(successHtml());

                server.close();
                resolve(tokens);
            } catch (err) {
                res.writeHead(500);
                res.end("Internal error");
                server.close();
                reject(err);
            }
        });

        server.listen(REDIRECT_PORT, async () => {
            const authUrl =
                `${STRAVA_AUTH_URL}?client_id=${clientId}` +
                `&response_type=code` +
                `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
                `&scope=${SCOPES}` +
                `&approval_prompt=auto`;

            console.error(
                `\n🔐 Opening Strava login in your browser...\n   If it doesn't open, visit:\n   ${authUrl}\n`
            );

            try {
                await openBrowser(authUrl);
            } catch {
                console.error(
                    "⚠️  Could not open browser automatically. Please open the URL above manually."
                );
            }
        });

        server.on("error", (err) => {
            reject(
                new Error(
                    `Could not start OAuth callback server on port ${REDIRECT_PORT}: ${err.message}`
                )
            );
        });
    });
}
