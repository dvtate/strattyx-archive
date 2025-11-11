import React, { useState, useContext } from 'react';
import { Card, Icon, Modal, Table, Message } from 'semantic-ui-react';
import { api } from '../../api/fetch';
import { AuthContext } from '../../config/contexts';
import { moneyFormat, numberFormat } from '../../config/constants';

const Brokers: React.FC<IBrokersProps> = ({ brokers, render }) => {
    const [positions, setPositions] = useState();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState();
    const [showPositions, setShowPositions] = useState(false);
    const auth = useContext(AuthContext);

    const handleShowPositions = async (brokerId: number) => {
        if (!brokerId) return;
        setLoading(true);
        setShowPositions(true);
        setError(undefined);
        setPositions(undefined);
        try {
            const response = await api({ url: `/admin/positions/${brokerId}`, token: auth.token });
            setPositions(response.positions);
        } catch (e) {
            setError(e.message);
        }
        setLoading(false);
    }

    if (!render) return null;
    return <>
        <Card.Group>
            {brokers.map((b: any) =>
                <Card key={b.brokerId} color={b.error ? "red" : undefined} data-broker={b.brokerId}
                    onClick={b.firm === "paper" || b.firm === "cryptosim"
                        ? () => handleShowPositions(b.brokerId)
                        : undefined}>
                    <Card.Content>
                        <Card.Header content={b.firm} />
                        <Card.Meta content={`Id: ${b.brokerId}`} />
                        {Boolean(b.error) && <Card.Description>
                            <Icon name="warning sign" color="red" /> {b.errorMessage}
                        </Card.Description>}
                    </Card.Content>
                    {Boolean(b.accountCount > 1 || b.strategyCount || b.positionCount) && <Card.Content>
                        {b.accountCount > 1 && <div><Icon name="money" /> {b.accountCount} accounts</div>}
                        {Boolean(b.strategyCount) && <div><Icon name="settings" /> {b.strategyCount} {b.strategyCount === 1 ? "strategy" : "strategies"}</div>}
                        {Boolean(b.positionCount) && <div><Icon name="chart line" /> {b.positionCount} {b.positionCount === 1 ? "position" : "positions"}</div>}
                    </Card.Content>}
                </Card>
            )}
        </Card.Group>
        {showPositions && <Modal closeOnEscape dimmer="blurring" onClose={() => setShowPositions(false)} open closeIcon>
            <Modal.Header>
                Positions {loading && <Icon name="spinner" loading />}
            </Modal.Header>
            <Modal.Content>
                {error && <Message header="Error" content={error} />}
                <Table>
                    <Table.Header>
                        <Table.Row>
                            <Table.HeaderCell content="Symbol" />
                            <Table.HeaderCell content="Quantity" textAlign="right" />
                            <Table.HeaderCell content="Avg Price" textAlign="right" />
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {positions && positions.map((p: any) =>
                            <Table.Row key={p.symbol}>
                                <Table.Cell content={p.symbol} />
                                <Table.Cell content={numberFormat.format(p.quantity)} textAlign="right" />
                                <Table.Cell content={moneyFormat.format(p.avgPrice)} textAlign="right" />
                            </Table.Row>
                        )}
                    </Table.Body>
                </Table>
            </Modal.Content>
        </Modal>}
    </>;
}

interface IBrokersProps {
    brokers: any[]
    render: boolean
}

export default Brokers;
