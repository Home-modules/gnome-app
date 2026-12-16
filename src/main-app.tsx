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
import { usePending } from "./use-pending.js";

const bold = css`
    font-weight: bold;
`

type ManualRoutineT = {id: number, label: string};

export default function MainApp({collapsed}: {collapsed: true}) {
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
    const routines = useRequest<
        ManualRoutineT[],
        HMApi.Request.Automation.GetManualTriggerRoutines
    >(
        [],
        {type: "automation.getManualTriggerRoutines"},
        res=> res.data.routines,
        "routines",
        []
    );

    const [selectedI, setSelectedI] = useState(0);
    const selected = ["_fav", ...Object.keys(rooms)][selectedI];

    const roomTitle = rooms[selected]?.name || "Favorites";

    const [showSidebar, setShowSidebar] = useState(!collapsed);

    return (
        <A.AdwOverlaySplitView collapsed={collapsed} showSidebar={showSidebar} onNotifyShowSidebar={setShowSidebar} sidebar={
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
                    <A.AdwHeaderBar
                        start={
                            <G.GtkToggleButton 
                                iconName="sidebar-show-symbolic"
                                active={showSidebar}
                                onToggled={()=> setShowSidebar(s=>!s)}
                            />
                        }
                        titleWidget={
                            <A.AdwWindowTitle title={roomTitle} />
                        } 
                    />   
                } bottom={
                    (selectedI == 0 && routines.length) ? (
                        <ManualRoutines routines={routines} />
                    ) : undefined
                }>
                    <Devices state={rooms[selected]} roomId={selected} />
                </A.AdwToolbarView>
            </A.AdwNavigationPage>
        </A.AdwOverlaySplitView>
    );
};

function ManualRoutines({routines} : {routines: ManualRoutineT[]}) {
    return (
        <G.GtkScrolledWindow>
            <G.GtkBox 
                marginBottom={10} 
                marginTop={10} 
                marginStart={10} 
                marginEnd={10} 
                spacing={10}
            >
                {routines.map(routine=> (
                    <ManualRoutine routine={routine} key={routine.id} />
                ))}
            </G.GtkBox>
        </G.GtkScrolledWindow>
    )
}

function ManualRoutine({routine} : {routine: ManualRoutineT}) {
    const [pending, track] = usePending();

    return (
        <G.GtkButton 
            key={routine.id}
            sensitive={!pending}
            onClicked={()=> {
                track(sendRequest({
                    type: "automation.triggerManualRoutine",
                    routine: routine.id
                }))
            }}
        >
            <G.GtkOverlay overlay={
                <A.AdwSpinner visible={pending} valign={Gtk.Align.CENTER} halign={Gtk.Align.CENTER} widthRequest={24} heightRequest={24} />
            }>
                <G.GtkLabel
                    label={routine.label}
                    opacity={pending ? 0 : 1}
                />
            </G.GtkOverlay>
        </G.GtkButton>
    )
}