import MainApp from "./main-app.js";
import * as Gtk from "@gtkx/ffi/gtk";
import * as G from "@gtkx/react";
import * as Adw from "@gtkx/ffi/adw";
import { hubAddress, token } from "./request.js";
import LoginPage from "./login.js";
export {G, Gtk, Adw};

export default function App() {
    const [tk] = token.use()
    return (
        <G.AdwApplicationWindow title="Home_modules" defaultWidth={900} defaultHeight={500} onClose={G.quit}>
            {tk ? <MainApp /> : <LoginPage />}
        </G.AdwApplicationWindow>
    )
}

export async function openUrl(path: string) {
    const url = `http://${hubAddress}:7030/webapp/#${path}`
    console.log(url);
    await Bun.$`xdg-open ${url}`;
}
