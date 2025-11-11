import React, { useState, useEffect, useCallback } from 'react';
import { Router, Switch, Route } from 'react-router';
import history from './config/browserRoute';
import './App.css';
import { AuthContext } from './config/contexts';
import { api } from './api/fetch';
import Header from './Navigation/Header';
import Login from './Pages/Login';
import Home from './Pages/Home';
import User from './Pages/User/User';
import Strategy from './Pages/Strategy';

const App: React.FC = () => {
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [auth, setAuth] = useState({ token } as IAuthContext);

    const handleLogout = useCallback(() => {
        localStorage.removeItem('token');
        setToken(null);
        setAuth({ token: null })
        history.push('/'); // in case we are in some other page
    }, []);
    const getIdentity = useCallback(async (token: string) => {
        try {
            const identity = await api({ url: "/describe/user", token }) as IApiDescribeUserResponse;
            if (identity.status === 200) return setAuth({ token, identity }); // success
        } catch (e) { /* next is failure */ }
        handleLogout(); // some other status/error (eg. session expired)
    }, [handleLogout]);

    const renderLogin = useCallback(() => <Login setToken={setToken} />, []);

    useEffect(() => {
        if (token) return void getIdentity(token);
        history.push('/'); // in case we are in some other page
    }, [token, getIdentity]);

    return (
        <Router history={history}>
            <AuthContext.Provider value={auth}>
                <Header />
                <div className="App">
                    <Switch>
                        {!token && renderLogin()}
                        <Route path="/" exact render={renderLogin} />
                        <Route path="/home" render={() => <Home onLogout={handleLogout} />} />
                        <Route path="/users/:email" component={User} />
                        <Route path="/strategies/:strategyId" component={Strategy} />
                    </Switch>
                </div>
            </AuthContext.Provider>
        </Router>
    );
}

export default App;
