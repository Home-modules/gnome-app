import { defineConfig } from "@gtkx/config";

export default defineConfig({
    applicationId: "org.homemodules.app",
    applicationIcon: "data/icons",
    reactCompiler: false,
    libraries: [
        "Secret-1"
    ],
    deploy: {
        name: "Home_modules",
        genericName: "Home_modules",
        summary: "Control your Home_modules devices",
        description: [
            "Home_modules GNOME app is a Home_modules frontend client made for the GNOME ecosystem, " +
            "written with GTKX.",
            "Currently, accessing your devices is implemented. Settings is unavailable due to the scope, and will redirect to the web app."
        ],
        categories: ["Utility", "Network"],
        urls: {
            "vcs-browser": "https://github.com/Home-modules/gnome-app",
            bugtracker: "https://github.com/Home-modules/gnome-app/issues"
        },
        targets: ["flatpak", "deb", "appimage"],
        flatpak: {
            finishArgs: [
                "--share=network",
                "--talk-name=org.freedesktop.secrets"
            ],
            shouldUseRofilesFuse: false
        }
    },
});
