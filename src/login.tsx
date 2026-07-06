import { useEffect, useRef } from "react";
import { Adw, G, Gtk } from "./app.js"
import { hubAddress, sendRequest, setHubAddress, token } from "./request.js";
import { getDeviceInfo } from "./system-info.js";
import { HMApi } from "./api.js";

export default function LoginPage() {
    const addressRef = useRef<Adw.EntryRow>(null);
    const usernameRef = useRef<Adw.EntryRow>(null);
    const passwordRef = useRef<Adw.PasswordEntryRow>(null);

    useEffect(()=> {
        addressRef.current?.setText(hubAddress);
    }, [])

    async function onClick() {
        const address = addressRef.current?.getText() ?? '';
        const username = usernameRef.current?.getText() ?? '';
        const password = passwordRef.current?.getText() ?? '';
        try {
            setHubAddress(address);
            const res = await sendRequest({
                type: "account.login",
                username, password,
                device: await getDeviceInfo()
            })
            console.log(res.data.token)
            token.set(res.data.token);
        } catch (e) {
            if (typeof e === 'object' && e && 'message' in e) {
                const err = e as HMApi.Error<HMApi.Request.Account.Login>;
                if (err.message == 'LOGIN_USER_NOT_FOUND') {
                    usernameRef.current?.errorBell();
                    return;
                }
                if (err.message == 'LOGIN_PASSWORD_INCORRECT') {
                    passwordRef.current?.errorBell();
                    return;
                }
            }
            throw e;
        }
    }

    return (
        <G.AdwToolbarView extendContentToTopEdge>
            <G.AdwToolbarView.AddTopBar>
                <G.AdwHeaderBar titleWidget={<G.AdwWindowTitle title="" subtitle="" />} />
            </G.AdwToolbarView.AddTopBar>
            <G.AdwStatusPage title="Login">
                <G.GtkBox orientation={Gtk.Orientation.VERTICAL} spacing={20}>
                    <G.AdwClamp maximumSize={300}>
                        <G.AdwPreferencesGroup>
                            <G.AdwEntryRow title="Hub Address" ref={addressRef} onEntryActivated={() => { usernameRef.current?.grabFocus() }} />
                            <G.AdwEntryRow title="Username" ref={usernameRef} onEntryActivated={() => { passwordRef.current?.grabFocus() }} />
                            <G.AdwPasswordEntryRow title="Password" ref={passwordRef} onEntryActivated={onClick} />
                        </G.AdwPreferencesGroup>
                    </G.AdwClamp>
                    <G.AdwClamp maximumSize={200}>
                        <G.GtkButton cssClasses={['pill', 'suggested-action']} onClicked={onClick}>Login</G.GtkButton>
                    </G.AdwClamp>
                </G.GtkBox>
            </G.AdwStatusPage>
        </G.AdwToolbarView>
    )
}