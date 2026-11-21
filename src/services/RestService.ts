import axios, {AxiosInstance, Method} from 'axios';
import {ImageFitMode, MatrixState, User} from "@/src/model/User";
import {Platform} from "react-native";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export interface ApiError {
    message: string;
    // Stable machine-readable error code, translated by the client (see apiErrors in the locales)
    code?: string;
    // Shape depends on the endpoint, e.g. {field, code} for login or string[] for validation errors
    details?: unknown;
    status?: number;
}

export type ApiResponse<T> =
    | { ok: true; data: T }
    | { ok: false; data: ApiError };

export interface S3File {
    key: string;
    lastModified: Date;
    originalName: string;
    mimeType: string;
    size: number;
}

export interface LocationResult {
    name: string;
    lat: number;
    lon: number;
    country?: string;
    state?: string;
    local_names?: Record<string, string>;
}

export interface TamagotchiResponse {
    hunger: number;
    happiness: number;
    energy: number;
    hygiene: number;
    status: string,
}

export interface Device {
    id: string;
    kind: "hardware" | "virtual";
    name: string;
    hardwareId?: string;
    online: boolean;
    lastSeenAt?: string;
    firmwareVersion?: string;
    pairedAt?: string;
}

export interface ApiKey {
    id: string;
    name: string;
    prefix: string;
    scopes: string[];
    lastUsedAt?: string;
    createdAt: string;
}

// Anonymous daily counters on the backend; demo starts are counted there by itself
export type UsageEvent = 'landing_view' | 'interest_click';

export interface GuestSession {
    token: string;
    expiresAt: string;
    // Plain demo API key, only returned when the guest is created
    apiKey: string;
}

// Token provider function type - will be set from authStore
type TokenProvider = () => string | null;
// Kept in an object: on web the only read is dead-code eliminated, and the minifier then drops a bare
// `let` but keeps its assignment, causing "tokenProvider is not defined" at runtime.
const tokenHolder: { provider: TokenProvider } = {provider: () => null};

export const setTokenProvider = (provider: TokenProvider) => {
    tokenHolder.provider = provider;
};

// Called when the backend rejects the session (401) - will be set from authStore
type UnauthorizedHandler = () => void;
const unauthorizedHolder: { handler: UnauthorizedHandler } = {handler: () => {}};

export const setUnauthorizedHandler = (handler: UnauthorizedHandler) => {
    unauthorizedHolder.handler = handler;
};

// A 401 here means wrong credentials or an already invalid session, not an expired one
const AUTH_ENDPOINTS = ['/auth/login', '/auth/logout', '/auth/guest'];

const handleUnauthorized = (status: number | undefined, url: string | undefined) => {
    if (status === 401 && !AUTH_ENDPOINTS.some((endpoint) => url?.startsWith(endpoint))) {
        unauthorizedHolder.handler();
    }
};

class RestService {
    private api: AxiosInstance;

    constructor() {
        this.api = axios.create({
            baseURL: API_URL,
            timeout: 10000, // Set a timeout for requests
            withCredentials: Platform.OS === 'web',
        });

        this.api.interceptors.request.use(
            (config) => {
                // Only use token for non-web platforms
                if (Platform.OS !== 'web') {
                    const token = tokenHolder.provider();
                    if (token) {
                        config.headers.Authorization = `Bearer ${token}`;
                    }
                }
                return config;
            },
            (error) => {
                return Promise.reject(error);
            }
        );

        this.api.interceptors.response.use(
            (response) => {
                // request() accepts 4xx via validateStatus, so 401 usually arrives here
                handleUnauthorized(response.status, response.config.url);
                return response;
            },
            (error) => {
                handleUnauthorized(error.response?.status, error.config?.url);
                // Only log non-connection errors to avoid spam when backend is down
                if (error.code !== 'ECONNREFUSED' && error.code !== 'ERR_NETWORK') {
                    console.error('Response Error:', error.response?.data || error.message);
                }
                return Promise.reject(error);
            }
        );
    }

    async getSelf(): Promise<ApiResponse<User>> {
        return this.request<ApiResponse<User>>('GET', '/user/me');
    }

    async changeSelfPassword(currentPassword: string, password: string, passwordConfirmation: string): Promise<ApiResponse<{
        message: string, token?: string
    }>> {
        return this.request<ApiResponse<{ message: string, token?: string }>>(
            'PUT',
            '/user/me/password',
            {currentPassword, password, passwordConfirmation},
            {'Content-Type': 'application/json'}
        );
    }

