const db = require("../config/db");

/**
 * POST /api/certificate/generate
 * Generate PDF preview (no issuance)
 */
exports.generatePreview = async (req, res) => {
  try {
    // Stub for PDF generation
    res.status(200).json({ success: true, message: "PDF preview generated.", data: { previewUrl: "stub_url" } });
  } catch (error) {
    console.error("Error in generatePreview:", error);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
};

/**
 * POST /api/certificate/issue
 * Issue + anchor to blockchain
 */
exports.issueCertificate = async (req, res) => {
  try {
    const { certificateId, firebaseUid, studentName, attemptId } = req.body;
    
    // Stub for PDF generation and IPFS upload
    const ipfsCid = "QmStubCid1234567890";
    const certificateHash = "0x" + "0".repeat(64); // Stub hash
    
    // Call blockchainController's store logic or invoke service directly
    // This is a stub for the full flow
    res.status(200).json({
      success: true,
      message: "Certificate issued and anchored.",
      data: { certificateId, ipfsCid, certificateHash }
    });
  } catch (error) {
    console.error("Error in issueCertificate:", error);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
};

/**
 * GET /api/certificate/:id/download
 * Download certificate PDF
 */
exports.downloadCertificate = async (req, res) => {
  try {
    // Stub for returning PDF file
    res.status(200).send("Stub PDF content");
  } catch (error) {
    console.error("Error in downloadCertificate:", error);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
};

/**
 * GET /api/verify/:certificateId
 * Public verification — no auth
 */
exports.verifyPublic = async (req, res) => {
  try {
    const { certificateId } = req.params;
    const record = await db("certificates").where({ certificate_id: certificateId }).first();

    if (!record) {
      return res.status(404).json({ verified: false, message: "Certificate not found." });
    }

    res.status(200).json({ verified: true, data: record });
  } catch (error) {
    console.error("Error in verifyPublic:", error);
    res.status(500).json({ verified: false, message: "Internal server error." });
  }
};

/**
 * GET /api/certificate/student/:firebaseUid
 * All certificates for a student
 */
exports.getStudentCertificates = async (req, res) => {
  try {
    const { firebaseUid } = req.params;
    const records = await db("certificates").where({ firebase_uid: firebaseUid });

    res.status(200).json({ success: true, data: records });
  } catch (error) {
    console.error("Error in getStudentCertificates:", error);
    res.status(500).json({ success: false, message: "Internal server error." });
  }
};
