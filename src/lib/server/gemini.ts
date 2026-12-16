export function getGeminiConfig() {
    const apiKey = process.env.GEMINI_API_KEY;
    return {
        configured: Boolean(apiKey),
        apiKey: apiKey ?? '',
    };
}