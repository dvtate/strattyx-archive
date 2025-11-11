import { apiBasepath } from "../config/constants";
import history from "../config/browserRoute";

export const api = async ({ url, method, body, token }: IApiConfig): Promise<IApiResponse> => {
    const resp = await fetch(`${apiBasepath}${url}`, {
        method: method || 'GET',
        body: body && JSON.stringify(body),
        headers: {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
        },
    });
    const text = await resp.text();
    if (resp.status === 401 && text === "token expired") {
        history.push("/login");
        return { status: 401, statusText: "token expired", message: "token expired" };
    }
    try {
        const data = JSON.parse(text);
        data.status = resp.status;
        data.statusText = resp.statusText;
        if (!data.message) data.message = '';
        return data;
    } catch (e) {
        return { message: text, status: resp.status, statusText: resp.statusText };
    }
}
