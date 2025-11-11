import React from 'react';

class Error extends React.PureComponent<IErrorProps> {
    public render() {
        const { status } = this.props;
        return <>
            <h1 className="auth__title">Error</h1>
            <p>{status}</p>
            <p>Please check your email or request a reset
                password code again from the mobile app.</p>
            <button className="button button__accent" onClick={window.close}>Close</button>
        </>
    }
}

interface IErrorProps {
    status: string
}

export default Error;