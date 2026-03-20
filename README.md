# Aegis AI

Aegis AI converts panic-driven text into structured, immediate emergency guidance using Google Gemini.

## Tech Stack

- Frontend: Next.js + Tailwind CSS + Framer Motion
- Backend: Node.js + Express
- AI: Google Gemini API (Google AI Studio)
- Logging: Firebase Firestore (async, non-blocking)
- Deployment: Google Cloud Run

## Features

- Input handling for unstructured emergency descriptions
- Voice input UI placeholder (mock)
- AI analysis for emergency type, risk level, and key signals
- Structured output:
  - Situation
  - Risk Level (LOW/MEDIUM/HIGH/CRITICAL)
  - Key Signals
  - Immediate Actions
  - Next Steps
- Processing overlay with animated triage steps
- Demo scenarios:
  - Person unconscious
  - Severe bleeding accident

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment file and fill values:
   ```bash
   cp .env.example .env
   ```
3. Start development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:8080`

## Environment Variables

Required values are listed in `.env.example`.

- `GEMINI_API_KEY`
- `GEMINI_MODEL` (optional, default `gemini-2.0-flash`)
- `VERTEX_API_KEY` (optional, preferred over GEMINI_API_KEY when set)
- `VERTEX_PROJECT_ID` (required when using VERTEX_API_KEY)
- `VERTEX_LOCATION` (optional, default `us-central1`)
- `VERTEX_MODEL` (optional, default `gemini-2.0-flash-001`)
- `GOOGLE_CLOUD_PROJECT`
- `FIREBASE_SERVICE_ACCOUNT_PATH` (optional alternative to FIREBASE_PROJECT_ID/FIREBASE_CLIENT_EMAIL/FIREBASE_PRIVATE_KEY)
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `NEXT_PUBLIC_API_BASE_URL` (optional)

For service-account-file auth in Node.js, set `FIREBASE_SERVICE_ACCOUNT_PATH` to your JSON key file path (for example `./secrets/serviceAccountKey.json`).
When `VERTEX_API_KEY` is present, the backend routes Gemini analysis through Vertex AI and ignores Google AI Studio key flow.

## API Contract

### POST `/analyze`

Request:

```json
{
  "input": "Person collapsed and not responding"
}
```

Response:

```json
{
  "situation": "Adult collapsed, unresponsive",
  "riskLevel": "CRITICAL",
  "keySignals": ["Unresponsive", "Compromised breathing"],
  "immediateActions": ["Call emergency services now"],
  "nextSteps": ["Prepare for immediate transport"]
}
```

## Firestore Logging

Each successful analysis is logged asynchronously to `emergency_logs` with:

- `user_input`
- `ai_output`
- `timestamp`

## Cloud Run Deployment

1. Authenticate and set project:
   ```bash
   gcloud auth login
   gcloud config set project YOUR_PROJECT_ID
   ```
2. Build and push container:
   ```bash
   gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/aegis-ai
   ```
3. Deploy to Cloud Run:
   ```bash
    gcloud run deploy aegis-ai \
       --image gcr.io/YOUR_PROJECT_ID/aegis-ai \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --port 8080 \
   --set-env-vars NODE_ENV=production,GEMINI_MODEL=gemini-2.0-flash \
     --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest,FIREBASE_PRIVATE_KEY=FIREBASE_PRIVATE_KEY:latest,FIREBASE_CLIENT_EMAIL=FIREBASE_CLIENT_EMAIL:latest,FIREBASE_PROJECT_ID=FIREBASE_PROJECT_ID:latest,GOOGLE_CLOUD_PROJECT=GOOGLE_CLOUD_PROJECT:latest
   ```

## Notes

- This app provides AI guidance and does not replace licensed medical professionals.
- For immediate danger, users should contact emergency services first.
