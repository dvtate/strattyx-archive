import React from 'react';
import axios, { AxiosError } from 'axios';
import { apiBaseUri } from '../globals';
import '../style.css';

class EnterCode extends React.Component<IEnterCodeProps, IEnterCodeState> {
    public state: IEnterCodeState = {
        code: "",
        done: false,
    }

    public handleSubmit = (e: React.FormEvent<any>) => {
        e.preventDefault();
        const { code } = this.state;
        const { token, broker } = this.props;

        axios.post(
            `${apiBaseUri}/broker/oauth/${broker}`,
            { code },
            { headers: { authorization: `Bearer ${token}` } })
            .then(resp => {
                const { message } = resp.data;
                if (message === "ok") {
                    this.setState({ done: true, message: "Linking successful! You may now close this window." });
                    window.close();
                    return;
                }
                this.setState({ message });
            })
            .catch(this.handleApiError);
    }

    public handleApiError = (error: AxiosError) => {
        const response = error.response;
        if (response && response.data && (response.data.message || response.data.errorMessage)) { // we got something back...
            this.setState({ message: response.data.message || response.data.errorMessage });
        } else {
            this.setState({ message: error.message });
        }
    }

    public handleEditCode = (event: React.ChangeEvent<HTMLInputElement>) =>
        this.setState({ code: event.target.value });

    public render() {
        const { code, message, done } = this.state;
        const { broker } = this.props;
        document.title = "StrattyX - Link Broker - " + broker;

        const messageJsx = message
            ? <div className={done ? "success" : "warn"}>{message}</div>
            : null;
        return <>
            <p>Please complete the authorization process in the popup window.
                When done, enter below the code provided by your brokerage firm.
            </p>
            {messageJsx}
            {!done &&
                <form method="post" onSubmit={this.handleSubmit} role="presentation" className="form">
                    <label>Code</label>
                    <input type="text" placeholder="ABC123" autoComplete="off"
                        value={code} onChange={this.handleEditCode} />
                    <button type="submit" className="button button__accent">Submit</button>
                </form>}
        </>
    }
}

interface IEnterCodeProps {
    broker?: string
    token?: string
}

interface IEnterCodeState {
    code: string
    message?: string
    done: boolean
}

export default EnterCode;
