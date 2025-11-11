import React, { useEffect, useState, useContext, useCallback } from 'react';
import { Header, Table, Message, Button, Icon, Pagination, PaginationProps } from 'semantic-ui-react';
import { api } from '../../api/fetch';
import { AuthContext } from '../../config/contexts';
import { Link } from 'react-router-dom';
import { moneyFormat } from '../../config/constants';

const userDataCache: any = {};
const UserList: React.FC<IUserListProps> = ({ render }) => {
    const [userData, setUserData] = useState();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState();
    const [page, setPage] = useState(1);
    const [sort, setSort] = useState("creationDate");
    const [sortDir, setSortDir] = useState("descending" as "ascending" | "descending");
    const auth = useContext(AuthContext);

    const fetchUsers = async (page: number, sort: string, sortDir: string, token: string | null) => {
        if (!token) return;
        const key = [page, sort, sortDir].join('-');
        const cache = userDataCache[key];
        setError(undefined);
        if (cache) {
            setUserData(cache);
            return;
        }
        setLoading(true);
        try {
            const resp = await api({ url: `/admin/users?page=${page}&sort=${sort}&sortDir=${sortDir}`, token });
            if (resp.status === 200) {
                setUserData(resp);
                userDataCache[key] = resp;
            } else {
                setError(resp.message);
            }
        } catch (e) {
            setError(e.message);
        }
        setLoading(false);
    };

    const handleRefresh = useCallback(() => {
        for (const key in userDataCache) delete userDataCache[key];
        fetchUsers(page, sort, sortDir, auth.token)
    }, [page, sort, sortDir, auth.token]);
    const handleSort = useCallback((e) => {
        const newSort = e.target.dataset.field;
        if (sort === newSort) {
            setSortDir(sortDir => sortDir === "ascending" ? "descending" : "ascending");
        } else {
            setSort(newSort);
            setSortDir(newSort === "name" || newSort === "email" ? "ascending" : "descending");
            setPage(1);
        }
    }, [sort]);

    useEffect(() => void fetchUsers(page, sort, sortDir, auth.token), [page, sort, sortDir, auth.token]);
    const handlePageChange = (event: React.MouseEvent<HTMLAnchorElement, MouseEvent>, data: PaginationProps) =>
        setPage(Number(data.activePage));

    if (!render) return null;

    const fields = [
        { name: "Name", field: "name" },
        { name: "Email", field: "email" },
        { name: "Signup", field: "creationDate" },
        { name: "Last Login", field: "lastLoginDate" },
        { name: "Strategies", field: "strategyCount" },
        { name: "Transactions", field: "transactionCount" },
        { name: "Gains ($)", field: "gains", alignRight: true },
        { name: "Gains (%)", field: "gains%", alignRight: true },
        { name: "Status" },
    ];

    return <>
        <div className="dataHeader">
            <Header as="h1" content="Users" floated="left" />
            <Button icon="refresh" onClick={handleRefresh} floated="right" loading={loading} />
        </div>
        {error && <Message error content={error} />}
        <Table stackable sortable>
            <Table.Header>
                <Table.Row>
                    {fields.map(f =>
                        <Table.HeaderCell key={f.name} content={f.name} onClick={f.field ? handleSort : undefined} data-field={f.field}
                            sorted={sort === f.field ? sortDir : undefined} disabled={f.field === undefined}
                            textAlign={f.alignRight ? "right" : undefined} />
                    )}
                </Table.Row>
            </Table.Header>
            <Table.Body>
                {userData && userData.users.map((u: any) =>
                    <Table.Row key={u.userId}>
                        <Table.Cell>
                            <Link to={`/users/${u.email}`}>
                                {u.name}
                            </Link>
                        </Table.Cell>
                        <Table.Cell content={u.email} />
                        <Table.Cell content={new Date(u.creationDate).toLocaleDateString()} />
                        <Table.Cell content={new Date(u.lastLoginDate).toLocaleDateString()} />
                        <Table.Cell content={u.strategyCount} />
                        <Table.Cell content={u.transactionCount} />
                        <Table.Cell content={u.gains && moneyFormat.format(u.gains)} textAlign="right" />
                        <Table.Cell content={u.gainsPercent && Math.round(u.gainsPercent * 100) + '%'} textAlign="right" />
                        <Table.Cell>
                            {Boolean(u.enterprise) && <Icon name="suitcase" title="Enterprise user" />}
                            {!u.emailValidated && <Icon name="clock outline" title="Email not validated" />}
                            {Boolean(u.managerApproved) && <Icon name="group" title="Manager subscription" />}
                            {Boolean(u.noEmailNotifs) && <Icon name="envelope" title="Opt-out" />}
                            {Boolean(u.isManager) && <Icon name="sitemap" title="User is a Manager" />}
                            {Boolean(u.isAdmin) && <Icon name="chess king" color="pink" title="User is an Admin" />}
                        </Table.Cell>
                    </Table.Row>
                )}
            </Table.Body>
            <Table.Footer>
                <Table.Row>
                    <Table.HeaderCell colSpan={8}>
                        <Pagination activePage={page} totalPages={(userData && userData.lastPage) || 1}
                            onPageChange={handlePageChange} floated="right" />
                    </Table.HeaderCell>
                </Table.Row>
            </Table.Footer>
        </Table>
    </>
}

interface IUserListProps {
    render: boolean
}

export default UserList;