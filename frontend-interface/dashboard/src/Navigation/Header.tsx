import React, { useContext } from 'react';
import { basepath } from '../config/constants';
import { AuthContext } from '../config/contexts';
import { Link } from 'react-router-dom';
import history from '../config/browserRoute';

const Header: React.FC = () => {
    const auth = useContext(AuthContext);
    return <header>
        <Link to="/home"><img src={`${basepath}/logo.png`} alt="" className="App-logo" /></Link>
        {auth.identity && <h1 onClick={() => history.push("/home")}>StrattyX Dashboard</h1>}
        <div className="welcome">
            {auth.identity && auth.identity.email}
        </div>
    </header>
}

export default Header;
