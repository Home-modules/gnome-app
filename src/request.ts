import { HMApi } from "./api.js";
import { Adw, toastRef, Gio } from "./app.js";
import createGlobalState from "./mini-redux.js";
import * as Secret from "@gtkx/gi/secret";
import schema from "../data/org.homemodules.app.gschema.xml";
import { useSetting } from "@gtkx/react";

export {schema}

const SECRET_SCHEMA = Secret.Schema.new(
    "org.home-modules.app",
    Secret.SchemaFlags.NONE,
    new Map([
        ["host", Secret.SchemaAttributeType.STRING],
    ]),
);

export const token = createGlobalState<string | null>(null);


const settings = Gio.Settings.new("org.home-modules.app");

export let hubAddress = cleanHost(settings.getString("host"));

export async function setHubAddress(address: string) {
    hubAddress = cleanHost(address);
    settings.setString("host", hubAddress);
    token.set(await secretLookup(hubAddress));
}

function log<T>(a: T): T {
    console.log(a);
    return a;
}

async function secretLookup(host: string): Promise<string | null> {
    console.log("lookup", host)
    return log( await Secret.passwordLookup(
        SECRET_SCHEMA,
        new Map([["host", host]]),
    ));
}

async function secretStore(host: string, value: string): Promise<void> {
        console.log("store", host)

    log(await Secret.passwordStore(
        SECRET_SCHEMA,
        new Map([["host", host]]),
        Secret.COLLECTION_DEFAULT,
        `Home_modules token (${host})`,
        value,
    ));
}

async function secretClear(host: string): Promise<void> {
    await Secret.passwordClear(
        SECRET_SCHEMA,
        new Map([["host", host]]),
    );
}

function cleanHost(value: string) {
    return value.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

async function loadToken() {
    token.set(await secretLookup(cleanHost(hubAddress)));
}

async function setToken(value: string | null) {
    const host = cleanHost(hubAddress);

    if (value === null) {
        await secretClear(host);
    } else {
        await secretStore(host, value);
    }

    token.set(value);
}

loadToken();
token.listeners.add(setToken);

export type ResponseWithoutError<R extends HMApi.Request> = {
    type: "ok",
    data: HMApi.Response<R>
};

export async function sendRequest<R extends HMApi.Request>(req: R, signal?: AbortSignal|undefined): Promise<HMApi.ResponseOrError<R>|undefined> {
    console.log(req.type);
    let res : Response;
    try {
        res = await fetch(`http://${hubAddress}:7030/request/`, {
            method: "POST", 
            body: JSON.stringify(req),
            signal,
            headers: token ? { token: encodeURIComponent(token.get()||'null') } : undefined
        });
    } catch {
        toastRef.current?.addToast(Adw.Toast.new("Network error"));
        return;
    }
    const resJson = await res.json() as HMApi.ResponseOrError<R>;
    // console.log(resJson)
    if(resJson.type == 'error') {
        if(resJson.error.message == 'TOKEN_INVALID') {
            token.set(null);
        }
        else {
            let text: string;
            if(resJson.error.message == 'NOT_FOUND') {
                text = resJson.error.object + " not found";
            }
            else if(resJson.error.message == 'CUSTOM_PLUGIN_ERROR') {
                text = resJson.error.text;
            }
            else {
                const errors : Partial<Record<HMApi.Error<HMApi.Request>['message'], string>> = {
                    'INTERNAL_SERVER_ERROR': "Internal server error",
                    'LOGIN_PASSWORD_INCORRECT': "Password incorrect",
                    'LOGIN_USER_NOT_FOUND': "Username not found"
                }
                text = errors[resJson.error.message] || resJson.error.message
            }
            toastRef.current?.addToast(Adw.Toast.new(text));
        }        
    }
    return resJson;
}