// SPDX-License-Identifier: GPL-2.0-or-later
'use strict';
'require baseclass';
'require rpc';
'require view.status.include.10_system as systemInclude';

var callHardwareStatus = rpc.declare({
	object: 'luci.rtl9617c-system',
	method: 'status',
	expect: { '': {} },
	reject: true
});

var callPonStatus = rpc.declare({
	object: 'luci.rtl9617c-pon',
	method: 'status',
	expect: { '': {} },
	reject: true
});

function s16(raw) {
	var n = Number(raw);
	return isFinite(n) && (n & 0x8000) ? n - 0x10000 : n;
}

function bosaName(bosa) {
	if (!bosa)
		return null;
	if (bosa.identity) {
		var text = String(bosa.identity).split('/').map(function(hex) {
			return String.fromCharCode(parseInt(hex, 16));
		}).join('');
		if (/^[\x20-\x7e]{2,}$/.test(text))
			return text;
	}
	return bosa.model ? String(bosa.model) : null;
}

function formatPonInfo(data) {
	if (!data || typeof(data) !== 'object')
		return '—';

	var parts = [];
	var bosa = bosaName(data.bosa);
	if (bosa)
		parts.push(bosa);

	var t = data.transceiver || {};
	if (t.temperature_raw != null && t.temperature_raw !== '') {
		var temp = s16(t.temperature_raw);
		if (isFinite(temp))
			parts.push((temp / 256).toFixed(1) + '°C');
	}

	if (t.rx_power_raw != null && t.rx_power_raw !== '') {
		var raw = Number(t.rx_power_raw);
		if (isFinite(raw) && raw > 0)
			parts.push((10 * Math.log10(raw * 0.1e-3)).toFixed(2) + ' dBm');
	}

	return parts.length ? parts.join(' · ') : '—';
}

if (systemInclude && !systemInclude.__rtl9617cPatched &&
	typeof(systemInclude.load) === 'function' &&
	typeof(systemInclude.render) === 'function') {
	var origLoad = systemInclude.load;
	var origRender = systemInclude.render;

	systemInclude.__rtl9617cPatched = true;

	systemInclude.load = function() {
		return Promise.all([
			origLoad.call(this),
			L.resolveDefault(callPonStatus(), null),
			L.resolveDefault(callHardwareStatus(), null)
		]).then(function(results) {
			return {
				__rtl9617cWrapper: true,
				orig: results[0],
				pon: results[1],
				hardware: results[2]
			};
		});
	};

	systemInclude.render = function(data) {
		var wrapped = (data && data.__rtl9617cWrapper === true);
		var origData = wrapped ? data.orig : data;
		var pon = wrapped ? data.pon : null;
		var table = origRender.call(this, origData);

		if (table && typeof(table.querySelectorAll) === 'function') {
			var targetLabel = _('Target Platform');
			var rows = table.querySelectorAll('tr, .tr');
			var targetRow = null;

			for (var i = 0; i < rows.length; i++) {
				var cells = rows[i].querySelectorAll('td, .td');
				if (cells.length < 2)
					continue;

				var key = cells[0].textContent.trim();
				if (key === targetLabel) {
					targetRow = rows[i];
					break;
				}
			}

			if (targetRow && targetRow.parentNode) {
				var ponRow = E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td left', 'width': '33%' }, [ 'PON' ]),
					E('td', { 'class': 'td left' }, [ formatPonInfo(pon) ])
				]);
				targetRow.parentNode.insertBefore(ponRow, targetRow);
			}
		}

		return table;
	};
}

return baseclass.extend({
	title: '',
	render: function() {
		return null;
	}
});
