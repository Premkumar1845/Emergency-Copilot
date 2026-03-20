const { GoogleGenerativeAI } = require("@google/generative-ai");

function normalizeRisk(value) {
    const upper = String(value || "").toUpperCase();
    if (["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(upper)) {
        return upper;
    }
    return "MEDIUM";
}

function ensureStringArray(value) {
    if (!Array.isArray(value)) {
        return [];
    }
    return value
        .map((item) => String(item || "").trim())
        .filter(Boolean)
        .slice(0, 8);
}

function cleanJsonText(text) {
    return text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
}

function validatePayload(payload) {
    return {
        situation: String(payload.situation || "Situation details unavailable.").trim(),
        riskLevel: normalizeRisk(payload.riskLevel),
        keySignals: ensureStringArray(payload.keySignals),
        immediateActions: ensureStringArray(payload.immediateActions),
        nextSteps: ensureStringArray(payload.nextSteps),
    };
}

function buildPrompt(userInput) {
    return [
        "You are an emergency response AI. Return only valid JSON and no markdown.",
        "Your output must follow this schema exactly:",
        JSON.stringify(
            {
                situation: "short summary",
                riskLevel: "LOW | MEDIUM | HIGH | CRITICAL",
                keySignals: ["signal 1", "signal 2"],
                immediateActions: ["step 1", "step 2", "step 3"],
                nextSteps: ["next step 1", "next step 2"],
            },
            null,
            2
        ),
        "Rules:",
        "1) Prioritize immediate life-saving actions first.",
        "2) Use concise imperative instructions.",
        "3) Include recommendations for emergency services and hospital escalation when appropriate.",
        "4) Do not invent patient identity details.",
        "5) Risk level must be one of LOW, MEDIUM, HIGH, CRITICAL.",
        `Emergency report: ${userInput}`,
    ].join("\n");
}

function extractVertexText(payload) {
    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
        throw new Error("Vertex response did not include text output.");
    }
    return text;
}

async function analyzeWithVertexApiKey(input) {
    const vertexApiKey = process.env.VERTEX_API_KEY;
    const projectId = process.env.VERTEX_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
    const vertexLocation = process.env.VERTEX_LOCATION || "us-central1";
    const vertexModel = process.env.VERTEX_MODEL || "gemini-2.0-flash-001";

    if (!vertexApiKey) {
        throw new Error("Missing VERTEX_API_KEY.");
    }

    if (!projectId) {
        throw new Error("Missing VERTEX_PROJECT_ID or GOOGLE_CLOUD_PROJECT.");
    }

    const endpoint =
        `https://${vertexLocation}-aiplatform.googleapis.com/v1/projects/${projectId}` +
        `/locations/${vertexLocation}/publishers/google/models/${vertexModel}:generateContent`;

    const response = await fetch(endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": vertexApiKey,
        },
        body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: buildPrompt(input) }] }],
            generationConfig: {
                temperature: 0.2,
                responseMimeType: "application/json",
                maxOutputTokens: 900,
            },
        }),
    });

    if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Vertex API error ${response.status}: ${errorBody}`);
    }

    const payload = await response.json();
    const rawText = extractVertexText(payload);
    return JSON.parse(cleanJsonText(rawText));
}

async function analyzeWithGoogleAiStudio(input) {
    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = process.env.GEMINI_MODEL || "gemini-2.0-flash";

    if (!apiKey) {
        throw new Error("Missing GEMINI_API_KEY.");
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelName });

    const response = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: buildPrompt(input) }] }],
        generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
            maxOutputTokens: 900,
        },
    });

    const rawText = response.response.text();
    return JSON.parse(cleanJsonText(rawText));
}

async function analyzeEmergency(input) {
    // Prefer Vertex API key path when provided; otherwise use Google AI Studio key.
    const parsed = process.env.VERTEX_API_KEY
        ? await analyzeWithVertexApiKey(input)
        : await analyzeWithGoogleAiStudio(input);
    const validated = validatePayload(parsed);

    if (!validated.immediateActions.length) {
        validated.immediateActions = [
            "Call local emergency services immediately.",
            "Ensure the area is safe before assisting the person.",
            "Keep monitoring breathing and responsiveness until professionals arrive.",
        ];
    }

    if (!validated.nextSteps.length) {
        validated.nextSteps = [
            "Prepare to transfer care details to emergency responders.",
            "Go to the nearest emergency department for full evaluation.",
        ];
    }

    return validated;
}

module.exports = {
    analyzeEmergency,
};
