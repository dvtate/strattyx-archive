import React from 'react';
import axios, { AxiosResponse, AxiosError } from 'axios';
import queryString from 'querystring';
import Password from './Password';
import Template from './Template';
import EnterCode from './Brokers/EnterCode';
import Approve from './Approve';
import { apiBaseUri, basename } from './globals';

class App extends React.Component<any, IAppState> {
    public state: IAppState = {
        linkStatus: "Invalid parameters, please start the process from the mobile app.",
    };
    private authWindow: Window | null = null;

    public componentDidMount() {
        // we don't want the token to be displayed on the url all the time,
        // so we will go ahead and save to the state everything and clear
        // the query string
        const search = window.location.search.substr(1);
        const params = queryString.parse(search);
        const { token, broker } = params;
        if (broker === "coinbase" || broker === "tdameritrade") {
            // just have to message the mobile app
            // 2019-10-30 changed to ReactNativeWebView
            try {
                (window as any).ReactNativeWebView.postMessage(search);
                this.setState({ linkStatus: "Please wait..." });
            } catch (e) {
                this.setState({ linkStatus: "Error: " + e.message });
            }
            return;
        }

        if (token) {
            window.history.pushState(
                window.location.protocol + "//" + window.location.host + window.location.pathname,
                "StrattyX - Link Broker");
            this.setState({
                broker: broker as string,
                token: token as string,
                linkStatus: "Please wait while we contact your brokerage firm...",
            });

            if (broker) {
                axios.post(`${apiBaseUri}/broker/oauth/${broker}`, null, { headers: { authorization: `Bearer ${token}` } })
                    .then(resp => {
                        if (resp.data.oAuthUrl) {
                            resp.data.oAuthUrl.split("?");
                            window.addEventListener("message", this.receiveMessage, false);
                            this.authWindow = window.open(resp.data.oAuthUrl, "linkBroker", "width=720,height=490");
                            this.setState({
                                linkStatus: broker === "etrade" ? "" : "Please complete the link process in the popup window.",
                            });
                        } else {
                            this.processApiError("Could not start the process. Please try again.", resp);
                        }
                    })
                    .catch((err: AxiosError) => this.processApiError("Could not start the process. Please try again.", err.response));
            }
        }
    }

    // TradeIt flow: we will receive the oAuthVerifier here
    public receiveMessage = (e: any) => {
        try {
            const data = JSON.parse(e.data);
            if (data.oAuthVerifier) {
                const { broker, token } = this.state;
                const oAuthVerifier = encodeURIComponent(data.oAuthVerifier);
                this.setState({ linkStatus: "Please wait while we verify that the brokerage firm granted access..." });
                axios.post(
                    `${apiBaseUri}/broker/oauth/${broker}?oAuthVerifier=${oAuthVerifier}`,
                    null,
                    { headers: { Authorization: `Bearer ${token}` } })
                    .then(resp => {
                        if (resp.data.success) {
                            this.setState({ linkStatus: "Account linked successfully! You may now close this window." });
                            window.close();
                        } else {
                            this.processApiError("There was an error linking your account. Please try again.", resp);
                        }
                    })
                    .catch((err: AxiosError) => this.processApiError("There was an error linking your account. Please try again.", err.response));
                if (this.authWindow) {
                    this.authWindow.close();
                }
            }
        } catch (e) {
            /* not a message for us */
        }
    }

    private processApiError = (linkStatus: string, resp?: AxiosResponse) => {
        if (resp && resp.data && resp.data.errorMessage) {
            this.setState({ linkStatus: resp.data.errorMessage })
        } else {
            this.setState({ linkStatus });
        }
    }

    public render() {
        const { linkStatus, broker, token } = this.state;
        const pathname = window.location.pathname;
        if (pathname.startsWith(basename + "/form")) {
            return <Template />
        }
        if (pathname.startsWith(basename + "/password")) {
            return <Password />
        }
        if (pathname.startsWith(basename + "/approve")) {
            return <Approve />
        }
        if (pathname.startsWith(basename + "/auth")) { // we're in the broker linking flow
            const content = broker === "etrade" && !linkStatus
                ? <EnterCode broker={broker} token={token} />
                : <p>{linkStatus}</p>
            return (
                <div className="auth__auth">
                    <h1 className="auth__title">Link Broker</h1>
                    {content}
                </div>
            )
        }

        return (
            <div className="auth__auth">
                <h1 className="auth__title">404 - Not Found</h1>
                <p>This does not seem to be a valid address.</p>
                <button className="button button__accent" onClick={window.close}>Close</button>
            </div>
        )
    }
}

interface IAppState {
    broker?: string
    token?: string
    linkStatus: string
}

export default App;
