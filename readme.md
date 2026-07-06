# Home_modules GNOME

A native Home_modules frontend implemented with [GTKX](https://github.com/gtkx-org/gtkx), bringing Home_modules to the GNOME ecosystem.

Almost all functionality from the "Home" tab of the webapp is replicated. There's no plans to implement the settings tab.

Current limitations, planning to fix:

- No room icons in sidebar (waiting for GTKX to adopt libadwaita 1.9)
- System icons may be used, sometimes may be missing. Planning to integrate FontAwesome for device icons.
- There's several bugs that originate from GTKX
- Device interactions aren't fully featured yet
- Color selector uses emojis, since AdwToggleGroup has no way to style options.
- Missing menu items: refresh room, edit room, edit room devices, settings.
- Keyboard navigation is not optimal
- No flatpak release
