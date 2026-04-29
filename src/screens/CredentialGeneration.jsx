import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { sha256, generateUUID, generateMockSignature } from '../utils/crypto';
import '../styles/CredentialGeneration.css';

function CredentialGeneration() {
  const navigate = useNavigate();
  const [credential, setCredential] = useState(null);
  const [animatingFields, setAnimatingFields] = useState([]);
  const [generating, setGenerating] = useState(true);

  useEffect(() => {
    generateCredential();
  }, []);

  const generateCredential = async () => {
    setGenerating(true);
    
    const docs = JSON.parse(localStorage.getItem('trustid_docs'));
    const mobile = localStorage.getItem('trustid_mobile');
    const selfie = localStorage.getItem('trustid_selfie');

    // Generate hashes
    const mobileHash = await sha256(mobile);
    const faceHash = await sha256(selfie.slice(0, 500));

    const credentialData = {
      id: 'vc-' + generateUUID(),
      holder_mobile_hash: mobileHash,
      name: docs.aadhaar.name,
      dob: docs.aadhaar.dob,
      pan_verified: true,
      kyc_grade: 'A',
      income_band: 'verified',
      face_hash: faceHash,
      issued_at: new Date().toISOString(),
      issuer: 'TrustID',
      issuer_signature: generateMockSignature(),
    };

    // Animate field appearance
    const fields = Object.keys(credentialData);
    for (let i = 0; i < fields.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 200));
      setAnimatingFields(prev => [...prev, fields[i]]);
    }

    setCredential(credentialData);
    localStorage.setItem('trustid_credential', JSON.stringify(credentialData));
    setGenerating(false);
  };

  const downloadCredential = () => {
    const dataStr = JSON.stringify(credential, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trustid-credential-${credential.id}.json`;
    link.click();
  };

  return (
    <div className="credential-generation-container">
      <div className="cred-header">
        <h1>Digital Credential</h1>
        <p>Your identity credential is being generated</p>
      </div>

      <div className="cred-content">
        {generating ? (
          <div className="generating-card">
            <div className="spinner"></div>
            <p>Assembling your credential...</p>
          </div>
        ) : credential ? (
          <>
            <div className="id-card fade-in">
              <div className="id-card-header">
                <div className="id-logo">🔒 TrustID</div>
                <div className="id-grade">Grade A</div>
              </div>

              <div className="id-field fade-in">
                <span className="id-label">Name</span>
                <span className="id-value">{credential.name.split(' ')[0]} {credential.name.split(' ')[1]?.charAt(0) || ''}</span>
              </div>

              <div className="id-field fade-in">
                <span className="id-label">DOB</span>
                <span className="id-value">{credential.dob}</span>
              </div>

              <div className="id-field fade-in">
                <span className="id-label">PAN Verified</span>
                <span className="id-value">✓ Yes</span>
              </div>

              <div className="id-field fade-in">
                <span className="id-label">KYC Grade</span>
                <span className="id-value">A</span>
              </div>

              <div className="id-divider"></div>

              <div className="id-footer">
                <div className="id-qr">📱 QR</div>
                <div className="id-stamp">Verified ✓</div>
              </div>
            </div>

            <div className="credential-details">
              <h3>Credential Details</h3>
              <div className="details-field">
                <span className="detail-label">Credential ID</span>
                <span className="detail-value font-mono">{credential.id.slice(0, 20)}...</span>
              </div>
              <div className="details-field">
                <span className="detail-label">Issued At</span>
                <span className="detail-value">{new Date(credential.issued_at).toLocaleDateString()}</span>
              </div>
              <div className="details-field">
                <span className="detail-label">Issuer</span>
                <span className="detail-value">{credential.issuer}</span>
              </div>
            </div>

            <div className="action-buttons">
              <button
                className="button button-primary full-width"
                onClick={() => navigate('/dashboard')}
              >
                View Dashboard
              </button>
              <button
                className="button button-secondary full-width"
                onClick={downloadCredential}
              >
                Download Credential
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default CredentialGeneration;
