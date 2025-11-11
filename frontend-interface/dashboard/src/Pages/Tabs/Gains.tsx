import React, { useEffect, useState, useContext, useCallback } from 'react';
import { Header, Table, Message, Button, Grid } from 'semantic-ui-react';
import { api } from '../../api/fetch';
import { AuthContext } from '../../config/contexts';
import { Link } from 'react-router-dom';
import { moneyFormat } from '../../config/constants';

let gainsDataCache: any;
const Gains: React.FC<IGainsProps> = ({ render }) => {
    const [gainsData, setGainsData] = useState();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState();
    const auth = useContext(AuthContext);

    const fetchGains = async (token: string | null, force?: boolean) => {
        if (!token) return;
        setError(undefined);
        if (gainsDataCache && !force) {
            setGainsData(gainsDataCache);
            return;
        }
        setLoading(true);
        try {
            const resp = await api({ url: `/admin/gains`, token });
            if (resp.status === 200) {
                setGainsData(resp);
                gainsDataCache = resp;
            } else {
                setError(resp.message);
            }
        } catch (e) {
            setError(e.message);
        }
        setLoading(false);
    };

    const handleRefresh = useCallback(() => void fetchGains(auth.token, true), [auth.token]);

    useEffect(() => void fetchGains(auth.token), [auth.token]);

    if (!render) return null;

    const userFields = [
        { name: "Rank", field: "rank", alignRight: true },
        { name: "User", field: "name" },
        { name: "Strategies", field: "strategyCount", alignRight: true },
        { name: "Transactions", field: "transactionCount", alignRight: true },
        { name: "Gains", field: "gains", alignRight: true },
        { name: "Gains (%)", field: "gains%", alignRight: true },
    ];
    const strategyFields = [
        { name: "Rank", field: "rank", alignRight: true },
        { name: "User", field: "name" },
        { name: "Strategy", field: "description" },
        { name: "Symbol", field: "symbolType/symbol" },
        { name: "Type", field: "strategyType" },
        { name: "Transactions", field: "transactionCount" },
        { name: "Gains ($)", field: "gains", alignRight: true },
        { name: "Gains (%)", field: "gains%", alignRight: true },
    ];

    return <>
        <div className="dataHeader">
            <Header as="h1" content="Gains" floated="left" />
            <Button icon="refresh" onClick={handleRefresh} floated="right" loading={loading} />
        </div>
        {error && <Message error content={error} />}
        <Grid columns={2} stackable>
            <Grid.Column width="5">
                <Header as="h2" content="User Ranking" />
                <Table>
                    <Table.Header>
                        <Table.Row>
                            {userFields.map(f => <Table.HeaderCell key={f.field} content={f.name}
                                textAlign={f.alignRight ? "right" : undefined} />)}
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {gainsData && gainsData.topUsers.map((u: any, idx: number) =>
                            <Table.Row key={u.userId}>
                                <Table.Cell content={idx + 1} textAlign="right" />
                                <Table.Cell>
                                    <Link to={`/users/${u.email}`}>{u.name}</Link>
                                </Table.Cell>
                                <Table.Cell content={u.strategyCount} textAlign="right" />
                                <Table.Cell content={u.transactionCount} textAlign="right" />
                                <Table.Cell content={moneyFormat.format(u.gains)} negative={u.gains < 0} textAlign="right" />
                                <Table.Cell content={Math.round(u.gainsPercent * 100) + '%'} negative={u.gainsPercent < 0}
                                    textAlign="right" />
                            </Table.Row>
                        )}
                    </Table.Body>
                </Table>
            </Grid.Column>
            <Grid.Column width="11">
                <Header as="h2" content="Strategy Ranking" />
                <Table>
                    <Table.Header>
                        <Table.Row>
                            {strategyFields.map(f => <Table.HeaderCell key={f.field} content={f.name}
                                textAlign={f.alignRight ? "right" : undefined} />)}
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {gainsData && gainsData.topStrategies.map((s: any, idx: number) =>
                            <Table.Row key={s.strategyId}>
                                <Table.Cell content={idx + 1} textAlign="right" />
                                <Table.Cell><Link to={`/users/${s.email}`}>{s.name}</Link></Table.Cell>
                                <Table.Cell title={`Buy: ${s.buyCondition}\nSell: ${s.sellCondition}`}>
                                    <Link to={`/strategies/${s.strategyId}`}>{s.description}</Link>
                                </Table.Cell>
                                <Table.Cell content={`${s.symbol} (${s.symbolType})`} />
                                <Table.Cell content={s.strategyType} />
                                <Table.Cell content={s.transactionCount} />
                                <Table.Cell content={moneyFormat.format(s.gains)} negative={s.gains < 0}
                                    textAlign="right" />
                                <Table.Cell content={Math.round(s.gainsPercent * 100) + '%'} negative={s.gainsPercent < 0}
                                    textAlign="right" />
                            </Table.Row>
                        )}
                    </Table.Body>
                </Table>
            </Grid.Column>
        </Grid>
    </>
}

interface IGainsProps {
    render: boolean
}

export default Gains;