import { HMApi } from "./api.js";
import { G, A, Gtk, Adw } from "./app.js";
import { css } from "@gtkx/css";
import useRequest from "./mini-react-query.js";
import faUnicode from "./icons-unicode.json" with {type: "json"}
import { className } from "./classname.js";
import { useState } from "react";
import { sendRequest } from "./request.js";
import { DeviceMenuOpener } from "./device-menu.js";
import { openUrl } from "./app.js";
import fontAwesome from "../data/Font Awesome 6 Free-Solid-900.otf?font"

const flowBoxChild = css`
    padding: 0px;
    background-color: transparent;
`

function Devices({ roomId, state }: { roomId: string, state: HMApi.T.RoomState }) {
    const isFavorites = roomId == '_fav'

    const [refresh, setRefresh] = useState({}); // Used to trigger useRequest's effect
    const devices = useRequest<
        HMApi.T.DeviceState[]|undefined, 
        HMApi.Request.Devices.GetDeviceStates|HMApi.Request.Devices.GetFavoriteDeviceStates
    >(
        undefined,
        !isFavorites ? { type: "devices.getDeviceStates", roomId } : { type: "devices.getFavoriteDeviceStates" },
        res => Object.values(res.data.states),
        "room-" + roomId,
        [roomId, refresh]
    );

    if(devices == undefined) {
        return (
            <G.GtkBox halign={Gtk.Align.CENTER} valign={Gtk.Align.CENTER}>
                <A.AdwSpinner widthRequest={64} heightRequest={64} />
            </G.GtkBox>
        )
    }

    if(state?.disabled) {
        return (
            <A.AdwStatusPage title="This room has encountered an error" iconName="dialog-error-symbolic">
                <G.GtkBox orientation={Gtk.Orientation.VERTICAL} spacing={20}>
                    <G.GtkLabel label={state.error} />
                    <G.GtkLabel label={state.retries == state.maxRetries ? 
                        `${state.maxRetries} automatic restarts failed` : 
                        `Restarting (attempt ${state.retries} out of ${state.maxRetries})`} />
                    <G.GtkBox spacing={20} halign={Gtk.Align.CENTER}>
                        <G.GtkButton 
                            cssClasses={['suggested-action', 'pill']} 
                            onClicked={()=> sendRequest({
                                type: "rooms.restartRoom",
                                id: roomId
                            })}
                        >
                            <G.GtkLabel label="Restart" />
                        </G.GtkButton>
                        <G.GtkButton 
                            cssClasses={['pill']} 
                            onClicked={()=> openUrl(`/settings/rooms/${roomId}/edit`)}
                        >
                            <G.GtkLabel label="Edit" />
                        </G.GtkButton>
                    </G.GtkBox>
                </G.GtkBox>
            </A.AdwStatusPage>
        )
    }

    if(devices.length == 0) {
        return (
            <A.AdwStatusPage title={isFavorites ? "No favorite devices" : "No devices"} iconName={isFavorites ? "ephy-non-starred-symbolic" : "system-settings-symbolic"}>
                <G.GtkBox orientation={Gtk.Orientation.VERTICAL} spacing={20}>
                    <G.GtkLabel label={isFavorites ? "Add a device to favorites in its menu" : "Add devices in settings"} />
                    {!isFavorites && (
                        <G.GtkButton cssClasses={['pill']} halign={Gtk.Align.CENTER} onClicked={()=> openUrl(`/settings/devices/${roomId}`)}>
                            <G.GtkLabel label="Edit devices" />
                        </G.GtkButton>
                    )}
                </G.GtkBox>
            </A.AdwStatusPage>
        )
    }

    return (
        <G.GtkScrolledWindow>
            <G.GtkFlowBox 
                valign={Gtk.Align.START} 
                selectionMode={Gtk.SelectionMode.NONE} 
                cssClasses={['no-hover']}
                rowSpacing={10}
                columnSpacing={10}
                marginStart={15}
                marginEnd={15}
                marginTop={5}
                marginBottom={15}
            >
                {devices.map(device => (
                    <Device device={device} key={device.id} onRefresh={()=> setRefresh({})} />
                ))}
            </G.GtkFlowBox>
        </G.GtkScrolledWindow>
    );
}

const cIcon = css`
    font-size: 40px;
    margin-bottom: 5px;
`
const cName = css`
    font-size: 16px;
`
const cStatus = css`
    font-weight: 400;
`

export type DeviceProps = {
    device: HMApi.T.DeviceState,
    onRefresh(): void,
}

function Device({device, onRefresh}: DeviceProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    
    return (
        <G.GtkFlowBoxChild 
            focusable={false} cssClasses={[flowBoxChild]} widthRequest={150} 
            controllers={<G.GtkGestureClick button={3} onPressed={()=>setMenuOpen(true)} />}
        >
            <DeviceButton device={device} onRefresh={onRefresh} />
            <DeviceMenuOpener device={device} open={menuOpen} onClose={()=> setMenuOpen(false)} onRefresh={onRefresh} />
        </G.GtkFlowBoxChild>
    )
}

export function DeviceButton({device, onRefresh}: DeviceProps) {
    const icon = (device.icon||device.type.icon).toLowerCase();

    async function toggle() {
        if(!device.hasMainToggle) return;
        await sendRequest({
            type: "devices.toggleDeviceMainToggle",
            id: device.id,
            roomId: device.roomId
        });
        onRefresh();
    }

    return (
        <G.GtkButton 
            canTarget={device.clickable} 
            hexpand
            style={{
                padding: "12px"
            }}
            cssClasses={className(['suggested-action', device.mainToggleState], ['destructive-action', device.disabled])} 
            onClicked={toggle}
        >
            <G.GtkBox orientation={Gtk.Orientation.VERTICAL} spacing={10} marginBottom={5} marginTop={5}>
                <G.GtkLabel 
                    cssClasses={[cIcon]} 
                    style={{
                        fontFamily: '"'+fontAwesome+'"'
                    }}
                    label={iconNameToUnicode(icon)} 
                />
                <G.GtkLabel cssClasses={[cName]} label={device.name} />
                {(device.hasMainToggle || device.disabled) && <G.GtkLabel cssClasses={[cStatus]} label={device.disabled ? "Error" : device.mainToggleState ? "On" : "Off"} />}
            </G.GtkBox>
        </G.GtkButton>
    )
}

export default Devices;

export function iconNameToUnicode(icon: string): string | undefined {
    const hex = (faUnicode as Record<string, string>)[icon];
    if(!hex) return '';
    return String.fromCodePoint(parseInt(hex, 16));
}
