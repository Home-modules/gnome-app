# Home_modules GNOME

A native Home_modules frontend implemented with [GTKX](https://github.com/gtkx-org/gtkx), bringing Home_modules to the GNOME ecosystem.

Almost all functionality from the "Home" tab of the webapp is replicated. There's no plans to implement the settings tab.

Current limitations, planning to fix:

- Device interactions aren't fully featured yet
- Default interaction not implemented
- Color selector uses emojis, since AdwToggleGroup has no way to style options.
- Missing menu items: refresh room, edit room, edit room devices, settings.
- Keyboard navigation is not optimal
- No manual routine buttons
