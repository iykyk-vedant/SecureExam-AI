const db = require("../config/db");
const blockchainService = require("../services/blockchainService");

/**
 * POST /api/blockchain/store
 * Issue credential on-chain + persist to DB
 */
exports.storeCredential = async (req, res) => {
  try {
    const { certificateId, firebaseUid, studentName, certificateHash, ipfsCid } = req.body;

    if (!certificateId || !firebaseUid || !studentName || !certificateHash || !ipfsCid) {
      return res.status(400).json({ success: false, message: "Missing required fields." });
    }

    // Mint to blockchain
    const txHash = await blockchainService.mintCredential(
      firebaseUid,
      studentName,
      certificateId,
      certificateHash,
      ipfsCid
    );

    // Save to DB
    const [record] = await db("certificates").insert({
      certificate_id: certificateId,
      firebase_uid: firebaseUid,
      student_name: studentName,
      certificate_hash: certificateHash,
      ipfs_cid: ipfsCid,
      blockchain_tx_hash: txHash,
      issued_at: new Date()
    }).returning("*");

    res.status(201).json({
      success: true,
      message: "Credential successfully registered on blockchain and saved in database.",
      data: {
        transactionHash: txHash,
        record
      }
    });
  } catch (error) {
    console.error("Error in storeCredential:", error);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
};

/**
 * POST /api/blockchain/verify
 * Verify by SHA-256 hash [public]
 */
exports.verifyCredentialPublic = async (req, res) => {
  try {
    const { certificateHash } = req.body;

    if (!certificateHash) {
      return res.status(400).json({ verified: false, message: "Missing certificateHash." });
    }

    // Call smart contract
    const { isValid, credential } = await blockchainService.verifyCredential(certificateHash);

    if (!isValid) {
      return res.status(404).json({ verified: false, message: "No matching record found on the blockchain." });
    }

    // Fetch tx hash from DB if available
    const record = await db("certificates").where({ certificate_hash: certificateHash }).first();

    res.status(200).json({
      verified: true,
      studentName: credential.studentName,
      issuedAt: Number(credential.issuedAt) * 1000,
      issuer: credential.issuer,
      ipfsCid: credential.ipfsCid,
      transactionHash: record ? record.blockchain_tx_hash : null
    });
  } catch (error) {
    console.error("Error in verifyCredentialPublic:", error);
    res.status(500).json({ verified: false, message: "Internal server error during verification." });
  }
};

/**
 * GET /api/blockchain/credential/:id
 * Fetch credential by Certificate ID
 */
exports.getCredentialById = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await db("certificates").where({ certificate_id: id }).first();

    if (!record) {
      return res.status(404).json({ success: false, message: "Credential not found in database." });
    }

    res.status(200).json({ success: true, data: record });
  } catch (error) {
    console.error("Error in getCredentialById:", error);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
};
