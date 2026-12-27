import { applicationId } from "virtual:gtkx-config";
import { A, Gtk } from "./app.js";
import packageManifest from "../package.json" with { type: "json" };
import { createPortal, useApplication, useProperty } from "@gtkx/react";

export function About({ onClose }: { onClose: () => void }) {
    const app = useApplication();
    const activeWindow = useProperty(app, "activeWindow");

    if (!activeWindow) return null;

    return createPortal((
        <A.AdwAboutDialog
            onClosed={onClose}
            applicationName="Home_modules"
            applicationIcon={applicationId}
            version={packageManifest.version}
            website="https://github.com/Home-modules/gnome-app"
            issueUrl="https://github.com/Home-modules/gnome-app/issues"
            supportUrl="https://github.com/Home-modules/docs"
            licenseType={Gtk.License.GPL_3_0}
            
            developers={[
                "Mammad900"
            ]}
            designers={[
                "Mammad900"
            ]}
        />
    ), activeWindow);
}