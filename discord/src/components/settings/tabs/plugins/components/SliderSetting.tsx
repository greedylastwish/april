/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { isSettingDisabled } from "@api/PluginManager";
import { PluginSettingSliderDef } from "@utils/types";
import { Range } from "@components/lunar/colors";
import { React, useState } from "@webpack/common";

import { cl, resolveError, SettingProps } from "./Common";

export function SliderSetting({ setting, pluginSettings, definedSettings, id, onChange }: SettingProps<PluginSettingSliderDef>) {
    const def = pluginSettings[id] ?? setting.default;

    const [error, setError] = useState<string | null>(null);

    function handleChange(newValue: number): void {
        const isValid = setting.isValid?.call(definedSettings, newValue) ?? true;

        setError(resolveError(isValid));

        if (isValid === true) {
            onChange(newValue);
        }
    }

    // The same slider as everywhere else in april. With fixed stops it moves from one to the next
    const { markers } = setting, sticks = setting.stickToMarkers ?? true, least = markers[0], most = markers[markers.length - 1];
    const near = markers.reduce((a, m, i) => Math.abs(m - def!) < Math.abs(markers[a] - def!) ? i : a, 0);
    const step = most - least >= 20 && markers.every(Number.isInteger) ? 1 : (most - least) / 100 < 0.05 ? 0.01 : 0.05;
    const show = (v: number) => `${+(sticks ? markers[v] : v).toFixed(2)}`;
    return (
        <div className={cl("section")}>
            <Range title={setting.displayName ?? id} about={setting.description} value={sticks ? near : def!} min={sticks ? 0 : least} max={sticks ? markers.length - 1 : most} step={sticks ? 1 : step} show={show} set={v => { if (!isSettingDisabled(definedSettings, setting)) handleChange(sticks ? markers[v] : +v.toFixed(2)); }} />
            {error && <p className={cl("error")}>{error}</p>}
        </div>
    );
}
