import { useState } from "react";
import useRequest from "./mini-react-query.js";
import { HMApi } from "./api.js";
import { css } from "@gtkx/css";
import { GMenu } from "@gtkx/jsx/gio";
import Devices from "./devices.js";
import { Adw, G, A, Gtk } from "./app.js";
import { sendRequest, token } from "./request.js";
import { createPortal, useApplication, useProperty } from "@gtkx/react";

import faCouch from "../data/couch.svg?icon=fa-couch-symbolic"
import faUtensils from "../data/utensils.svg?icon=fa-utensils-symbolic"
import faBed from "../data/bed.svg?icon=fa-bed-symbolic"
import faBath from "../data/bath.svg?icon=fa-bath-symbolic"
import faDoorClosed from "../data/door-closed.svg?icon=fa-door-closed-symbolic"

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

    const [selectedI, setSelectedI] = useState(0);
    const selected = ["_fav", ...Object.keys(rooms)][selectedI];

    const roomTitle = rooms[selected]?.name || "Favorites";

    return (
        <A.AdwNavigationSplitView sidebar={
            <A.AdwNavigationPage title="Rooms">
                <A.AdwToolbarView top={
                    <A.AdwHeaderBar
                        titleWidget={
                            <A.AdwWindowTitle title="Home_modules" />
                        }
                        end={
                            <G.GtkMenuButton
                                iconName="open-menu-symbolic"
                                menuModel={
                                    <GMenu
                                        items={[
                                            {
                                                section: [
                                                    { label: "Log out", action: "win.logout" },
                                                ],
                                            },
                                        ]}
                                    />
                                }
                            />
                        }
                    />
                }>
                    <A.AdwSidebar 
                        selected={selectedI}
                        onNotifySelected={setSelectedI}
                    >
                        <A.AdwSidebarSection>
                            <A.AdwSidebarItem title="Favorites" iconName="ephy-starred-symbolic" />
                        </A.AdwSidebarSection>
                        <A.AdwSidebarSection title="Rooms">
                            {Object.values(rooms).map(room=> (
                                <A.AdwSidebarItem title={room.name} iconName={{
                                    "living-room": faCouch,
                                    "kitchen": faUtensils,
                                    "bedroom": faBed,
                                    "bathroom": faBath,
                                    "other": faDoorClosed
                                }[room.icon]} key={room.id} />
                            ))}
                        </A.AdwSidebarSection>
                    </A.AdwSidebar>
                </A.AdwToolbarView>
            </A.AdwNavigationPage>
        }>
            <A.AdwNavigationPage title={roomTitle}>
                <A.AdwToolbarView top={
                    <A.AdwHeaderBar titleWidget={
                        <A.AdwWindowTitle title={roomTitle} />
                    } />   
                }>
                    <Devices state={rooms[selected]} roomId={selected} />
                </A.AdwToolbarView>
            </A.AdwNavigationPage>
        </A.AdwNavigationSplitView>
    );
};
