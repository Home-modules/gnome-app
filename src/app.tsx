import * as Gtk from "@gtkx/gi/gtk";
import * as Adw from "@gtkx/gi/adw";
import * as Gio from "@gtkx/gi/gio";
import * as G from "@gtkx/jsx/gtk";
import * as I from "@gtkx/jsx/gio";
import * as A from "@gtkx/jsx/adw";
import { createPortal, quit, useApplication, useProperty } from "@gtkx/react";
import { createRef, useState } from "react";
import { hubAddress, sendRequest, token } from "./request.js";
import LoginPage from "./login.js";
import MainApp from "./main-app.js";
import { About } from "./about.js";

export {G, A, Gtk, Adw, I, Gio}

export const toastRef = createRef<Adw.ToastOverlay>();

export function App() {
    const [tk] = token.use()

    const [logout, setLogout] = useState(false);
    const [about, setAbout] = useState(false);
    const [collapsed, setCollapsed] = useState(false);

    return (
        <A.AdwApplicationWindow 
            title="Home_modules" 
            defaultWidth={900} defaultHeight={500} onCloseRequest={quit}
            actions={<>
                <I.GSimpleAction
                    name="logout"
                    onActivate={() => setLogout(true)}
                />
                <I.GSimpleAction
                    name="about"
                    onActivate={() => setAbout(true)}
                />
            </>}
            breakpoints={
                <A.AdwBreakpoint
                    condition={Adw.BreakpointCondition.parse("max-width: 500sp")}
                    onApply={() => setCollapsed(true)}
                    onUnapply={() => setCollapsed(false)}
                />
            }
        >
            <A.AdwToastOverlay ref={toastRef}>
                {tk ? <MainApp collapsed={collapsed} /> : <LoginPage />}
                {logout && <LogoutConfirmation 
                    onCancel={()=> setLogout(false)}
                    onConfirm={async()=> {
                        sendRequest({ type: "account.logout" });
                        token.set(null);
                        setLogout(false);
                    }}
                />}
                {about && <About 
                    onClose={()=> setAbout(false)}
                />}
            </A.AdwToastOverlay>
        </A.AdwApplicationWindow>
    )
}

const LogoutConfirmation = ({
    onConfirm,
    onCancel,
}: {
    onConfirm: () => void;
    onCancel: () => void;
}) => {
    const app = useApplication();
    const activeWindow = useProperty(app, "activeWindow");

    if (!activeWindow) return null;

    return createPortal(
        <A.AdwAlertDialog
            heading="Log out?"
            // body={`"${noteTitle}" will be permanently deleted.`}
            responses={[
                { id: "cancel", label: "Cancel" },
                { id: "delete", label: "Log out", appearance: Adw.ResponseAppearance.DESTRUCTIVE },
            ]}
            defaultResponse="cancel"
            closeResponse="cancel"
            onResponse={(id) => {
                if (id === "delete") onConfirm();
                else onCancel();
            }}
        />,
        activeWindow,
    );
};

export async function openUrl(path: string) {
    const url = `http://${hubAddress}:7030/webapp/#${path}`    
    Gio.AppInfo.launchDefaultForUri(url, null);
}