    async updateLastState(lastState: MatrixState): Promise<ApiResponse<{ message: string }>> {
        return this.request<ApiResponse<{ message: string }>>(
            'PUT',
            '/user/me/state',
            {lastState},
            {'Content-Type': 'application/json'}
        );
    }

    async updateLastFmUsername(username: string): Promise<ApiResponse<User>> {
        return this.request<ApiResponse<User>>(
            'PUT',
            '/user/me/lastFmUsername',
            {username},
            {'Content-Type': 'application/json'}
        );
    }

    async removeLastFmUsername(): Promise<ApiResponse<User>> {
        return this.request(
            "DELETE",
            "/user/me/lastFmUsername",
        )
    }

    async login(username: string, password: string, stayLoggedIn?: boolean): Promise<ApiResponse<{ message?: string, token?: string }>> {
        return this.request<ApiResponse<{ message?: string, token?: string }>>(
            "POST",
            '/auth/login',
            {username, password, stayLoggedIn},
            {'Content-Type': 'application/json'}
        );
    }

    async createGuest(timezone?: string): Promise<ApiResponse<GuestSession>> {
        return this.request<ApiResponse<GuestSession>>(
            "POST",
            '/auth/guest',
            {timezone},
            {'Content-Type': 'application/json'}
        );
    }

    async logout(): Promise<ApiResponse<{ message: string }>> {
        return this.request<ApiResponse<{ message: string }>>('POST', '/auth/logout');
    }

    async uploadFile(file: FormData): Promise<ApiResponse<{ message: string, objectKey: string }>> {
        return this.request<ApiResponse<{ message: string, objectKey: string }>>(
            'POST',
            '/storage/upload',
            file,
            {'Content-Type': 'multipart/form-data'}
        );
    }

    async getStoredFiles(): Promise<ApiResponse<S3File[]>> {
        return this.request<ApiResponse<S3File[]>>(
            'GET',
            '/storage/files'
        );
    }

    async getFileUrl(objectKey: string): Promise<ApiResponse<{ url: string }>> {
        return this.request<ApiResponse<{ url: string }>>(
            'GET',
            `/storage/files/${encodeURIComponent(objectKey)}/url`
        );
    }

    async deleteFile(objectKey: string): Promise<ApiResponse<{ message: string }>> {
        return this.request<ApiResponse<{ message: string }>>(
            'DELETE',
            `/storage/files/${encodeURIComponent(objectKey)}`
        );
    }

    async getBinaryFrameFromS3(mode: string, s3_key: string, fit?: ImageFitMode): Promise<ArrayBuffer | null> {
        try {
            const fitQuery = fit ? `&fit=${encodeURIComponent(fit)}` : "";
            const response = await this.api.get<ArrayBuffer>(
                `/preview/s3?mode=${encodeURIComponent(mode)}&s3_key=${encodeURIComponent(s3_key)}${fitQuery}`,
                {
                    responseType: "arraybuffer",
                }
            );
            return response.data;
        } catch (error) {
            console.error("Failed to fetch binary frame from S3:", error);
            return null;
        }
    }

    // Rendered by the backend from a built-in cover, so no URL leaves the client
    async getMusicDemoFrame(): Promise<ArrayBuffer | null> {
        try {
            const response = await this.api.get<ArrayBuffer>('/preview/music-demo', {
                responseType: "arraybuffer",
            });
            return response.data;
        } catch (error) {
            console.error("Failed to fetch music demo frame:", error);
            return null;
        }
    }

    async getPixelFrame(): Promise<Uint8Array | null> {
        try {
            const response = await this.api.get<ArrayBuffer>('/pixel', {responseType: 'arraybuffer'});
            return new Uint8Array(response.data);
        } catch (error) {
            console.error("Failed to fetch pixel frame:", error);
            return null;
        }
    }

    async updatePixelFrame(pixels: Uint8Array): Promise<ApiResponse<{ message: string }>> {
        return this.request<ApiResponse<{ message: string }>>(
            'PUT',
            '/pixel',
            // axios sends a view's whole underlying buffer; the copy is exactly one frame
            pixels.slice().buffer,
            {'Content-Type': 'application/octet-stream'}
        );
    }

    async searchLocations(query: string): Promise<ApiResponse<{ locations: LocationResult[] }>> {
        return this.request<ApiResponse<{ locations: LocationResult[] }>>(
            'GET',
            `/location/search?q=${encodeURIComponent(query)}`
        );
    }

    async updateSelfLocation(payload: { name: string; lat: number; lon: number }): Promise<ApiResponse<User>> {
        return this.request<ApiResponse<User>>(
            'PUT',
            '/user/me/location',
            payload,
            {'Content-Type': 'application/json'}
        );
    }

