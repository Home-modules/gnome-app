import { useEffect, useRef } from "react";
import { Adw, G, A, Gtk, I } from "./app.js"
import { hubAddress, sendRequest, setHubAddress, token } from "./request.js";
import { getDeviceInfo } from "./system-info.js";
import { usePending } from "./use-pending.js";

export default function LoginPage() {
    const addressRef = useRef<Adw.EntryRow>(null);
    const usernameRef = useRef<Adw.EntryRow>(null);
    const passwordRef = useRef<Adw.PasswordEntryRow>(null);
    const [pending, track] = usePending();

    useEffect(()=> {
        addressRef.current?.setText(hubAddress);
        usernameRef.current?.grabFocus();
    }, [])

    async function onClick() {
        const address = addressRef.current?.getText() ?? '';
        const username = usernameRef.current?.getText() ?? '';
        const password = passwordRef.current?.getText() ?? '';

        setHubAddress(address);
        const res = await track(sendRequest({
            type: "account.login",
            username, password,
            device: await getDeviceInfo()
        }))
        if(res && res.type == "ok") 
            token.set(res.data.token);
    }

    return (
        <A.AdwToolbarView extendContentToTopEdge top={
            <A.AdwHeaderBar titleWidget={
                <A.AdwWindowTitle />
            } end={
                <G.GtkMenuButton
                    iconName="open-menu-symbolic"
                    menuModel={
                        <I.GMenu items={[
                            {
                                section: [
                                    { label: "About Home__modules", action: "win.about" },
                                ],
                            },
                        ]}/>
                    }
                />
            }/>
        }>
            <A.AdwStatusPage title="Login">
                <G.GtkBox orientation={Gtk.Orientation.VERTICAL} spacing={20}>
                    <A.AdwClamp maximumSize={300}>
                        <A.AdwPreferencesGroup>
                            <A.AdwEntryRow title="Hub Address" ref={addressRef} onEntryActivated={() => { usernameRef.current?.grabFocus() }} />
                            <A.AdwEntryRow title="Username" ref={usernameRef} onEntryActivated={() => { passwordRef.current?.grabFocus() }} />
                            <A.AdwPasswordEntryRow title="Password" ref={passwordRef} onEntryActivated={onClick} />
                        </A.AdwPreferencesGroup>
                    </A.AdwClamp>
                    <A.AdwClamp maximumSize={200}>
                        <G.GtkButton 
                            cssClasses={['pill', 'suggested-action']} 
                            onClicked={onClick}
                            sensitive={!pending}
                        >
                            {pending ? 
                                <A.AdwSpinner /> : 
                                <G.GtkLabel label="Login" />
                            }
                        </G.GtkButton>
                    </A.AdwClamp>
                </G.GtkBox>
            </A.AdwStatusPage>
        </A.AdwToolbarView>
    )
}