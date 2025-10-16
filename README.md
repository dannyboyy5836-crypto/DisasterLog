# 🌪️ DisasterLog: Immutable Incident Reporting

Welcome to DisasterLog, a blockchain-powered platform for creating tamper-proof logs of disaster incidents! Built on the Stacks blockchain using Clarity smart contracts, this project addresses the real-world problem of unreliable or manipulated disaster reporting, which often delays insurance claims, hinders rebuilding efforts, and erodes trust in relief processes. By leveraging immutability and decentralization, DisasterLog ensures accurate, verifiable records that can be used by victims, insurers, governments, and NGOs to streamline aid, claims, and reconstruction.

## ✨ Features

📝 Submit detailed incident reports with timestamps and evidence hashes  
🔒 Immutable storage to prevent tampering or alterations  
✅ Multi-party verification by authorities and witnesses  
💰 Automated insurance claim initiation and processing  
🏗️ Crowdfunded rebuilding funds with transparent disbursement  
🔔 Real-time notifications for stakeholders  
⚖️ Dispute resolution for contested reports  
🌍 Geolocation integration for mapping incidents  
📊 Analytics for aggregate disaster insights (e.g., patterns over time)  
🔐 Role-based access control for secure interactions  

## 🛠 How It Works

DisasterLog uses a suite of 8 interconnected Clarity smart contracts to handle the full lifecycle of incident reporting. Here's a high-level overview:

### Core Smart Contracts
1. **UserRegistry.clar**: Manages user registration and roles (e.g., reporters, verifiers, insurers, authorities). Users must register with a unique ID and can be assigned permissions like "verified authority."
   
2. **IncidentReport.clar**: The main contract for submitting reports. Users call `submit-report` with details like location (lat/long), disaster type (e.g., flood, earthquake), severity level, description, and a SHA-256 hash of evidence (e.g., photos or videos). Each report gets an immutable timestamp and unique ID.

3. **EvidenceVault.clar**: Stores and retrieves hashes of supporting evidence. Call `upload-evidence` to link hashes to a report ID, ensuring off-chain files (stored on IPFS or similar) can be verified without bloating the blockchain.

4. **VerificationEngine.clar**: Allows authorized verifiers (e.g., government officials or witnesses) to endorse or challenge reports via `verify-report` or `challenge-report`. Requires a quorum (e.g., 3+ verifications) for a report to be marked as "confirmed."

5. **ClaimProcessor.clar**: Integrates with insurance workflows. Once a report is verified, victims can call `initiate-claim` to link it to an insurance policy ID, triggering automated payouts if conditions (e.g., severity thresholds) are met.

6. **FundManager.clar**: Handles crowdfunding for rebuilding. Users donate STX (Stacks token) via `donate-to-report`, and funds are locked in escrow. Authorities call `disburse-funds` to release them transparently after milestones are met.

7. **DisputeResolver.clar**: Manages disputes over reports or claims. Parties submit evidence, and a decentralized oracle or voting mechanism (via verifiers) resolves via `resolve-dispute`, updating the report status accordingly.

8. **NotificationHub.clar**: Sends on-chain notifications to stakeholders. For example, `subscribe-to-report` lets users get alerts on updates, using Clarity's event emission for off-chain monitoring.

### For Reporters (e.g., Disaster Victims or Witnesses)
- Register via UserRegistry.
- Generate a hash of your evidence (e.g., using SHA-256 on photos).
- Call `submit-report` on IncidentReport with your details.
- Upload hashes to EvidenceVault.
- Await verifications—once confirmed, initiate claims or attract funds.

Boom! Your incident is now eternally logged and actionable.

### For Verifiers (e.g., Authorities or NGOs)
- Register and get verified status.
- Use `get-report-details` on IncidentReport to review.
- Call `verify-report` on VerificationEngine with your endorsement.
- Monitor via NotificationHub for new submissions.

### For Insurers and Funders
- Query verified reports via IncidentReport.
- Process claims automatically through ClaimProcessor.
- Donate and track funds in FundManager—transparency ensures every STX is accounted for.

### Technical Notes
- All contracts are written in Clarity for security and predictability.
- Interactions use STX for gas fees; no custom token is required, but FundManager handles STX natively.
- Off-chain components (e.g., frontend apps) can integrate via the Stacks API for hashing, submitting, and querying.
- Scalability: Reports are designed to be lightweight, with heavy data (e.g., images) hashed and stored off-chain.

This setup solves key issues like fraud in claims, slow bureaucratic processes, and lack of transparency in disaster response, making recovery faster and fairer for everyone involved! 🚀