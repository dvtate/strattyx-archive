import React, { useEffect, useState, useContext, useCallback } from 'react';
import { RouteComponentProps } from 'react-router';
import { Header, Message, Button, Grid, Table, Icon } from 'semantic-ui-react';
import { api } from '../api/fetch';
import { AuthContext } from '../config/contexts';
import history from '../config/browserRoute';
import { dateFormat, moneyFormat } from '../config/constants';
import { Link } from 'react-router-dom';

const strategyCache: any = [];
const Strategy: React.FC<RouteComponentProps<IStrategyMatchProps>> = ({ match }) => {
    const strategyId = match.params.strategyId;
    const [strategy, setStrategy] = useState();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState();
    const auth = useContext(AuthContext);

    const fetchStrategy = async (strategyId: string, token: string | null, force?: boolean) => {
        if (!token) return;
        setError(undefined);
        if (!force && strategyCache[strategyId]) {
            setStrategy(strategyCache[strategyId]);
            return;
        }
        setLoading(true);
        try {
            const resp = await api({ url: `/admin/strategies/${strategyId}`, token });
            if (resp.status === 200) {
                let endQuantity = 0;
                let endBalance = 0;
                resp.transactions = resp.transactions.map((t: any) => {
                    if (t.pricePerShare) {
                        const sign = t.isBuy ? 1 : -1;
                        endQuantity += t.numShares * sign;
                        endBalance += t.totalAmount * -sign;
                    }
                    return {
                        transactionId: t.transactionId,
                        timestamp: dateFormat.format(new Date(t.timeOfDay)),
                        isBuy: Boolean(t.isBuy),
                        numShares: t.numShares,
                        pricePerShare: t.pricePerShare ? moneyFormat.format(t.pricePerShare) : '',
                        totalAmount: t.pricePerShare ? moneyFormat.format(t.totalAmount) : '',
                        endQuantity,
                        endBalance: moneyFormat.format(endBalance),
                    }
                });
                if (endQuantity && resp.quote.ts) {
                    const totalAmount = endQuantity * resp.quote.pricePerShare;
                    resp.transactions.push({
                        timestamp: dateFormat.format(resp.quote.ts),
                        isBuy: false,
                        numShares: endQuantity,
                        pricePerShare: moneyFormat.format(resp.quote.pricePerShare),
                        totalAmount: moneyFormat.format(totalAmount),
                        endQuantity: 0,
                        endBalance: moneyFormat.format(endBalance + totalAmount),
                    });
                }
                setStrategy(resp);
                strategyCache[strategyId] = resp;
            } else {
                setError(resp.message);
            }
        } catch (e) {
            setError(e.message);
        }
        setLoading(false);
    };

    const handleRefresh = useCallback(() => void fetchStrategy(strategyId, auth.token, true), [strategyId, auth.token]);

    useEffect(() => void fetchStrategy(strategyId, auth.token), [strategyId, auth.token]);

    const strategyFields = [
        { name: "Strategy ID", content: strategy && strategy.strategyId },
        { name: "User", content: strategy && <Link to={`/users/${strategy.userEmail}`}>{strategy.userName}</Link> },
        { name: "Enterprise", content: strategy && Boolean(strategy.enterprise).toString() },
        { name: "Type", content: strategy && strategy.strategyType },
        { name: "Symbol", content: strategy && `${strategy.symbol} (${strategy.symbolType})` },
        { name: "Original Strategy", content: strategy && strategy.originalStrategyId && <Link to={`/strategies/${strategy.originalStrategyId}`}>{strategy.originalStrategyId}</Link> },
        { name: "Start Date", content: strategy && dateFormat.format(new Date(strategy.startTs)) },
        { name: "End Date", content: strategy && dateFormat.format(new Date(strategy.endTs)) },
        { name: "Buy Condition", content: strategy && strategy.buyCondition },
        { name: "Buy Triggered", content: strategy && Boolean(strategy.buyTriggered).toString() },
        { name: "Buy Order", content: strategy && `${strategy.buyQuantity} ${strategy.buyUnit}` },
        { name: "Manual", content: strategy && Boolean(strategy.manualTrade).toString() },
        { name: "Sell Condition", content: strategy && strategy.sellCondition },
        { name: "Sell Triggered", content: strategy && Boolean(strategy.sellTriggered).toString() },
        { name: "Sell Order", content: strategy && `${strategy.sellQuantity} ${strategy.buyUnit}` },
        { name: "Invested", content: strategy && (strategy.totalBuy ? moneyFormat.format(strategy.totalBuy) : '') },
        { name: "Gains ($)", content: strategy && (strategy.gains > 0 ? moneyFormat.format(strategy.gains) : <span className="negativeMoney">{moneyFormat.format(strategy.gains)}</span>) },
        { name: "Gains (%)", content: strategy && (strategy.gainsPercent > 0 ? Math.round(strategy.gainsPercent * 100) + '%' : <span className="negativeMoney">{Math.round(strategy.gainsPercent * 100)}%</span>) },
    ];

    return <section>
        <div className="dataHeader">
            <Header as="h1" content={(strategy && strategy.description) || strategyId} floated="left" />
            <Button icon="refresh" onClick={handleRefresh} floated="right" loading={loading} />
            <span onClick={() => history.goBack()}>Back</span>
        </div>
        {error && <Message error content={error} />}
        <Grid className="dataFieldContent" stackable>
            {strategyFields.map(f =>
                <Grid.Column width={4} key={f.name}>
                    <div className="dataFieldMeta">{f.name}</div>{f.content}
                </Grid.Column>
            )}
        </Grid>
        <h2>Transactions</h2>
        <Table>
            <Table.Header>
                <Table.Row>
                    <Table.HeaderCell content="Timestamp" />
                    <Table.HeaderCell content="Order" />
                    <Table.HeaderCell content="End Quantity" textAlign="right" />
                    <Table.HeaderCell content="Unit Price" textAlign="right" />
                    <Table.HeaderCell content="Total Amount" textAlign="right" />
                    <Table.HeaderCell content="End Balance" textAlign="right" />
                </Table.Row>
            </Table.Header>
            <Table.Body>
                {strategy && strategy.transactions && strategy.transactions.map((t: any) =>
                    <Table.Row key={t.transactionId || 0} warning={!t.transactionId}>
                        <Table.Cell content={t.timestamp} />
                        <Table.Cell>
                            <Icon name={t.isBuy ? "download" : "upload"} /> {t.isBuy ? '+' : '-'}{t.numShares}
                        </Table.Cell>
                        <Table.Cell content={t.endQuantity} textAlign="right" />
                        <Table.Cell content={t.pricePerShare} textAlign="right" />
                        <Table.Cell content={t.totalAmount} textAlign="right" />
                        <Table.Cell content={t.endBalance} textAlign="right" />
                    </Table.Row>
                )}
            </Table.Body>
        </Table>
    </section>
}

interface IStrategyMatchProps {
    strategyId: string
}

export default Strategy;