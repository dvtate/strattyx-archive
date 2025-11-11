import React from 'react';
import axios, { AxiosError } from 'axios';
import Error from './Error';
import Confirmation from './Confirmation';
import { createHash } from 'crypto';
import { apiBaseUri } from '../globals';
import '../style.css';

class Password extends React.Component<any, IPasswordState> {
    public state: IPasswordState = {
        page: "change",
        email: "",
        code: "",
        newPassword: "",
        newPassword2: "",
    }

    public componentDidMount() {
        const search = document.location.search && document.location.search.substr(1);
        if (!search) {
            this.setState({ page: "error", status: "The link you clicked is not valid" });
            return;
        }
        let email = "";
        let code = "";

        const pairs = search.split("&");
        for (const pair of pairs) {
            const [key, value] = pair.split("=");
            if (key === "email") {
                email = value;
            } else if (key === "code") {
                code = value;
            }
        }
        if (!email || !code) {
            this.setState({ page: "error", status: "The link you clicked is not valid" });
            return;
        }
        if (email) {
            this.setState({ email, code });
            axios.get(`${apiBaseUri}/user/password/${encodeURIComponent(email)}/check?code=${encodeURIComponent(code)}`,
                { responseType: "text", validateStatus: () => true })
                .then(resp => {
                    const status = resp.data;
                    if (status !== "Code valid") this.setState({ status, page: "error" });
                })
                .catch(this.handleApiError);
        }
    }

    public handleSubmit = (e: React.FormEvent<any>) => {
        e.preventDefault();
        const { email, code, newPassword, newPassword2 } = this.state;

        if (newPassword.length < 6) {
            this.setState({ status: "Please choose a password with at least 6 characters." });
            return;
        }
        if (newPassword !== newPassword2) {
            this.setState({ status: "Password fields don't match!" });
            return;
        }

        this.setState({ status: undefined })

        const hashedPassword = createHash('sha512')
            .update(`${decodeURIComponent(email).toLowerCase()}${newPassword}`)
            .digest('hex');
        axios.post(`${apiBaseUri}/user/password/${encodeURIComponent(email)}/change`, { code, newPassword: hashedPassword })
            .then(resp => {
                const status = resp.data;
                if (status === "Password changed.") {
                    this.setState({ page: "confirmation" });
                    return;
                }
                this.setState({ status });
            })
            .catch(this.handleApiError);
    }

    public handleApiError = (error: AxiosError) => {
        const response = error.response;
        if (response) { // we got something back...
            this.setState({ status: response.data });
        } else {
            this.setState({ status: error.message });
        }
    }

    public handleEditPassword = (event: React.ChangeEvent<HTMLInputElement>) =>
        this.setState({ newPassword: event.target.value });
    public handleEditPassword2 = (event: React.ChangeEvent<HTMLInputElement>) =>
        this.setState({ newPassword2: event.target.value });

    public render() {
        const { page, email, status } = this.state;
        document.title = "StrattyX - Password Reset";
        let jsx;
        if (page === "error") {
            jsx = <Error status={status || "There is an error with the link you clicked."} />
        } else if (page === "confirmation") {
            jsx = <Confirmation />
        } else {
            const message = status
                ? <div className="warn">{status}</div>
                : null;
            jsx = <>
                <h1 className="auth__title">Reset Password</h1>
                <p>Fill in your desired new password below</p>
                {message}
                <form method="post" onSubmit={this.handleSubmit} role="presentation" className="form">
                    <label>Email Address</label>
                    <input type="text" name="email" disabled={true} value={decodeURIComponent(email)} autoComplete="off" />
                    <label>Password</label>
                    <input type="password" name="password1" id='password1'
                        placeholder="&#9679;&#9679;&#9679;&#9679;&#9679;&#9679;&#9679;&#9679;&#9679;"
                        autoComplete="new-password" onChange={this.handleEditPassword} />
                    <label>Confirm Password</label>
                    <input type="password" name="password2" id='password2'
                        placeholder="&#9679;&#9679;&#9679;&#9679;&#9679;&#9679;&#9679;&#9679;&#9679;"
                        autoComplete="repeat-password" onChange={this.handleEditPassword2} />
                    <button type='submit' className="button button__accent">Reset</button>
                </form>
            </>
        }

        return <>
            <div className="auth__media">
                <img src="robot-reset.svg" alt="robots" />
            </div>
            <div className="auth__auth">
                {jsx}
            </div>
        </>
    }
}

interface IPasswordState {
    page: "change" | "confirmation" | "error"
    email: string
    code: string
    status?: string
    newPassword: string
    newPassword2: string
}

export default Password;
