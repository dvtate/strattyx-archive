import React from 'react';

const Confirmation: React.FC = () => {
    return <>
        <h1 className="auth__title">Password Changed</h1>
        <p>You can now log in with the new password.</p>
        <button className="button button__accent" onClick={window.close}>Close</button>
    </>
}

export default Confirmation;