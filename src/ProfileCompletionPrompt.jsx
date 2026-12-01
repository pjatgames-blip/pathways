import React from 'react';
import { needsProfileCompletion } from './validation.js';

export function ProfileCompletionPrompt({ session, student, activePage, navigate, children }) {
  const blocked =
    session?.role === 'student' &&
    needsProfileCompletion(student) &&
    activePage !== 'profile';

  if (!blocked) {
    return children ?? null;
  }

  return (
    <div className="cas-root">
      <div className="cas-hub">
        <div
          className="cas-card"
          style={{
            maxWidth: 560,
            margin: '48px auto',
            padding: '32px',
            textAlign: 'center',
          }}
        >
          <p className="pp-eyebrow" style={{ marginBottom: 8 }}>
            WELCOME TO PODAR PATHWAYS
          </p>
          <h2 className="cas-hub-title" style={{ fontSize: '1.65rem', marginBottom: 10 }}>
            Complete your student profile
          </h2>
          <p className="pp-subtitle" style={{ margin: '0 auto 22px', maxWidth: 420 }}>
            Add your 10-digit mobile number and career goal to finish setting up your profile and unlock all workspace pages.
          </p>
          <button
            type="button"
            className="cas-btn cas-btn-primary"
            onClick={() => navigate('profile', { params: { tab: 'edit' } })}
          >
            Complete your profile
          </button>
        </div>
      </div>
    </div>
  );
}
