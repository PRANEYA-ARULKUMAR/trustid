import React, { useReducer, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mockOCRAadhaar, mockOCRPAN } from '../utils/api';
import { calculateNameSimilarity } from '../utils/validation';
import '../styles/DocumentVerification.css';

const initialState = {
  step: 1,
  aadhaar: null,
  pan: null,
  aadhaarLoading: false,
  panLoading: false,
  error: '',
};

function docReducer(state, action) {
  switch (action.type) {
    case 'SET_AADHAAR':
      return { ...state, aadhaar: action.payload, error: '' };
    case 'SET_PAN':
      return { ...state, pan: action.payload, error: '' };
    case 'SET_STEP':
      return { ...state, step: action.payload };
    case 'SET_AADHAAR_LOADING':
      return { ...state, aadhaarLoading: action.payload };
    case 'SET_PAN_LOADING':
      return { ...state, panLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    default:
      return state;
  }
}

function DocumentVerification() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(docReducer, initialState);

  const handleFileUpload = async (type) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,application/pdf';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        if (type === 'aadhaar') {
          dispatch({ type: 'SET_AADHAAR_LOADING', payload: true });
          const result = await mockOCRAadhaar(file);
          dispatch({ type: 'SET_AADHAAR', payload: result });
          dispatch({ type: 'SET_STEP', payload: 2 });
        } else {
          dispatch({ type: 'SET_PAN_LOADING', payload: true });
          const result = await mockOCRPAN(file);
          
          // Check name similarity
          if (state.aadhaar) {
            const similarity = calculateNameSimilarity(
              state.aadhaar.name,
              result.name
            );
            if (similarity < 80) {
              dispatch({
                type: 'SET_ERROR',
                payload: `⚠️ PAN name (${result.name}) doesn't match Aadhaar name (${state.aadhaar.name}). Similarity: ${Math.round(similarity)}%`,
              });
            }
          }
          
          dispatch({ type: 'SET_PAN', payload: result });
          dispatch({ type: 'SET_STEP', payload: 3 });
        }
      } catch (err) {
        dispatch({ type: 'SET_ERROR', payload: 'Upload failed. Please try again.' });
      } finally {
        if (type === 'aadhaar') {
          dispatch({ type: 'SET_AADHAAR_LOADING', payload: false });
        } else {
          dispatch({ type: 'SET_PAN_LOADING', payload: false });
        }
      }
    };
    input.click();
  };

  const handleConfirmAndProceed = () => {
    const docs = {
      aadhaar: state.aadhaar,
      pan: state.pan,
      verified: true,
      timestamp: new Date().toISOString(),
    };
    localStorage.setItem('trustid_docs', JSON.stringify(docs));
    navigate('/verify/video-kyc');
  };

  return (
    <div className="doc-verification-container">
      <div className="doc-header">
        <h1>Document Verification</h1>
        <div className="progress-bar">
          <div className="progress" style={{ width: `${(state.step / 3) * 100}%` }}></div>
        </div>
        <p className="progress-text">Step {state.step}/3</p>
      </div>

      <div className="doc-content">
        {state.step === 1 && (
          <div className="step-card fade-in">
            <h2>Aadhaar Verification</h2>
            <p>Upload your Aadhaar document</p>
            <div className="upload-area">
              <div className="upload-icon">📄</div>
              <p>Tap to upload Aadhaar</p>
              <button
                className="button button-primary"
                onClick={() => handleFileUpload('aadhaar')}
                disabled={state.aadhaarLoading}
              >
                {state.aadhaarLoading ? 'Processing...' : 'Upload Document'}
              </button>
            </div>
          </div>
        )}

        {state.step === 2 && state.aadhaar && (
          <div className="step-card fade-in">
            <h2>Aadhaar Extracted</h2>
            <div className="preview-card">
              <div className="preview-field">
                <span className="field-label">Name</span>
                <span className="field-value">{state.aadhaar.name}</span>
              </div>
              <div className="preview-field">
                <span className="field-label">Date of Birth</span>
                <span className="field-value">{state.aadhaar.dob}</span>
              </div>
              <div className="preview-field">
                <span className="field-label">Gender</span>
                <span className="field-value">{state.aadhaar.gender}</span>
              </div>
              <div className="preview-field">
                <span className="field-label">Aadhaar</span>
                <span className="field-value">XXXX-XXXX-{state.aadhaar.aadhaar_last4}</span>
              </div>
              <div className="preview-badge">
                <span className="checkmark">✓</span> Verified
              </div>
            </div>
            <div className="button-group">
              <button
                className="button button-primary"
                onClick={() => handleFileUpload('aadhaar')}
              >
                Re-upload
              </button>
              <button
                className="button button-secondary"
                onClick={() => dispatch({ type: 'SET_STEP', payload: 2.5 })}
              >
                Next: PAN
              </button>
            </div>
          </div>
        )}

        {state.step >= 2.5 && state.step < 3 && (
          <div className="step-card fade-in">
            <h2>PAN Verification</h2>
            <p>Upload your PAN document</p>
            <div className="upload-area">
              <div className="upload-icon">📄</div>
              <p>Tap to upload PAN</p>
              <button
                className="button button-primary"
                onClick={() => handleFileUpload('pan')}
                disabled={state.panLoading}
              >
                {state.panLoading ? 'Processing...' : 'Upload Document'}
              </button>
            </div>
            {state.error && (
              <div className="warning-box">
                <p>{state.error}</p>
              </div>
            )}
          </div>
        )}

        {state.step === 3 && state.pan && (
          <div className="step-card fade-in">
            <h2>Review Documents</h2>
            <div className="review-grid">
              <div className="review-card">
                <h3>Aadhaar</h3>
                <div className="review-field">
                  <span>Name:</span>
                  <span>{state.aadhaar.name}</span>
                </div>
                <div className="review-field">
                  <span>DOB:</span>
                  <span>{state.aadhaar.dob}</span>
                </div>
                <div className="review-field">
                  <span>Aadhaar:</span>
                  <span>XXXX-XXXX-{state.aadhaar.aadhaar_last4}</span>
                </div>
                <div className="review-badge"><span className="checkmark">✓</span> Verified</div>
              </div>
              <div className="review-card">
                <h3>PAN</h3>
                <div className="review-field">
                  <span>Name:</span>
                  <span>{state.pan.name}</span>
                </div>
                <div className="review-field">
                  <span>DOB:</span>
                  <span>{state.pan.dob}</span>
                </div>
                <div className="review-field">
                  <span>PAN:</span>
                  <span>{state.pan.pan_number}</span>
                </div>
                <div className="review-badge"><span className="checkmark">✓</span> Verified</div>
              </div>
            </div>
            {state.error && (
              <div className="warning-box">
                <p>{state.error}</p>
              </div>
            )}
            <button
              className="button button-primary full-width"
              onClick={handleConfirmAndProceed}
            >
              Confirm & Proceed to Video KYC
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default DocumentVerification;
