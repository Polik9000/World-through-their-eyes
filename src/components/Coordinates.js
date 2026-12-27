import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { parsePos } from '../lib/figure';
/** Text inputs keep the minus sign available on mobile keyboards and accept a decimal comma. */
export default function Coordinates({ t, pos, onPlace }) {
    const [invalid, setInvalid] = useState(false);
    const parse = (value) => {
        const decimal = String(value).trim().replace('−', '-').replace(',', '.');
        return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(decimal) ? decimal : '';
    };
    return _jsxs("details", { className: "coordinates", "data-testid": "coordinates", children: [_jsx("summary", { children: t('locationTitle') }), _jsx("p", { id: "coord-help", className: "note", children: t('locationHelp') }), _jsxs("form", { onSubmit: event => {
                    event.preventDefault();
                    const fields = new FormData(event.currentTarget);
                    const point = parsePos(parse(fields.get('lon')) + ',' + parse(fields.get('lat')));
                    if (point)
                        onPlace(point);
                    else
                        setInvalid(true);
                }, children: [['lat', 'lon'].map(axis => _jsxs("label", { children: [t(axis === 'lat' ? 'locationLat' : 'locationLon'), _jsx("input", { name: axis, defaultValue: pos?.[axis], "aria-invalid": invalid, "aria-describedby": invalid ? 'coord-error' : 'coord-help' })] }, axis)), invalid && _jsx("span", { id: "coord-error", role: "alert", children: t('locationError') }), _jsx("button", { type: "submit", children: t('fgPlace') })] })] });
}
