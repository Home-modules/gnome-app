import { useState } from "react";
import useRequest from "./mini-react-query.js";
import { HMApi } from "./api.js";
import { css } from "@gtkx/css";
import Devices from "./devices.js";
import { Adw, G, Gtk } from "./app.js";
import { sendRequest, token } from "./request.js";
import { createPortal, useApplication, useProperty } from "@gtkx/react";

const bold = css`
    font-weight: bold;
`

export default function MainApp() {
    const rooms = useRequest<
        Record<string, HMApi.T.RoomState>,
        HMApi.Request.Rooms.GetRoomStates
    >(
        {},
        {type: "rooms.getRoomStates"},
        res=> res.data.states,
        "rooms",
        []
    );

    const [selected, setSelected] = useState<string>('_fav');
    const [logout, setLogout] = useState(false);

    return (
        <G.AdwNavigationSplitView>
            <G.AdwNavigationSplitView.Page id="sidebar">
                <G.AdwToolbarView>
                    <G.AdwToolbarView.AddTopBar>
                        <G.AdwHeaderBar titleWidget={<G.AdwWindowTitle title="Rooms" subtitle="" />}>
                            <G.AdwHeaderBar.PackEnd>
                                <G.GtkMenuButton iconName="open-menu-symbolic">
                                    <G.GtkMenuButton.MenuItem id="logout" label="Log out" onActivate={()=>setLogout(true)} />
                                </G.GtkMenuButton>
                            </G.AdwHeaderBar.PackEnd>
                        </G.AdwHeaderBar>
                    </G.AdwToolbarView.AddTopBar>
                    <G.GtkListView<HMApi.T.RoomState|undefined>
                        selected={[selected]}
                        onSelectionChanged={e=> setSelected(e[0])}
                        cssClasses={['navigation-sidebar']}
                        renderItem={item=> (
                            <G.GtkLabel 
                                halign={Gtk.Align.START} 
                                label={item ? item.name : "Favorites"} 
                                cssClasses={item ? [] : [bold]} 
                            />
                        )} 
                        items={[
                            {id: '_fav', value: undefined}, 
                            ...Object.values(rooms).map(r=> ({id: r.id, value: r}))
                        ]}
                    />
                </G.AdwToolbarView>
            </G.AdwNavigationSplitView.Page>
            <G.AdwNavigationSplitView.Page id="content">
                <G.AdwToolbarView>
                    <G.AdwToolbarView.AddTopBar>
                        <G.AdwHeaderBar titleWidget={<G.AdwWindowTitle title={rooms[selected]?.name || "Favorites"} subtitle="" />} />
                    </G.AdwToolbarView.AddTopBar>
                    <Devices state={rooms[selected]} roomId={selected} />
                </G.AdwToolbarView>
            </G.AdwNavigationSplitView.Page>
            {logout && <LogoutConfirmation 
                onCancel={()=> setLogout(false)}
                onConfirm={async()=> {
                    await sendRequest({ type: "account.logout" });
                    token.set(null)
                }}
            />}
        </G.AdwNavigationSplitView>
    );
};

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
        <G.AdwAlertDialog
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