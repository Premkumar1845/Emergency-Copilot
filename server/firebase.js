const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

let db = null;

function buildServiceAccountFromFile() {
    const serviceAccountPath =
        process.env.FIREBASE_SERVICE_ACCOUNT_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS;

    if (!serviceAccountPath) {
        return null;
    }

    try {
        const resolvedPath = path.isAbsolute(serviceAccountPath)
            ? serviceAccountPath
            : path.join(__dirname, "..", serviceAccountPath);
        const fileContent = fs.readFileSync(resolvedPath, "utf8");
        return JSON.parse(fileContent);
    } catch (error) {
        console.error("Firebase service account file load error:", error.message);
        return null;
    }
}

function buildServiceAccount() {
    const fromFile = buildServiceAccountFromFile();
    if (fromFile) {
        return fromFile;
    }

    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY
        ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
        : undefined;

    if (!projectId || !clientEmail || !privateKey) {
        return null;
    }

    return {
        projectId,
        clientEmail,
        privateKey,
    };
}

function initFirestore() {
    if (db) {
        return db;
    }

    const serviceAccount = buildServiceAccount();
    if (!serviceAccount) {
        return null;
    }

    if (!admin.apps.length) {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });
    }

    db = admin.firestore();
    return db;
}

function logAssessmentAsync(entry) {
    const firestore = initFirestore();
    if (!firestore) {
        return;
    }

    setImmediate(() => {
        firestore
            .collection("emergency_logs")
            .add({
                ...entry,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
            })
            .catch((error) => {
                console.error("Firestore log error:", error.message);
            });
    });
}

module.exports = {
    logAssessmentAsync,
};
