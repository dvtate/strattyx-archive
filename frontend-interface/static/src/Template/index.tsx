import React from 'react';
import queryString from 'querystring';
import Form from './Form';
import './template.css';

const App: React.FC = () => {
    const qs = queryString.parse(window.location.search.substr(1));
    const { templateId } = qs;

    if (!templateId) return <div>No template specified</div>

    const templates = templateId instanceof Array ? templateId : [templateId];

    return <>
        {templates
            .map(t => Number(t))
            .filter(t => Boolean(t))
            .map(t => <Form key={t} templateId={t} />)}
    </>
}

export default App;
