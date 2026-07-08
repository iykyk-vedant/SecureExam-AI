const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry", function () {
  let CredentialRegistry;
  let registry;
  let owner;
  let nonOwner;

  const certificateIdRaw = "CERT-2026-001";
  let certificateId;
  const firebaseUid = "usr_student123";
  const studentName = "Vedant";
  const certificateHash = "0x6e34ac8a9d458641a9bb7538a7bde25df963c87e076615b5eb0bc23b20757a3e";
  const ipfsCid = "QmZt8LzN23tG9hN6r4mFvWnLopq1234abc";

  beforeEach(async function () {
    // Get signers
    [owner, nonOwner] = await ethers.getSigners();
    
    certificateId = ethers.encodeBytes32String(certificateIdRaw);

    // Deploy contract
    CredentialRegistry = await ethers.getContractFactory("CredentialRegistry");
    registry = await CredentialRegistry.deploy();
    await registry.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await registry.owner()).to.equal(owner.address);
    });
  });

  describe("Issuance", function () {
    it("Should allow owner to issue a credential", async function () {
      await expect(
        registry.connect(owner).issueCredential(
          certificateId,
          firebaseUid,
          studentName,
          certificateHash,
          ipfsCid
        )
      )
        .to.emit(registry, "CredentialIssued")
        .withArgs(certificateId, firebaseUid, studentName, certificateHash, ipfsCid, anyTimestamp => anyTimestamp > 0);

      const credential = await registry.getCredential(certificateId);
      expect(credential.certificateId).to.equal(certificateId);
      expect(credential.firebaseUid).to.equal(firebaseUid);
      expect(credential.studentName).to.equal(studentName);
      expect(credential.certificateHash).to.equal(certificateHash);
      expect(credential.ipfsCid).to.equal(ipfsCid);
      expect(credential.issuer).to.equal(owner.address);
    });

    it("Should prevent non-owners from issuing credentials", async function () {
      await expect(
        registry.connect(nonOwner).issueCredential(
          certificateId,
          firebaseUid,
          studentName,
          certificateHash,
          ipfsCid
        )
      ).to.be.revertedWithCustomError(registry, "OwnableUnauthorizedAccount");
    });

    it("Should prevent duplicate Certificate ID issuance", async function () {
      // First issuance
      await registry.connect(owner).issueCredential(
        certificateId,
        firebaseUid,
        studentName,
        certificateHash,
        ipfsCid
      );

      // Try duplicate ID, different hash
      const differentHash = "0x7e34ac8a9d458641a9bb7538a7bde25df963c87e076615b5eb0bc23b20757a3e";
      await expect(
        registry.connect(owner).issueCredential(
          certificateId,
          firebaseUid,
          studentName,
          differentHash,
          ipfsCid
        )
      ).to.be.revertedWith("Certificate already exists");
    });

    it("Should prevent duplicate Certificate Hash issuance", async function () {
      // First issuance
      await registry.connect(owner).issueCredential(
        certificateId,
        firebaseUid,
        studentName,
        certificateHash,
        ipfsCid
      );

      // Try different ID, duplicate hash
      const differentId = ethers.encodeBytes32String("CERT-2026-002");
      await expect(
        registry.connect(owner).issueCredential(
          differentId,
          firebaseUid,
          studentName,
          certificateHash,
          ipfsCid
        )
      ).to.be.revertedWith("Hash already registered");
    });

    it("Should prevent empty values", async function () {
      const emptyBytes32 = ethers.ZeroHash;
      await expect(
        registry.connect(owner).issueCredential(emptyBytes32, firebaseUid, studentName, certificateHash, ipfsCid)
      ).to.be.revertedWith("Certificate ID cannot be empty");

      await expect(
        registry.connect(owner).issueCredential(certificateId, "", studentName, certificateHash, ipfsCid)
      ).to.be.revertedWith("Firebase UID cannot be empty");

      await expect(
        registry.connect(owner).issueCredential(certificateId, firebaseUid, "", certificateHash, ipfsCid)
      ).to.be.revertedWith("Student name cannot be empty");

      await expect(
        registry.connect(owner).issueCredential(certificateId, firebaseUid, studentName, emptyBytes32, ipfsCid)
      ).to.be.revertedWith("Certificate hash cannot be empty");

      await expect(
        registry.connect(owner).issueCredential(certificateId, firebaseUid, studentName, certificateHash, "")
      ).to.be.revertedWith("IPFS CID cannot be empty");
    });
  });

  describe("Queries and Verification", function () {
    beforeEach(async function () {
      await registry.connect(owner).issueCredential(
        certificateId,
        firebaseUid,
        studentName,
        certificateHash,
        ipfsCid
      );
    });

    it("Should retrieve credential by Certificate ID", async function () {
      const credential = await registry.getCredential(certificateId);
      expect(credential.firebaseUid).to.equal(firebaseUid);
      expect(credential.studentName).to.equal(studentName);
      expect(credential.certificateHash).to.equal(certificateHash);
    });

    it("Should revert when querying non-existent Certificate ID", async function () {
      const nonExistent = ethers.encodeBytes32String("NON_EXISTENT");
      await expect(registry.getCredential(nonExistent)).to.be.revertedWith(
        "Certificate does not exist"
      );
    });

    it("Should retrieve credential by Certificate Hash", async function () {
      const credential = await registry.getCredentialByHash(certificateHash);
      expect(credential.certificateId).to.equal(certificateId);
      expect(credential.firebaseUid).to.equal(firebaseUid);
      expect(credential.studentName).to.equal(studentName);
    });

    it("Should revert when querying unregistered Certificate Hash", async function () {
      const unregisteredHash = "0x8e34ac8a9d458641a9bb7538a7bde25df963c87e076615b5eb0bc23b20757a3e";
      await expect(registry.getCredentialByHash(unregisteredHash)).to.be.revertedWith(
        "Certificate hash not registered"
      );
    });

    it("Should verify existing credentials correctly", async function () {
      const [verified, credential] = await registry.verifyCredential(certificateHash);
      expect(verified).to.be.true;
      expect(credential.certificateId).to.equal(certificateId);
      expect(credential.firebaseUid).to.equal(firebaseUid);
      expect(credential.studentName).to.equal(studentName);
    });

    it("Should return false and empty credential for non-existent hash", async function () {
      const randomHash = "0x9e34ac8a9d458641a9bb7538a7bde25df963c87e076615b5eb0bc23b20757a3e";
      const [verified, credential] = await registry.verifyCredential(randomHash);
      expect(verified).to.be.false;
      expect(credential.certificateId).to.equal(ethers.ZeroHash);
      expect(credential.issuedAt).to.equal(0n);
    });
  });
});
