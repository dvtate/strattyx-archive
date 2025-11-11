import React, { useState, useCallback } from 'react';
import { Form, Button, Message } from 'semantic-ui-react';
import { createHash } from 'crypto';
import history from '../config/browserRoute';
import { api } from '../api/fetch';

const Login: React.FC<ILoginProps> = ({ setToken }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleSubmit = useCallback(async () => {
        setLoading(true);
        setError(undefined);
        try {
            const passwordHash = createHash('sha512')
                .update(`${email.toLowerCase()}${password}`)
                .digest('hex');
            const resp = await api({
                url: `/signin/${encodeURIComponent(email)}`,
                method: 'POST',
                body: { password: passwordHash, admin: true },
            });
            if (resp.status === 200) {
                localStorage.setItem("token", resp.message);
                setToken(resp.message);
                return history.push('/home');
            }
            if (resp.status === 403) window.location.href = "https://www.strattyx.com"; // not admin
            setError(resp.message || resp.statusText);
        } catch (e) {
            setError(e.message);
        }
        setLoading(false);
    }, [email, password, setToken]);

    return <section>
        <div className="login">
            <Form size="huge" onSubmit={handleSubmit} loading={loading} error={Boolean(error)}>
                <Form.Input required label="Email" value={email}
                    onChange={e => setEmail(e.target.value)} autoComplete="username" />
                <Form.Input required label="Password" type="password" value={password}
                    onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
                <Message error header="Could not log in" content={error} />
                <Button primary content="Login" size="huge" />
            </Form>
        </div>
    </section>
}

interface ILoginProps {
    setToken: (token: string) => void
}

export default Login;