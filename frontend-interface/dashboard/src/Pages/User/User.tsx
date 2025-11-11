import React, { useEffect, useState, useContext, useCallback } from 'react';
import { RouteComponentProps } from 'react-router';
import { Header, Grid, Message, Button, Menu, Label } from 'semantic-ui-react';
import querystring from 'querystring';
import { api } from '../../api/fetch';
import { AuthContext } from '../../config/contexts';
import { dateFormat, moneyFormat } from '../../config/constants';
import history from '../../config/browserRoute';
import Transactions from './Transactions';
import Strategies from './Strategies';
import Brokers from './Brokers';

const userCache: any = {};
const User: React.FC<RouteComponentProps<IUserMatchProps>> = ({ match }) => {
    const email = match.params.email;
    const [user, setUser] = useState();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState();
    const auth = useContext(AuthContext);
    const qs = querystring.parse(history.location.search.substring(1));
    const tab = qs.tab || 'info';

    const fetchUser = async (email: string, token: string | null, force?: boolean) => {
        if (!token) return;
        setError(undefined);
        if (userCache[email] && !force) {
            setUser(userCache[email]);
            return;
        }
        setLoading(true);
        try {
            const resp = await api({ url: `/admin/users/${encodeURIComponent(email)}`, token });
            if (resp.status === 200) {
                resp.gains = resp.strategies.reduce((p: number, s: any) => p + s.gains, 0);
                const totalBuy = resp.strategies.reduce((p: number, s: any) => p + s.totalBuy, 0);
                resp.gainsPercent = totalBuy && resp.gains / totalBuy;
                setUser(resp);
                userCache[email] = resp;
            } else {
                setError(resp.message);
            }
        } catch (e) {
            setError(e.message);
        }
        setLoading(false);
    };

    const handleRefresh = useCallback(() => void fetchUser(email, auth.token, true), [email, auth.token]);
    const handleChangeTab = useCallback((e, data) => history.replace(`?tab=${data.name}`), []);

    useEffect(() => void fetchUser(email, auth.token), [email, auth.token]);

    const userFields = [
        { name: "User ID", content: user && user.userId },
        { name: "First Name", content: user && user.firstName },
        { name: "Last Name", content: user && user.lastName },
        { name: "Market Username", content: user && user.username },
        { name: "Enterprise", content: user && Boolean(user.enterprise).toString() },
        { name: "Email Validated", content: user && (user.emailValidated ? 'yes' : `no (${user.emailValidationCode})`) },
        { name: "Signup Date", content: user && dateFormat.format(new Date(user.creationDate)) },
        { name: "Signup IP", content: user && user.creationIp },
        { name: "Opted Out", content: user && Boolean(user.noEmailNotifs).toString() },
        { name: "Day Trading", content: user && Boolean(user.allowDayTrading).toString() },
        { name: "Last Password Reset", content: user && (user.passwordResetExpiration ? dateFormat.format(new Date(user.passwordResetExpiration)) : "never") },
        { name: "Last Login", content: user && (user.lastLoginDate ? dateFormat.format(new Date(user.lastLoginDate)) : "never") },
        { name: "Logins: Active", content: user && (user.countActiveLogin ? <Label color="green">{user.countActiveLogin}</Label> : "none") },
        { name: "Logins: Total", content: user && Number(user.countLogin) },
        { name: "Login Failures (5 min)", content: user && (user.countLoginFailures5min ? <Label color="red">{user.countLoginFailures5min}</Label> : "0") },
        { name: "Login Failures (60 min)", content: user && (user.countLoginFailures60min ? <Label color="red">{user.countLoginFailures60min}</Label> : "0") },
        { name: "Manager", content: user && (user.managerId ? user.managerName : 'none') },
        { name: "Logins: Manager", content: user && Number(user.countManagerLogin) },
        { name: "Gains ($)", content: user && (user.gains > 0 ? moneyFormat.format(user.gains) : <span className="negativeMoney">{moneyFormat.format(user.gains)}</span>) },
        { name: "Gains (%)", content: user && (!user.gainsPercent ? 'n/a' : user.gainsPercent > 0 ? Math.round(user.gainsPercent * 100) + '%' : <span className="negativeMoney">{Math.round(user.gainsPercent * 100)}%</span>) },
        { name: "Simulation Balance", content: user && moneyFormat.format(user.simulatorCashBalance) },
    ];

    return <section>
        <div className="dataHeader">
            <Header as="h1" content={email} floated="left" />
            <Button icon="refresh" onClick={handleRefresh} floated="right" loading={loading} />
            <span onClick={() => history.goBack()}>Back</span>
        </div>
        {error && <Message error content={error} />}
        <Menu pointing secondary>
            <Menu.Item name="info" active={tab === "info"} onClick={handleChangeTab} />
            <Menu.Item name="brokers" active={tab === "brokers"} onClick={handleChangeTab} disabled={!user || !user.brokers.length}>
                Brokers
                {Boolean(user && user.brokers.length) && <Label color={user.brokers.find((b: any) => b.error) ? "red" : "blue"} content={user.brokers.length} />}
            </Menu.Item>
            <Menu.Item name="strategies" active={tab === "strategies"} onClick={handleChangeTab} disabled={!user || !user.strategies.length}>
                Strategies
                {Boolean(user && user.strategies.length) && <Label color="blue" content={user.strategies.length} />}
            </Menu.Item>
            <Menu.Item name="transactions" active={tab === "transactions"} onClick={handleChangeTab} disabled={!user || !user.transactions.length}>
                Transactions
                {Boolean(user && user.transactions.length) && <Label color="blue" content={user.transactions.length} />}
            </Menu.Item>
            <Menu.Menu position="right">
                <Menu.Item name="Home" onClick={() => history.push("/home")} active={false} />
            </Menu.Menu>
        </Menu>

        {tab === "info" &&
            <Grid className="dataFieldContent" stackable>
                {userFields.map(f =>
                    <Grid.Column width={4} key={f.name}>
                        <div className="dataFieldMeta">{f.name}</div>{f.content}
                    </Grid.Column>
                )}
            </Grid>}
        {user && <Brokers brokers={user.brokers} render={tab === "brokers"} />}
        {user && <Strategies strategies={user.strategies} render={tab === "strategies"} />}
        {user && <Transactions transactions={user.transactions} render={tab === "transactions"} />}
    </section>
}

interface IUserMatchProps {
    email: string
}

export default User;