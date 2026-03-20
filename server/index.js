const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const next = require("next");
const { analyzeEmergency } = require("./gemini");
const { logAssessmentAsync } = require("./firebase");

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev, dir: path.join(__dirname, "..") });
const handle = app.getRequestHandler();

const PORT = Number(process.env.PORT || 8080);
const MAX_INPUT_LENGTH = 1800;

function sanitizeInput(input) {
    return String(input || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, MAX_INPUT_LENGTH);
}

function buildAnalyzeError(error) {
    const rawMessage = String(error?.message || "");
    const lower = rawMessage.toLowerCase();

    if (lower.includes("missing gemini_api_key")) {
        return {
            status: 500,
            error:
                "Gemini API key is missing. Set GEMINI_API_KEY in your .env file and restart the server.",
        };
    }

    if (lower.includes("missing vertex_api_key")) {
        return {
            status: 500,
            error:
                "Vertex API key is missing. Set VERTEX_API_KEY in your .env file and restart the server.",
        };
    }

    if (lower.includes("missing vertex_project_id") || lower.includes("missing vertex_project_id or google_cloud_project")) {
        return {
            status: 500,
            error:
                "Vertex project ID is missing. Set VERTEX_PROJECT_ID or GOOGLE_CLOUD_PROJECT in your .env file.",
        };
    }

    if (lower.includes("quota") || lower.includes("429")) {
        return {
            status: 429,
            error:
                "Gemini quota exceeded for this API key/project. Enable billing or increase quota in Google AI Studio/GCP.",
        };
    }

    if (lower.includes("vertex api error 403") || lower.includes("permission_denied")) {
        return {
            status: 403,
            error:
                "Vertex permission denied. Set VERTEX_PROJECT_ID to your real GCP project and ensure Vertex AI API is enabled for that project.",
        };
    }

    if (lower.includes("not found") && lower.includes("models/")) {
        return {
            status: 400,
            error: "Model not found: " + lower
        };
    }

    return {
        status: 500,
        error: "Analysis unavailable. If this is urgent, call emergency services immediately.",
    };
}

app.prepare().then(() => {
    const server = express();

    server.use(helmet({ contentSecurityPolicy: false }));
    server.use(cors());
    server.use(express.json({ limit: "1mb" }));

    server.get("/health", (_req, res) => {
        res.status(200).json({ status: "ok" });
    });

    server.post("/analyze", async (req, res) => {
        const userInput = sanitizeInput(req.body?.input);
        if (!userInput) {
            res.status(400).json({ error: "Input is required." });
            return;
        }

        try {
            const aiOutput = await analyzeEmergency(userInput);

            res.status(200).json(aiOutput);

            logAssessmentAsync({
                user_input: userInput,
                ai_output: aiOutput,
            });
        } catch (error) {
            console.error("Analyze error:", error.message);
            const payload = buildAnalyzeError(error);
            res.status(payload.status).json({ error: payload.error });
        }
    });

    server.all("*", (req, res) => handle(req, res));

    server.listen(PORT, () => {
        console.log(`Aegis AI server running on port ${PORT}`);
    });
});
