import React, { useState, useEffect, useContext, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Header, Table, Button, Message, Statistic, Grid, Icon } from 'semantic-ui-react';
import { api } from '../../api/fetch';
import { AuthContext } from '../../config/contexts';
import { moneyFormat } from '../../config/constants';
import history from '../../config/browserRoute';

const countUnique = (list: string[]) =>
    list.sort().reduce((prev, str) => prev.str === str ? prev : { count: prev.count + 1, str }, { count: 0, str: null as string | null }).count

const suffixes = ['', 'k', 'MM', 'B'];
const formatTotalGains = (gains: number) => {
    let suf = 0;
    while (gains > 1000) {
        gains = gains / 1000;
        suf++;
    }
    return `${Math.floor(gains)}${suffixes[suf]}`;
}

let activityDataCache: any;
const Activity: React.FC<IActivityProps> = ({ render }) => {
    const [activityData, setActivityData] = useState();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState();
    const auth = useContext(AuthContext);

    const getCurrentUsers = useCallback(async () => {
        if (!auth.token) return;
        setError(undefined);
        if (activityDataCache) {
            setActivityData(activityDataCache);
            return;
        }
        setLoading(true);
        try {
            const resp = await api({ url: "/admin/activity", token: auth.token });
            if (resp.status === 200) {
                setActivityData(resp);
                activityDataCache = resp;
                // sometimes there is a double request and we have to clear any error that happened in a race condition
                setError(undefined);
            } else {
                if (resp.message === "Error: token expired") history.push('/');
                setError(resp.message);
            }
        } catch (e) {
            setError(e.message);
        }
        setLoading(false);
    }, [auth.token]);

    const handleRefresh = useCallback(() => {
        activityDataCache = undefined;
        getCurrentUsers();
    }, []);

    useEffect(() => {
        getCurrentUsers();
        const th = setInterval(handleRefresh, 1000 * 60);
        return () => clearInterval(th);
    }, [getCurrentUsers]);

    if (!render) return null;
    const gainsFormatted = activityData && formatTotalGains(Math.abs(activityData.gains));
    const gains = activityData
        ? activityData.gains < 0
            ? `(${gainsFormatted})`
            : gainsFormatted
        : '';
    const now = Date.now();
    return <div>
        <Button icon="refresh" onClick={handleRefresh} floated="right" loading={loading} />
        {activityData && <div className="statisticsTable">
            <Statistic label="Total Users" value={Number(activityData.userCount)} />
            <Statistic label="Active Users" value={countUnique(activityData.loggedUsers.map((u: any) => u.email))} />
            <Statistic label="Active Sessions" value={activityData.loggedUsers.length} />
            <Statistic label="Strategies" value={Number(activityData.strategyCount)} />
            <Statistic label="Active Strategies" value={Number(activityData.activeStrategyCount)} />
            <Statistic label="Total Gains ($)" value={gains} color={activityData.gains < 0 ? "red" : "blue"} />
            <Statistic label="Average Gains (%)" value={`${Math.round(activityData.gainsPercent * 100)}%`} color={activityData && activityData.gainsPercent < 0 ? "red" : "blue"} />
        </div>}
        {error && <Message error content={error} />}
        {activityData && <Grid columns={2}>
            <Grid.Column width={5}>
                <div className="dataHeader">
                    <Header as="h2" content="Currently logged-in users" floated="left" />
                </div>
                <Table>
                    <Table.Header>
                        <Table.Row>
                            <Table.HeaderCell content="Name" />
                            <Table.HeaderCell content="Email" />
                            <Table.HeaderCell content="Login" />
                            <Table.HeaderCell content="Token" />
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {activityData.loggedUsers.map((u: any) =>
                            <Table.Row key={u.authToken}>
                                <Table.Cell>
                                    <Link to={`/users/${u.email}`}>{u.name}</Link>
                                </Table.Cell>
                                <Table.Cell content={u.email} />
                                <Table.Cell content={new Date(u.login).toLocaleTimeString()} />
                                <Table.Cell content={u.authToken + '…'} className="code" />
                            </Table.Row>
                        )}
                    </Table.Body>
                </Table>
            </Grid.Column>
            <Grid.Column width={11}>
                <div className="dataHeader">
                    <Header as="h2" content="Recent trades" floated="left" />
                </div>
                <Table>
                    <Table.Header>
                        <Table.Row>
                            <Table.HeaderCell content="Timestamp" />
                            <Table.HeaderCell content="User" />
                            <Table.HeaderCell content="Strategy" />
                            <Table.HeaderCell content="Order" />
                            <Table.HeaderCell content="Price" textAlign="right" />
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {activityData.recentTransactions.map((t: any) =>
                            <Table.Row key={t.transactionId}>
                                <Table.Cell content={t.timeOfDay < now - 1000 * 60 * 60 * 24
                                    ? new Date(t.timeOfDay).toLocaleDateString()
                                    : new Date(t.timeOfDay).toLocaleTimeString()} />
                                <Table.Cell>
                                    <Link to={`/users/${t.email}`}>{t.name}</Link>
                                </Table.Cell>
                                <Table.Cell title={`Buy: ${t.buyCondition}\nSell: ${t.sellCondition}`}>
                                    <Link to={`/strategies/${t.strategyId}`}>{t.description}</Link>
                                </Table.Cell>
                                <Table.Cell>
                                    <Icon name={t.isBuy ? "download" : "upload"} title={t.isBuy ? "Buy" : "Sell"} />
                                    {`${t.numShares} ${t.symbol}`}
                                </Table.Cell>
                                <Table.Cell textAlign="right" content={t.pricePerShare ? moneyFormat.format(t.pricePerShare) : ''} />
                            </Table.Row>
                        )}
                    </Table.Body>
                </Table>
            </Grid.Column>
        </Grid>}
    </div>
};

interface IActivityProps {
    render: boolean
}

export default Activity;