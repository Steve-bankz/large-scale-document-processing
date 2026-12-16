const { v4: uuidv4 } = require("uuid");
const Document = require("../models/Document");

const DEFAULT_LEASE_MS = 2 * 60 * 1000;

const claimDocumentCleanup = async (
    documentId,
    leaseMs = DEFAULT_LEASE_MS
) => {
    const now = new Date();
    const leaseExpiredBefore = new Date(now.getTime() - leaseMs);
    const cleanupToken = uuidv4();

    const document = await Document.findOneAndUpdate(
        {
            _id: documentId,
            $or: [
                {
                    cleanupStatus: "PENDING"
                },
                {
                    cleanupStatus: "IN_PROGRESS",
                    cleanupStartedAt: {
                        $lt: leaseExpiredBefore
                    }
                }
            ]
        },
        {
            $set: {
                cleanupStatus: "IN_PROGRESS",
                cleanupStartedAt: now,
                cleanupToken
            }
        },
        {
            returnDocument: "after"
        }
    );

    if (!document) {
        return null;
    }

    return {
        document,
        cleanupToken
    };
};

module.exports = claimDocumentCleanup;