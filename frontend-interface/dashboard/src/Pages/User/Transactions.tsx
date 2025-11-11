import React, { useState, useEffect, useCallback } from 'react';
import { Table, Icon } from "semantic-ui-react"
import { dateFormat, moneyFormat } from '../../config/constants';

const Transactions: React.FC<ITransactionsProps> = ({ transactions, render }) => {
    const [trans, setTrans] = useState(transactions);
    const [sort, setSort] = useState("transactionId");
    const [sortDir, setSortDir] = useState("descending" as "ascending" | "descending");
    useEffect(() => setTrans(transactions), [transactions]);

    const handleSort = useCallback((e: any) => {
        const field = e.target.dataset.field;
        if (field === sort) {
            setSortDir(sortDir => sortDir === "ascending" ? "descending" : "ascending");
            return setTrans(trans => trans.slice().reverse());
        }
        const newSortDir = field === "firm" ? "ascending" : "descending";
        const dir = newSortDir === "ascending" ? 1 : -1;
        setSort(field);
        setSortDir(newSortDir);
        setTrans(trans => trans
            .slice()
            .sort((a: any, b: any) => {
                const va = a[field];
                const vb = b[field];
                return va > vb ? dir : va < vb ? -dir : 0
            }));
    }, [sort]);

    const fields = [
        { title: "Transaction ID", name: "transactionId" },
        { title: "Strategy", name: "strategyId" },
        { title: "Firm", name: "firm" },
        { title: "Timestamp", name: "timeOfDay" },
        { title: "Order", name: "isBuy" },
        { title: "Price", name: "pricePerShare" },
    ];

    if (!render) return null;

    return <Table sortable>
        <Table.Header>
            <Table.Row>
                {fields.map(f =>
                    <Table.HeaderCell key={f.name} content={f.title}
                        sorted={sort === f.name ? sortDir : undefined}
                        data-field={f.name} onClick={handleSort} />
                )}
            </Table.Row>
        </Table.Header>
        <Table.Body>
            {trans.map((t: any) =>
                <Table.Row key={t.transactionId} negative={!t.pricePerShare}>
                    <Table.Cell content={t.transactionId} className="tooltip"
                        title={`Original transaction number: ${t.brokerTransactionId}`} />
                    <Table.Cell content={`${t.strategyId}: ${t.strategyDescription}`} style={{ textOverflow: "ellipsis" }} />
                    <Table.Cell content={t.firm} />
                    <Table.Cell content={dateFormat.format(new Date(t.timeOfDay))} />
                    <Table.Cell>
                        <Icon name={t.isBuy ? "download" : "upload"} title={t.isBuy ? "Buy" : "Sell"} />
                        {`${t.numShares} ${t.symbol}`}
                    </Table.Cell>
                    <Table.Cell content={t.pricePerShare ? moneyFormat.format(t.pricePerShare) : ''} />
                </Table.Row>
            )}
        </Table.Body>
    </Table>
}

interface ITransactionsProps {
    transactions: ITransaction[]
    render: boolean
}
interface ITransaction {
    transactionId: number
    brokerTransactionId?: string
    strategyId: number
    firm: string
    timeOfDay: number
    isBuy: number
    numShares: number
    symbol: string
}

export default Transactions;
