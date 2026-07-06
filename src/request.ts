import { HMApi } from "./api.js";
import createGlobalState from "./mini-redux.js";

const service = "home_modules_gtk";
export const token = createGlobalState<string|null>(await Bun.secrets.get({service, name: "token"}))
token.listeners.add(t=> t ? Bun.secrets.set({service, name: "token", value: t}) : Bun.secrets.delete({service, name: "token"}))

export let hubAddress = await Bun.secrets.get({service, name: "host"}) || 'localhost'

export function setHubAddress(address: string) {
    hubAddress = address;
    Bun.secrets.set({service, name: "host", value: address});
}

export type ResponseWithoutError<R extends HMApi.Request> = {
    type: "ok",
    data: HMApi.Response<R>
};
export async function sendRequest<R extends HMApi.Request>(req: R, signal?: AbortSignal|undefined): Promise<ResponseWithoutError<R>> {
    console.log(req.type);
    const res = await fetch(`http://${hubAddress}:7030/request/`, {
        method: "POST", 
        body: JSON.stringify(req),
        signal,
        headers: token ? { token: encodeURIComponent(token.get()||'null') } : undefined
    });
    const resJson = await res.json() as HMApi.ResponseOrError<R>;
    // console.log(resJson)
    if(resJson.type == 'error') {
        if(resJson.error.message == 'TOKEN_INVALID') token.set(null);
        throw resJson.error;
    }
    return resJson;
}