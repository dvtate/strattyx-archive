import React, { useCallback } from 'react';
import { Menu } from 'semantic-ui-react';
import querystring from 'querystring';
import history from '../config/browserRoute';
import Activity from './Tabs/Activity';
import UserList from './Tabs/UserList';
import Gains from './Tabs/Gains';

const Home: React.FC<IHomeProps> = ({ onLogout }) => {
    const qs = querystring.parse(history.location.search.substring(1));
    const tab = qs.tab || 'activity';

    const handleChangeTab = useCallback((e, data) => history.replace(`?tab=${data.name}`), []);

    return <section>
        <Menu pointing secondary>
            <Menu.Item name="activity" active={tab === "activity"} onClick={handleChangeTab} />
            <Menu.Item name="users" active={tab === "users"} onClick={handleChangeTab} />
            <Menu.Item name="gains" active={tab === "gains"} onClick={handleChangeTab} />
            <Menu.Menu position="right">
                <Menu.Item name="Logout" onClick={onLogout} active={false} />
            </Menu.Menu>
        </Menu>
        <Activity render={tab === "activity"} />
        <UserList render={tab === "users"} />
        <Gains render={tab === "gains"} />
    </section>
};

interface IHomeProps {
    onLogout: () => void
}

export default Home;
