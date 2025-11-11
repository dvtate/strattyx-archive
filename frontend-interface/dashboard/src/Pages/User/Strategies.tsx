import React, { useState, useEffect, useCallback } from 'react';
import { Table, Icon } from "semantic-ui-react"
import { dateFormat, moneyFormat } from '../../config/constants';
import { Link } from 'react-router-dom';

const Strategies: React.FC<IStrategiesProps> = ({ strategies, render }) => {
    const [strats, setStrats] = useState(strategies);
    const [sort, setSort] = useState("startTs");
    const [sortDir, setSortDir] = useState("descending" as "ascending" | "descending");
    useEffect(() => setStrats(strategies), [strategies]);

    const handleSort = useCallback((e: any) => {
        const field = e.target.dataset.field;
        if (field === sort) {
            setSortDir(sortDir => sortDir === "ascending" ? "descending" : "ascending");
            return setStrats(trans => trans.slice().reverse());
        }
        const newSortDir = field === "firm" ? "ascending" : "descending";
        const dir = newSortDir === "ascending" ? 1 : -1;
        setSort(field);
        setSortDir(newSortDir);
        const [field1, field2] = field.split('/');
        setStrats(trans => trans
            .slice()
            .sort((a: any, b: any) => {
                const v1a = a[field1];
                const v1b = b[field1];
                const r = v1a > v1b ? dir : v1a < v1b ? -dir : 0;
                if (r !== 0 || !field2) return r;
                const v2a = a[field2];
                const v2b = b[field2];
                return v2a > v2b ? dir : v2a < v2b ? -dir : 0;
            }));
    }, [sort]);

    if (!render) return null;

    const fields = [
        { title: "Strategy ID", name: "strategyId" },
        { title: "Created", name: "startTs" },
        { title: "Description", name: "description" },
        { title: "Type", name: "strategyType/manualTrade" },
        { title: "Account", name: "firm/accountId" },
        { title: "Symbol", name: "symbolType/symbol" },
        { title: "Buy", name: "buyTriggered/buyQuantity" },
        { title: "Sell", name: "sellTriggered/sellQuantity" },
        { title: "Gains ($)", name: "gains", alignRight: true },
        { title: "Gains (%)", name: "gainsPercent", alignRight: true },
    ];

    const now = Date.now();
    return <Table sortable>
        <Table.Header>
            <Table.Row>
                {fields.map(f =>
                    <Table.HeaderCell content={f.title} key={f.name} onClick={handleSort}
                        sorted={sort === f.name ? sortDir : undefined} data-field={f.name}
                        textAlign={f.alignRight ? "right" : undefined} />
                )}
            </Table.Row>
        </Table.Header>
        <Table.Body>
            {strats.map((s: any) =>
                <Table.Row key={s.strategyId}>
                    <Table.Cell warning={s.endTs < now} title={s.endTs < now
                        ? "Expired on " + dateFormat.format(new Date(s.endTs))
                        : "Active since " + dateFormat.format(new Date(s.startTs))}>
                        <Link to={`/strategies/${s.strategyId}`}>{s.strategyId}</Link>
                    </Table.Cell>
                    <Table.Cell content={dateFormat.format(new Date(s.startTs))} />
                    <Table.Cell content={s.description} style={{ textOverflow: "ellipsis" }} />
                    <Table.Cell>
                        {s.strategyType}
                        {Boolean(s.manualTrade) && <Icon name="hand paper outline" />}
                    </Table.Cell>
                    <Table.Cell content={`${s.firm} ${s.accountId}`} />
                    <Table.Cell content={`${s.symbol} (${s.symbolType})`} />
                    <Table.Cell content={`${s.buyQuantity} ${s.buyUnit}`} className="tooltip"
                        positive={Boolean(s.buyTriggered)} title={s.buyCondition} />
                    <Table.Cell content={`${s.sellQuantity} ${s.sellUnit}`} className="tooltip"
                        positive={Boolean(s.sellTriggered)} title={s.sellCondition} />
                    <Table.Cell content={moneyFormat.format(s.gains)} negative={s.gains < 0}
                        textAlign="right" />
                    <Table.Cell content={s.gainsPercent ? Math.round(s.gainsPercent * 100) + '%' : ''} negative={s.gains < 0}
                        textAlign="right" />
                </Table.Row>
            )}
        </Table.Body>
    </Table>
}

interface IStrategiesProps {
    strategies: IStrategy[]
    render: boolean
}
interface IStrategy {
    transactionId: number
    brokerTransactionId?: string
    strategyId: number
    firm: string
    timeOfDay: number
    isBuy: number
    numShares: number
    symbol: string
}

export default Strategies;