    async getSelfToken(): Promise<ApiResponse<{ token: string }>> {
        return this.request("GET", "/auth/token");
    }

    async getTamagotchi(): Promise<ApiResponse<TamagotchiResponse>> {
        return this.request("GET", "/tamagotchi");
    }

    async feedTamagotchi(): Promise<ApiResponse<TamagotchiResponse>> {
        return this.request("POST", "/tamagotchi/feed");
    }

    async playTamagotchi(): Promise<ApiResponse<TamagotchiResponse>> {
        return this.request("POST", "/tamagotchi/play");
    }

    async cleanTamagotchi(): Promise<ApiResponse<TamagotchiResponse>> {
        return this.request("POST", "/tamagotchi/clean");
    }

    async sleepTamagotchi(): Promise<ApiResponse<TamagotchiResponse>> {
        return this.request("POST", "/tamagotchi/sleep");
    }

    async awakeTamagotchi(): Promise<ApiResponse<TamagotchiResponse>> {
        return this.request("POST", "/tamagotchi/awake");
    }

    async reviveTamagotchi() : Promise<ApiResponse<TamagotchiResponse>> {
        return this.request("POST", "/tamagotchi/revive");
    }

    async getDevices(): Promise<ApiResponse<Device[]>> {
        return this.request<ApiResponse<Device[]>>('GET', '/devices');
    }

    async pairDevice(code: string, name?: string): Promise<ApiResponse<Device>> {
        return this.request<ApiResponse<Device>>(
            'POST',
            '/devices',
            {code, ...(name ? {name} : {})},
            {'Content-Type': 'application/json'}
        );
    }

    async createVirtualDevice(name?: string): Promise<ApiResponse<Device>> {
        return this.request<ApiResponse<Device>>(
            'POST',
            '/devices/virtual',
            name ? {name} : {},
            {'Content-Type': 'application/json'}
        );
    }

    async renameDevice(id: string, name: string): Promise<ApiResponse<Device>> {
        return this.request<ApiResponse<Device>>(
            'PATCH',
            `/devices/${encodeURIComponent(id)}`,
            {name},
            {'Content-Type': 'application/json'}
        );
    }

    async removeDevice(id: string): Promise<ApiResponse<{ removed: boolean }>> {
        return this.request<ApiResponse<{ removed: boolean }>>('DELETE', `/devices/${encodeURIComponent(id)}`);
    }

    async resetDeviceWifi(id: string): Promise<ApiResponse<{ requested: boolean }>> {
        return this.request<ApiResponse<{ requested: boolean }>>(
            'POST',
            `/devices/${encodeURIComponent(id)}/wifi-reset`
        );
    }

    async getApiKeys(): Promise<ApiResponse<ApiKey[]>> {
        return this.request<ApiResponse<ApiKey[]>>('GET', '/api-keys');
    }

    async createApiKey(name: string): Promise<ApiResponse<{ key: ApiKey; token: string }>> {
        return this.request<ApiResponse<{ key: ApiKey; token: string }>>(
            'POST',
            '/api-keys',
            {name},
            {'Content-Type': 'application/json'}
        );
    }

    async deleteApiKey(id: string): Promise<ApiResponse<{ removed: boolean }>> {
        return this.request<ApiResponse<{ removed: boolean }>>('DELETE', `/api-keys/${encodeURIComponent(id)}`);
    }

    // Fire and forget: a lost count must never bother the visitor
    reportUsage(event: UsageEvent): void {
        this.request('POST', '/usage', {event}, {'Content-Type': 'application/json'}).catch(() => {});
    }

    private async request<T>(method: Method, url: string, data?: any, headers?: any): Promise<T> {
        try {
            const response = await this.api.request<T>({
                    method,
                    url,
                    data,
                    headers,
                    validateStatus: (status) => status >= 200 && status < 500,
                }
            );
            if (response.status < 400) {
                return response.data;
            }
            // Attach the status; proxies (e.g. nginx 413) answer with HTML instead of the API envelope
            const body = response.data as { data?: Partial<ApiError> } | string;
            const apiError = typeof body === 'object' && body?.data ? body.data : {};
            return {
                ok: false,
                data: {message: apiError.message ?? '', code: apiError.code, details: apiError.details, status: response.status},
            } as T;
        } catch (error) {
            // Silently throw connection errors to avoid log spam
            throw error;
        }
    }
}

const restService = new RestService();

export {RestService, restService};
