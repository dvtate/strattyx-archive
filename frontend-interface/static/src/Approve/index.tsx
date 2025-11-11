import React, { useState, useEffect } from 'react';
import axios from 'axios';
import queryString from 'querystring';
import { apiBaseUri } from '../globals';
import '../style.css';

const Approve = () => {
    const qs = queryString.parse(window.location.search.substr(1));
    const { strategyId, transactionId } = qs;
    const [error, setError] = useState();
    const [done, setDone] = useState(false);

    useEffect(() => {
        if (!strategyId || !transactionId) {
            setError("Invalid link; please check your email and try the link again.");
            return;
        }
        if (typeof strategyId !== "string" || typeof transactionId !== "string") {
            setError("Invalid request.")
            return;
        }
        handleSubmit(strategyId, transactionId);
    }, [strategyId, transactionId]);

    const handleSubmit = async (strategyId: string, transactionId: string) => {
        setError(undefined);
        setDone(false);
        const result = await axios.get(`${apiBaseUri}/strategy/manual/approve/${strategyId}/${transactionId}`)
            .then(resp => resp.data)
            .catch(error => (error.response && error.response.data) || error.message);
        if (result === "success") return setDone(true);
        setError(result);
    }

    document.title = "StrattyX - Approve Trade";
    return <>
        {error || (done ? "Trade was approved. You may now close this window." : null)}
        {!done && !error && <p>Please wait...</p>}
    </>
}

export default Approve;
