import { createRoot, SettingsProvider } from "@gtkx/react";
import { A, App, G } from "./app.js";
import { schema } from "./request.js";

createRoot().render(
    <SettingsProvider schema={schema}>
        <A.AdwApplication
            onActivate={(application) =>
                application.getActiveWindow()?.present()
            }
        >
            <App />
        </A.AdwApplication>
    </SettingsProvider>
);
