import React, { useEffect } from 'react';
import queryString from 'querystring';
import './App.css';
import Form from './Form';

const foolWebView = () => { // ugly hack we found online, to make webview not crash sometimes
    const originalPostMessage = window.postMessage;
    const patchedPostMessage = function (message: any, targetOrigin: any, transfer: any) {
        originalPostMessage(message, targetOrigin, transfer);
    };
    patchedPostMessage.toString = () =>
        String(Object.hasOwnProperty).replace('hasOwnProperty', 'postMessage');
    window.postMessage = patchedPostMessage;
}

const App: React.FC = () => {
    const qs = queryString.parse(window.location.search.substr(1));
    const { templateId } = qs;

    useEffect(foolWebView, []);

    if (!templateId) return <div>No template specified</div>
    if (templateId instanceof Array) {
        return <>
            {templateId.map(t => <Form key={t} templateId={Number(t)} />)}
        </>
    }
    return <Form templateId={Number(templateId)} />
}

export default App;
