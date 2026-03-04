import dotenv from "dotenv";
dotenv.config();

import { loadTokens, saveTokens, runOAuthFlow, type StoredTokens } from "./auth.js";

interface TokenResponse {
    access_token: string;
    refresh_token: string;
    expires_at: number;
    expires_in: number;
    token_type: string;
}

const STRAVA_API_BASE = "https://www.strava.com/api/v3";
const STRAVA_TOKEN_URL = "https://www.strava.com/oauth/token";

export class StravaClient {
    private accessToken: string | null = null;
    private refreshToken: string | null = null;
    private expiresAt: number = 0;

    private clientId: string;
    private clientSecret: string;

    constructor() {
        const clientId = process.env.STRAVA_CLIENT_ID;
        const clientSecret = process.env.STRAVA_CLIENT_SECRET;

        if (!clientId || !clientSecret) {
            throw new Error(
                "Missing Strava credentials. Set STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET in your .env file."
            );
        }

        this.clientId = clientId;
        this.clientSecret = clientSecret;

        // Try to load saved tokens from disk
        const stored = loadTokens();
        if (stored) {
            this.accessToken = stored.access_token;
            this.refreshToken = stored.refresh_token;
            this.expiresAt = stored.expires_at;
        }

        // Fall back to env var if no stored tokens
        if (!this.refreshToken) {
            this.refreshToken = process.env.STRAVA_REFRESH_TOKEN ?? null;
        }
    }

    /**
     * Authenticate the user. If no refresh token exists, launches
     * the interactive browser OAuth flow.
     */
    async authenticate(): Promise<void> {
        if (this.refreshToken) {
            return; // Already have a refresh token — will auto-refresh on first API call
        }

        console.error("No Strava tokens found. Starting interactive login...");
        const tokens = await runOAuthFlow(this.clientId, this.clientSecret);
        this.accessToken = tokens.access_token;
        this.refreshToken = tokens.refresh_token;
        this.expiresAt = tokens.expires_at;
        console.error("✅ Strava authentication successful!");
    }

    /**
     * Refresh the access token using the stored refresh token.
     * Updates the refresh token if Strava sends a new one.
     */
    private async ensureValidToken(): Promise<void> {
        if (!this.refreshToken) {
            throw new Error(
                "No refresh token available. Run the server interactively first to authenticate."
            );
        }

        const now = Math.floor(Date.now() / 1000);

        // Refresh 60 seconds before expiry for safety
        if (this.accessToken && this.expiresAt - now > 60) {
            return;
        }

        const response = await fetch(STRAVA_TOKEN_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                client_id: this.clientId,
                client_secret: this.clientSecret,
                refresh_token: this.refreshToken,
                grant_type: "refresh_token",
            }),
        });

        if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(
                `Strava token refresh failed (${response.status}): ${errorBody}`
            );
        }

        const data = (await response.json()) as TokenResponse;
        this.accessToken = data.access_token;
        this.expiresAt = data.expires_at;

        // Strava may rotate the refresh token
        if (data.refresh_token) {
            this.refreshToken = data.refresh_token;
        }

        // Persist updated tokens to disk
        saveTokens({
            access_token: this.accessToken,
            refresh_token: this.refreshToken,
            expires_at: this.expiresAt,
        });
    }

    /**
     * Make an authenticated GET request to the Strava API.
     */
    async get<T = unknown>(
        endpoint: string,
        params?: Record<string, string | number | boolean | undefined>
    ): Promise<T> {
        await this.ensureValidToken();

        const url = new URL(`${STRAVA_API_BASE}${endpoint}`);

        if (params) {
            for (const [key, value] of Object.entries(params)) {
                if (value !== undefined && value !== null) {
                    url.searchParams.set(key, String(value));
                }
            }
        }

        const response = await fetch(url.toString(), {
            headers: {
                Authorization: `Bearer ${this.accessToken}`,
            },
        });

        if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(
                `Strava API error ${response.status} on ${endpoint}: ${errorBody}`
            );
        }

        return (await response.json()) as T;
    }

    /**
     * Get the authenticated athlete's ID (needed for some endpoints).
     */
    async getAthleteId(): Promise<number> {
        const athlete = await this.get<{ id: number }>("/athlete");
        return athlete.id;
    }
}

// Singleton instance
let _client: StravaClient | null = null;

export function getStravaClient(): StravaClient {
    if (!_client) {
        _client = new StravaClient();
    }
    return _client;
}
