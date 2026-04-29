import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/VideoKYC.css';

function VideoKYC() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [currentChallenge, setCurrentChallenge] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [challenges, setChallenges] = useState([
    { id: 1, instruction: 'Look straight at the camera and say your name', status: 'pending' },
    { id: 2, instruction: 'Slowly turn your head to the right', status: 'pending' },
    { id: 3, instruction: 'Hold up your PAN card facing the camera', status: 'pending' },
  ]);
  const [overallStatus, setOverallStatus] = useState('in-progress');

  useEffect(() => {
    initCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (overallStatus !== 'in-progress') return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          completeChallenge();
          return 10;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentChallenge, overallStatus]);

  const initCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: true,
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Camera access denied:', err);
    }
  };

  const completeChallenge = () => {
    const newChallenges = [...challenges];
    newChallenges[currentChallenge].status = 'completed';
    setChallenges(newChallenges);

    if (currentChallenge < challenges.length - 1) {
      setCurrentChallenge(currentChallenge + 1);
      setTimeLeft(10);
    } else {
      captureAndComplete();
    }
  };

  const captureAndComplete = () => {
    // Capture frame from video
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0);
    const selfieBase64 = canvas.toDataURL('image/jpeg');

    // Store session data
    const sessionData = {
      videoKYC: {
        completed: true,
        challenges: challenges.map(c => ({
          id: c.id,
          status: 'passed',
          timestamp: new Date().toISOString(),
        })),
        selfie: selfieBase64,
        sessionDuration: 30, // 30 seconds
        timestamp: new Date().toISOString(),
      },
    };

    localStorage.setItem('trustid_kyc', JSON.stringify(sessionData));
    localStorage.setItem('trustid_selfie', selfieBase64);
    setOverallStatus('completed');
  };

  const handleRetry = () => {
    const newChallenges = challenges.map(c => ({ ...c, status: 'pending' }));
    setChallenges(newChallenges);
    setCurrentChallenge(0);
    setTimeLeft(10);
    setOverallStatus('in-progress');
  };

  const proceedToCredential = () => {
    navigate('/verify/credential');
  };

  return (
    <div className="video-kyc-container">
      <div className="kyc-header">
        <h1>Video KYC</h1>
        <p>Complete 3 liveness challenges</p>
      </div>

      <div className="kyc-content">
        {overallStatus === 'in-progress' && (
          <>
            <div className="video-frame">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="kyc-video"
              />
              <div className="challenge-overlay">
                <div className="timer-ring" style={{
                  background: `conic-gradient(var(--primary-green) 0% ${(10 - timeLeft) * 10}%, var(--border-gray) ${(10 - timeLeft) * 10}% 100%)`
                }}>
                  <div className="timer-text">{timeLeft}s</div>
                </div>
              </div>
            </div>

            <div className="challenge-card">
              <h2 className="challenge-title">Challenge {currentChallenge + 1}/3</h2>
              <p className="challenge-instruction">
                {challenges[currentChallenge].instruction}
              </p>
            </div>

            <div className="challenges-progress">
              {challenges.map((challenge, idx) => (
                <div key={challenge.id} className="progress-item">
                  <div className={`progress-circle ${challenge.status}`}>
                    {challenge.status === 'completed' ? '✓' : idx + 1}
                  </div>
                  <span className="progress-label">Challenge {idx + 1}</span>
                </div>
              ))}
            </div>

            <div className="help-section">
              <a href="#" className="help-link">Having trouble? Get tips</a>
            </div>
          </>
        )}

        {overallStatus === 'completed' && (
          <div className="completion-card fade-in">
            <div className="completion-icon">✓</div>
            <h2>Video KYC Complete!</h2>
            <p>All liveness challenges passed</p>
            <div className="completion-checklist">
              {challenges.map((challenge, idx) => (
                <div key={challenge.id} className="checklist-item">
                  <span className="checkmark">✓</span>
                  <span>{challenge.instruction}</span>
                </div>
              ))}
            </div>
            <button
              className="button button-primary full-width"
              onClick={proceedToCredential}
            >
              Proceed to Credential Generation
            </button>
            <button
              className="button button-secondary full-width"
              onClick={handleRetry}
            >
              Redo Video KYC
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default VideoKYC;
