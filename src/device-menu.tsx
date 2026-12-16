import { createPortal, useApplication, useProperty } from "@gtkx/react";
import { useState } from "react";
import { G, A, Gtk, Adw } from "./app.js";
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
        <A.AdwDialog title={device.name} onClosed={onClose} contentWidth={500}>
            <A.AdwToolbarView top={<A.AdwHeaderBar />}>
                <G.GtkScrolledWindow propagateNaturalHeight>
                    <G.GtkBox orientation={Gtk.Orientation.VERTICAL} spacing={20} marginStart={20} marginEnd={20} marginTop={30} marginBottom={50}>
                        <A.AdwClamp maximumSize={250}>
                            <G.GtkBox cssClasses={['card', css`border-radius: 9px;`]}>
                                <DeviceButton device={device} onRefresh={onRefresh} />
                            </G.GtkBox>
                        </A.AdwClamp>
                        <A.AdwClamp maximumSize={400}>
                            <A.AdwPreferencesGroup>
                                {Object.keys(device.type.interactions).map((id)=> (
                                    <Interaction device={device} id={id} onRefresh={onRefresh} key={id} />
                                ))}
                            </A.AdwPreferencesGroup>
                        </A.AdwClamp>
                        <A.AdwClamp maximumSize={400}>
                            <A.AdwPreferencesGroup>
                                {device.disabled && <A.AdwButtonRow 
                                    title="Restart" 
                                    startIconName="system-restart-symbolic" 
                                    onActivated={()=> sendRequest({
                                        type: "devices.restartDevice",
                                        roomId: device.roomId,
                                        id: device.id
                                    })}
                                />}
                                <A.AdwButtonRow 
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
                                <A.AdwButtonRow 
                                    title="Edit" 
                                    startIconName="edit-symbolic"
                                    onActivated={()=> openUrl(`/settings/devices/${device.roomId}/edit/${device.id}`)}
                                />
                            </A.AdwPreferencesGroup>
                        </A.AdwClamp>
                    </G.GtkBox>
                </G.GtkScrolledWindow>
            </A.AdwToolbarView>
        </A.AdwDialog>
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
        <A.AdwButtonRow 
            title={type.label} 
            cssClasses={className('button', 'activatable', ['suggested-action', type.primary], ['destructive-action', type.attention])} 
            onActivated={()=> sendAction({type: "clickButton"})} 
        />
    )
    if(type.type == 'label') {
        const s = (state as HMApi.T.DeviceInteraction.State.Label|undefined);
        return (
            <A.AdwActionRow title={s?.text || type.defaultValue} />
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
            <A.AdwActionRow title={type.label} suffix={
                <A.AdwToggleGroup 
                    activeName={s?.color} 
                    valign={Gtk.Align.CENTER}
                    onNotifyActive={i=> {
                        console.log(i)
                        if(i != Gtk.INVALID_LIST_POSITION && i in allowed) 
                            sendAction({
                                type: "setUIColorInputValue",
                                color: allowed[i]
                            })
                    }}
                    // onActiveChanged={(i, id)=> {if(id && allowed[i] == id) sendAction({type: "setUIColorInputValue", color: id as HMApi.T.UIColorWithWhite})}}
                >
                    {allowed.map(e=> <A.AdwToggle label={colors[e]} />)} 
                </A.AdwToggleGroup>
            } />
        )
        //({id: e, label: colors[e]}))} }
    }
    return <A.AdwActionRow />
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
        <A.AdwActionRow title={type.label || type.color}>
            <A.AdwActionRow suffix={
                <G.GtkBox spacing={10}>
                    {type.showValue && <G.GtkLabel label={((state?.value || 0)+(type.postfix||''))?.toString()} />}
                    <G.GtkScale 
                        widthRequest={220}
                        adjustment={
                            <G.GtkAdjustment 
                                value={state?.value} 
                                lower={type.min} 
                                upper={type.max} 
                                stepIncrement={step}
                            />
                        }
                        cssClasses={cssClass} 
                        onChangeValue={(_, e)=> {onChange(e)}}
                    />
                </G.GtkBox>
            } />
        </A.AdwActionRow>
    )
}