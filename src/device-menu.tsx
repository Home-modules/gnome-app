import { createPortal, useApplication, useProperty } from "@gtkx/react";
import { useState } from "react";
import * as G from "@gtkx/react"
import * as Gtk from "@gtkx/ffi/gtk";
import { HMApi } from "./api.js";
import { DeviceButton, DeviceProps } from "./devices.js";
import { css } from "@gtkx/css";
import { sendRequest } from "./request.js";
import { className } from "./classname.js";
import { useDebouncedCallback } from "./debounce.js";
import { openUrl } from "./app.js";

export type DeviceMenuOpenerProps = DeviceProps & {
    open: boolean,
    onClose(): void
}

export function DeviceMenuOpener({open, onClose, device, onRefresh}: DeviceMenuOpenerProps) {
    const app = useApplication();
    const activeWindow = useProperty(app, "activeWindow");

    return open && activeWindow && createPortal(<DeviceMenu device={device} onClose={onClose} onRefresh={onRefresh} />, activeWindow);
};

type DeviceMenuProps = DeviceProps & {
    onClose(): void,
}

function DeviceMenu({device, onClose, onRefresh}: DeviceMenuProps) {
    return (
        <G.AdwDialog title={device.name} onClosed={onClose} widthRequest={500}>
            <G.AdwToolbarView>
                <G.AdwToolbarView.AddTopBar>
                    <G.AdwHeaderBar />
                </G.AdwToolbarView.AddTopBar>
                <G.GtkScrolledWindow propagateNaturalHeight>
                    <G.GtkBox orientation={Gtk.Orientation.VERTICAL} spacing={20} marginTop={30} marginBottom={50}>
                        <G.AdwClamp maximumSize={250}>
                            <G.GtkBox cssClasses={['card', css`border-radius: 9px;`]}>
                                <DeviceButton device={device} onRefresh={onRefresh} />
                            </G.GtkBox>
                        </G.AdwClamp>
                        <G.AdwClamp maximumSize={400}>
                            <G.AdwPreferencesGroup>
                                {Object.keys(device.type.interactions).map((id)=> (
                                    <Interaction device={device} id={id} onRefresh={onRefresh} key={id} />
                                ))}
                            </G.AdwPreferencesGroup>
                        </G.AdwClamp>
                        <G.AdwClamp maximumSize={400}>
                            <G.AdwPreferencesGroup>
                                {device.disabled && <G.AdwButtonRow 
                                    title="Restart" 
                                    startIconName="system-restart-symbolic" 
                                    onActivated={()=> sendRequest({
                                        type: "devices.restartDevice",
                                        roomId: device.roomId,
                                        id: device.id
                                    })}
                                />}
                                <G.AdwButtonRow 
                                    title={device.isFavorite ? "Remove from favorites" : "Add to favorites"} 
                                    startIconName={device.isFavorite ? "ephy-starred-symbolic" : "ephy-non-starred-symbolic"}
                                    onActivated={async()=> {
                                        await sendRequest({
                                            type: "devices.toggleDeviceIsFavorite",
                                            roomId: device.roomId,
                                            id: device.id,
                                            isFavorite: !device.isFavorite
                                        })
                                        onRefresh()
                                    }}
                                />
                                <G.AdwButtonRow 
                                    title="Edit" 
                                    startIconName="edit-symbolic"
                                    onActivated={()=> openUrl(`/settings/devices/${device.roomId}/edit/${device.id}`)}
                                />
                            </G.AdwPreferencesGroup>
                        </G.AdwClamp>
                    </G.GtkBox>
                </G.GtkScrolledWindow>
            </G.AdwToolbarView>
        </G.AdwDialog>
    )
}

type InteractionProps = DeviceProps & {
    id: string
}

function Interaction({device, onRefresh, id}: InteractionProps) {
    const state = device.interactions[id];
    const type = device.type.interactions[id];
    if(state?.visible == false) return;
    if(device.disabled) return;

    async function sendAction(action: HMApi.T.DeviceInteraction.Action) {
        console.log(action)
        await sendRequest({
            type: "devices.interactions.sendAction",
            roomId: device.roomId,
            deviceId: device.id,
            interactionId: id,
            action
        });
        onRefresh()
    }

    if(type.type == 'button') return (
        <G.AdwButtonRow 
            title={type.label} 
            cssClasses={className('button', 'activatable', ['suggested-action', type.primary], ['destructive-action', type.attention])} 
            onActivated={()=> sendAction({type: "clickButton"})} 
        />
    )
    if(type.type == 'label') {
        const s = (state as HMApi.T.DeviceInteraction.State.Label|undefined);
        return (
            <G.AdwActionRow title={s?.text || type.defaultValue} />
        )
    }
    if(type.type == 'slider') {
        const s = (state as HMApi.T.DeviceInteraction.State.Slider|undefined);
        return <SliderInteraction sendAction={sendAction} state={s} type={type} />
    }
    if(type.type == 'uiColorInput') {
        const s = (state as HMApi.T.DeviceInteraction.State.UIColorInput|undefined);
        const allowed = type.allowed || ['white', 'red', 'yellow', 'green', 'blue', 'purple']
        const colors: Record<HMApi.T.UIColorWithWhite, string> = 
            {white: "⬜", red: "🟥", orange: "🟧", yellow: "🟨", green: "🟩", blue: "🟦", purple: "🟪", brown: "🟫", pink: "🩷"};

        return (
            <G.AdwActionRow title={type.label}>
                <G.AdwActionRow.AddSuffix>
                    <G.AdwToggleGroup 
                        activeName={s?.color} 
                        toggles={allowed.map(e=> ({id: e, label: colors[e]}))} 
                        valign={Gtk.Align.CENTER}
                        onActiveChanged={(i, id)=> {if(id && allowed[i] == id) sendAction({type: "setUIColorInputValue", color: id as HMApi.T.UIColorWithWhite})}}
                    />
                </G.AdwActionRow.AddSuffix>
            </G.AdwActionRow>
        )
    }
    return <G.AdwActionRow />
}

type SliderInteractionProps = {
    state: HMApi.T.DeviceInteraction.State.Slider|undefined,
    type: HMApi.T.DeviceInteraction.Type.Slider,
    sendAction(action: HMApi.T.DeviceInteraction.Action): Promise<void>

}

function SliderInteraction({state, type, sendAction}: SliderInteractionProps) {
    const cssClass = (type.color == 'blue' || !type.color) ? [] :  [css`& trough highlight {background-color: ${type.color};}`]
    const step = type.step || 1;

    const onChange = useDebouncedCallback((c: number)=> sendAction({type: "setSliderValue", value: Math.round(c/step)*step}), 100);

    return (
        <G.AdwActionRow title={type.label || type.color}>
            <G.AdwActionRow.AddSuffix>
                <G.GtkBox spacing={10}>
                    {type.showValue && (state?.value || 0)+(type.postfix||'')}
                    <G.GtkScale 
                        widthRequest={220} 
                        value={state?.value} 
                        lower={type.min}
                        upper={type.max}
                        stepIncrement={step}
                        cssClasses={cssClass} 
                        onValueChanged={onChange}
                    />
                </G.GtkBox>
            </G.AdwActionRow.AddSuffix>
        </G.AdwActionRow>
    )
}