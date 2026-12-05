/*!
 * LuCI Brutal Theme - settings page
 * Copyright 2026 MinimaxFlora <zj18139624826@gmail.com>
 * Licensed to the public under the Apache License 2.0.
 *
 * MODIFIED FILE. Adapted from luci-theme-argon's argon-config.js: the form
 * skeleton, the hex-colour option widget (expandHex and the <input
 * type="color"> picker) and the appearance-mode option follow it. The section
 * and option set, the wallpaper and branding editors, the labels and the
 * uci schema ("brutal", replacing "argon") were rewritten for Brutal.
 *
 * luci-theme-argon, Copyright 2020 Jerrykuku <jerrykuku@qq.com>
 * https://github.com/jerrykuku/luci-theme-argon - Apache License 2.0.
 * See the NOTICE file at the repository root for the full attribution chain.
 */

'use strict';
'require view';
'require form';
'require fs';
'require rpc';
'require uci';
'require ui';
'require request';

const TRANSPARENCY = [ 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1 ];
const VERSION = '1.4.1';
const RELEASES = 'https://github.com/MinimaxFlora/luci-theme-brutal/releases/latest';

const ACCENT_NAMES = {
	cyan: '#00d9ff',
	pink: '#ff006e',
	lime: '#ccff00',
	orange: '#ff9500'
};
const BG_DIR = '/www/luci-static/brutal/background/';
const BG_EXT = /\.(jpe?g|png|gif|webp|mp4|webm)$/i;

var callAvail = rpc.declare({
	object: 'luci.brutal',
	method: 'avail',
	expect: { '': { avail: 0 } },
	raise: true
});

var callRemove = rpc.declare({
	object: 'luci.brutal',
	method: 'remove',
	params: [ 'filename' ],
	expect: { '': {} },
	raise: true
});

var callRename = rpc.declare({
	object: 'luci.brutal',
	method: 'rename',
	params: [ 'newname' ],
	expect: { '': {} },
	raise: true
});

var callBrandingGet = rpc.declare({
	object: 'luci.brutal_branding',
	method: 'get',
	expect: { '': {} },
	raise: true
});

var callBrandingSet = rpc.declare({
	object: 'luci.brutal_branding',
	method: 'set',
	params: [ 'target', 'token' ],
	expect: { '': {} },
	raise: true
});

var callBrandingReset = rpc.declare({
	object: 'luci.brutal_branding',
	method: 'reset',
	params: [ 'target' ],
	expect: { '': {} },
	raise: true
});

var callVersion = rpc.declare({
	object: 'luci.brutal',
	method: 'version',
	expect: { '': {} },
	raise: true
});

var callCheck = rpc.declare({
	object: 'luci.brutal',
	method: 'check',
	expect: { '': {} },
	raise: true
});

var callUpdate = rpc.declare({
	object: 'luci.brutal',
	method: 'update',
	expect: { '': {} },
	raise: true
});

function expandHex(value) {
	if (/^#[0-9a-f]{3}$/i.test(value))
		return value.replace(/[0-9a-f]/gi, (digit) => digit + digit).toLowerCase();

	return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null;
}

const ColorValue = form.Value.extend({
	validate(section_id, value) {
		return expandHex(value) !== null || _('Expecting a valid HEX colour');
	},

	renderWidget(section_id, option_index, cfgvalue) {
		const node = this.super('renderWidget', [ section_id, option_index, cfgvalue ]);
		const input = node.querySelector('input');
		const picker = E('input', {
			'type': 'color',
			'class': 'brutal-color-picker',
			'value': expandHex(input.value) || this.default,
			'disabled': input.disabled || null,
			'aria-label': this.title
		});

		node.classList.add('brutal-color-field');
		input.setAttribute('spellcheck', 'false');
		input.setAttribute('autocomplete', 'off');
		node.appendChild(picker);

		const syncText = () => {
			if (input.disabled || input.readOnly)
				return;
			input.value = picker.value;
			input.dispatchEvent(new Event('change', { bubbles: true }));
		};

		picker.addEventListener('input', syncText);
		picker.addEventListener('change', syncText);

		return node;
	}
});

function randomToken() {
	const bytes = new Uint8Array(16);

	if (window.crypto && window.crypto.getRandomValues)
		window.crypto.getRandomValues(bytes);
	else
		for (let i = 0; i < bytes.length; i++)
			bytes[i] = Math.floor(Math.random() * 256);

	return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

return view.extend({
	load() {
		return Promise.all([
			uci.load('brutal'),
			callAvail().catch(() => ({ avail: 0 })),
			fs.list(BG_DIR).then((files) => files.filter((file) =>
				file.type === 'file' && BG_EXT.test(file.name)
			)).catch(() => []),
			callBrandingGet().catch(() => ({})),
			callVersion().catch(() => ({}))
		]);
	},

	render(data) {
		const m = new form.Map('brutal', _('Brutal Theme'),
			_('The theme keeps the neo-brutalist frame: ink borders, hard shadows and square corners. These options change the layout and the colour mode.'));

		const upd = m.section(form.TypedSection);
		upd.render = () => {
			const version = data[4] || {};
			const current = version.current || VERSION;
			const status = E('span', { 'class': 'brutal-update-status' }, _('Not checked yet'));
			const release = E('a', {
				'class': 'cbi-button',
				'href': RELEASES,
				'target': '_blank',
				'rel': 'noreferrer'
			}, [ _('View release page') ]);

			const update = E('button', {
				'class': 'cbi-button cbi-button-action',
				'style': 'display:none',
				'click': () => {
					const latest = update.dataset.version || '';

					ui.showModal(_('Update the theme'), [
						E('p', {}, [
							_('Download and install version %s now? LuCI reloads when the update finishes.').format(latest)
						]),
						E('div', { 'class': 'right' }, [
							E('button', {
								'class': 'cbi-button',
								'click': ui.hideModal
							}, [ _('Cancel') ]),
							E('button', {
								'class': 'cbi-button cbi-button-action',
								'click': () => {
									ui.hideModal();
									doUpdate();
								}
							}, [ _('Update now') ])
						])
					]);
				}
			}, [ _('Update now') ]);

			const check = E('button', {
				'class': 'cbi-button cbi-button-action',
				'click': doCheck
			}, [ _('Check for updates') ]);

			function setBusy(busy) {
				check.disabled = busy;
				update.disabled = busy;
			}

			function doCheck() {
				setBusy(true);
				status.textContent = _('Checking…');

				return callCheck().then((res) => {
					if (!res || res.result !== 0)
						throw new Error((res && res.message) || _('Check failed'));

					if (res.url)
						release.href = res.url;

					if (!res.current) {
						status.textContent = _('Unable to read the installed version.');
						update.style.display = 'none';
						return;
					}

					if (res.has_update) {
						update.dataset.version = res.latest;
						update.style.display = '';
						status.textContent = _('New version available: %s').format(res.latest);

						if (!res.installable) {
							update.style.display = 'none';
							status.textContent += ' ' + _('Download it from the release page.');
						}
					}
					else {
						update.style.display = 'none';
						status.textContent = _('Up to date (%s)').format(res.current);
					}
				}).catch((e) => {
					update.style.display = 'none';
					status.textContent = _('Check failed') + (e.message ? ': ' + e.message : '');
				}).then(() => {
					setBusy(false);
				});
			}

			function doUpdate() {
				setBusy(true);
				status.textContent = _('Downloading and installing…');

				const previousTimeout = L.env.rpctimeout;
				const restoreTimeout = () => {
					if (previousTimeout === undefined)
						delete L.env.rpctimeout;
					else
						L.env.rpctimeout = previousTimeout;
				};

				let settled = false;
				let lastError = null;
				let errorAt = 0;
				const deadline = Date.now() + 600000;

				const rememberError = (e) => {
					if (!lastError) {
						lastError = e;
						errorAt = Date.now();
					}
				};

				const installedMatches = (version) => {
					const target = update.dataset.version || '';
					const normalized = String(version || '').replace(/-r\d+$/, '');

					return target !== '' && normalized === target;
				};

				const showInstalled = (version) => {
					if (settled)
						return;
					settled = true;
					status.textContent = _('Update installed (%s). Reloading…').format(version || '');
					window.setTimeout(() => location.reload(), 1500);
				};

				const fail = (e) => {
					if (settled)
						return;
					settled = true;
					status.textContent = _('Update failed') + (e && e.message ? ': ' + e.message : '');
					if (e)
						ui.addNotification(null, E('p', e.message));
					setBusy(false);
				};

				// The install may outlive the RPC response. Poll the installed
				// version while the request runs, so a lost or timed-out reply
				// cannot turn a successful install into a failure message.
				const poll = () => {
					if (settled)
						return;

					callVersion().then((state) => {
						if (settled)
							return;

						if (installedMatches(state && state.current)) {
							showInstalled(state.current);
							return;
						}

						// An error from the RPC layer is only final when the
						// version did not change within the grace period.
						if (lastError && Date.now() - errorAt > 60000) {
							fail(lastError);
							return;
						}

						if (Date.now() > deadline) {
							fail(lastError);
							return;
						}

						window.setTimeout(poll, 3000);
					}).catch(() => {
						if (settled)
							return;

						if (lastError && Date.now() - errorAt > 60000) {
							fail(lastError);
							return;
						}

						if (Date.now() > deadline) {
							fail(lastError);
							return;
						}

						window.setTimeout(poll, 3000);
					});
				};

				// Installing three packages can take minutes; disable the XHR
				// timeout for this one request only. Restoring right after the
				// call keeps the polling requests on the normal timeout.
				L.env.rpctimeout = 0;
				const request = callUpdate();
				restoreTimeout();

				poll();

				request.then((res) => {
					if (res.result === 0) {
						showInstalled(res.current);
						return;
					}

					if (res.result === 2) {
						if (settled)
							return;
						settled = true;
						update.style.display = 'none';
						status.textContent = _('Up to date (%s)').format(res.current || current);
						setBusy(false);
						return;
					}

					rememberError(new Error(res.detail || res.message || _('Update failed')));
				}).catch((e) => {
					// The HTTP response can be lost or cut by a proxy timeout
					// while the router keeps installing; remember it and let the
					// version poll with its grace period decide.
					rememberError(e);
				});
			}

			return E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Theme update')),
				E('p', { 'class': 'cbi-section-descr' },
					_('The router asks GitHub for the latest release and installs the matching package itself, so the browser does not need to reach GitHub. Mirrors are used when GitHub is unreachable.')),
				E('div', { 'class': 'brutal-update-row' }, [
					E('strong', {}, [ _('Current version') + ': ' + current ]),
					status
				]),
				E('div', { 'class': 'brutal-update-actions' }, [
					check,
					update,
					release
				])
			]);
		};

		const s = m.section(form.TypedSection, 'global', _('Theme settings'));
		s.anonymous = true;
		s.addremove = false;

		let o = s.option(form.ListValue, 'login_style', _('Login page style'),
			_('Classic puts a full-height panel on the left edge; centered floats the card in the middle.'));
		o.value('classic', _('Classic sidebar'));
		o.value('centered', _('Centered card'));
		o.default = 'classic';
		o.rmempty = false;
		o.renderWidget = function(section_id, option_index, cfgvalue) {
			const style = (cfgvalue === 'centered') ? 'centered' : 'classic';
			const node = form.ListValue.prototype.renderWidget.call(this, section_id, option_index, style);

			return E('div', {}, [
				node,
				E('img', {
					'id': this.cbid(section_id) + '-preview',
					'src': L.resource('brutal-config/login-' + style + '.svg'),
					'alt': (style === 'centered') ? _('Centered card') : _('Classic sidebar'),
					'width': 320,
					'height': 180,
					'class': 'brutal-login-preview'
				})
			]);
		};
		o.onchange = function(ev, section_id, value) {
			const preview = document.getElementById(this.cbid(section_id) + '-preview');
			const style = (value === 'centered') ? 'centered' : 'classic';

			if (!preview)
				return;

			preview.src = L.resource('brutal-config/login-' + style + '.svg');
			preview.alt = (style === 'centered') ? _('Centered card') : _('Classic sidebar');
		};

		o = s.option(form.ListValue, 'mode', _('Theme mode'),
			_('Follow the operating system, or pin light/dark for this router.'));
		o.value('normal', _('Follow system'));
		o.value('light', _('Light mode'));
		o.value('dark', _('Dark mode'));
		o.default = 'normal';
		o.rmempty = false;
		o.renderWidget = function(section_id, option_index, cfgvalue) {
			const option = this;
			const node = form.ListValue.prototype.renderWidget.call(this, section_id, option_index, cfgvalue);
			const sync = (event) => {
				if (!event.detail || ![ 'normal', 'light', 'dark' ].includes(event.detail.mode))
					return;
				option.cfgvalue(section_id, event.detail.mode);
				const select = node.matches('select') ? node : node.querySelector('select');

				if (select)
					select.value = event.detail.mode;
			};
			window.addEventListener('brutal-appearance-saved', sync);
			return node;
		};

		o = s.option(ColorValue, 'accent', _('Accent colour'),
			_('A HEX colour. The default #00d9ff is the electric cyan from the design brief; hot pink #ff006e, acid lime #ccff00 and tangerine #ff9500 also work.'));
		o.default = '#00d9ff';
		o.rmempty = false;
		o.cfgvalue = function(section_id) {
			const value = uci.get('brutal', section_id, 'accent');
			return expandHex(value) || ACCENT_NAMES[value] || expandHex(this.default);
		};

		o = s.option(form.ListValue, 'online_wallpaper', _('Wallpaper source'),
			_('Built-in rotates the files in the background directory. Bing, Unsplash and Wallhaven fetch an online image at login.'));
		o.value('none', _('Built-in'));
		o.value('bing', _('Bing'));
		o.value('unsplash', _('Unsplash'));
		o.value('wallhaven', _('Wallhaven'));
		o.default = 'none';
		o.rmempty = false;

		o = s.option(form.Value, 'use_api_key', _('Unsplash API access key'),
			_('Required when using Unsplash wallpapers.'));
		o.password = true;
		o.depends('online_wallpaper', 'unsplash');
		o.rmempty = true;

		o = s.option(form.Flag, 'glass', _('Frosted glass panel'),
			_('Blur the wallpaper behind the login card or panel. The hard border and shadow stay.'));
		o.default = '1';
		o.rmempty = false;

		o = s.option(form.Value, 'blur', _('Blur radius (px)'),
			_('0 is sharp, 10 is the default frosted preset, 100 is very soft.'));
		o.datatype = 'and(ufloat,range(0,100))';
		o.default = '10';
		o.depends('glass', '1');
		o.rmempty = false;

		o = s.option(form.ListValue, 'transparency', _('Panel opacity'),
			_('0 is only blur, 1 hides the wallpaper completely behind the panel.'));
		TRANSPARENCY.forEach((value) => o.value(value));
		o.default = '0.5';
		o.depends('glass', '1');
		o.rmempty = false;

		o = s.option(form.ListValue, 'dark_glass_mode', _('Dark mode panel'),
			_('Reuse the light values, or give the dark panel its own blur and opacity.'));
		o.value('inherit', _('Follow light mode'));
		o.value('custom', _('Custom'));
		o.default = 'inherit';
		o.rmempty = false;

		o = s.option(form.Value, 'blur_dark', _('[Dark mode] Blur radius (px)'));
		o.datatype = 'and(ufloat,range(0,100))';
		o.default = '10';
		o.depends('dark_glass_mode', 'custom');
		o.retain = true;

		o = s.option(form.ListValue, 'transparency_dark', _('[Dark mode] Panel opacity'));
		TRANSPARENCY.forEach((value) => o.value(value));
		o.default = '0.5';
		o.depends('dark_glass_mode', 'custom');
		o.retain = true;

		o = s.option(form.Button, '_save', _('Save settings'));
		o.inputstyle = 'apply';
		o.inputtitle = _('Save current settings');
		o.onclick = function() {
			if (this.map.readonly)
				return Promise.resolve();

			return this.map.save(null, true).then(function() {
				return ui.changes.apply(true);
			}).catch(function(e) {
				ui.addNotification(null, E('p', e.message));
			});
		};

		const uploadBrand = (target, ev) => {
			if (m.readonly)
				return Promise.resolve();

			const token = randomToken();
			const tmp = '/tmp/brutal_branding_' + token + '.png';

			return ui.uploadFile(tmp, ev.target).then(() => {
				return callBrandingSet(target, token);
			}).then((ret) => {
				if (ret.result === 0)
					return location.reload();
				throw new Error(_('Failed to save the image.'));
			}).catch((e) => {
				ui.addNotification(null, E('p', e.message));
			});
		};

		const resetBrand = (target) => {
			if (m.readonly)
				return Promise.resolve();

			return callBrandingReset(target).then((ret) => {
				if (ret.result === 0)
					return location.reload();
				throw new Error(_('Failed to reset the image.'));
			}).catch((e) => ui.addNotification(null, E('p', e.message)));
		};

		const brand = m.section(form.TypedSection);
		brand.render = () => {
			const state = data[3] || {};
			const preview = (kind, label) => {
				const custom = !!state[kind];
				const fallback = (kind === 'favicon')
					? '/luci-static/brutal/logo_48.png'
					: '/luci-static/brutal/logo.svg';
				const src = custom
					? ('/luci-static/brutal/branding/' + kind + '.png?v=' + (state[kind + '_mtime'] || ''))
					: fallback;

				return E('figure', { 'class': 'brutal-branding-item' }, [
					E('img', { 'src': src, 'alt': label }),
					E('figcaption', {}, [ label + (custom ? '' : ' · ' + _('Default')) ])
				]);
			};
			const button = (style, label, handler, disabled) => E('button', {
				'class': 'cbi-button cbi-button-' + style,
				'disabled': (m.readonly || disabled) ? '' : null,
				'click': handler
			}, [ label ]);

			return E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Branding')),
				E('p', { 'class': 'cbi-section-descr' },
					_('PNG only, 16–1024 px, at most 1 MiB. The favicon must be square; the login logo keeps its aspect ratio.')),
				E('div', { 'class': 'brutal-branding-preview' }, [
					preview('favicon', _('Favicon')),
					preview('logo', _('Login logo'))
				]),
				E('div', { 'class': 'brutal-branding-actions' }, [
					button('action', _('Upload favicon…'), (ev) => uploadBrand('favicon', ev)),
					button('action', _('Upload logo…'), (ev) => uploadBrand('logo', ev)),
					button('action', _('Use for both…'), (ev) => uploadBrand('both', ev)),
					button('remove', _('Reset favicon'), () => resetBrand('favicon'), !state.favicon),
					button('remove', _('Reset logo'), () => resetBrand('logo'), !state.logo)
				])
			]);
		};

		const uploadSelected = () => {
			if (m.readonly)
				return Promise.resolve();

			const input = document.getElementById('brutal-bg-file');
			const file = input && input.files ? input.files[0] : null;

			if (!file) {
				ui.addNotification(null, E('p', _('Select a file first.')));
				return Promise.resolve();
			}

			const tmp = '/tmp/brutal_background.tmp';
			const data = new FormData();
			data.append('sessionid', rpc.getSessionID());
			data.append('filename', tmp);
			data.append('filedata', file);

			return request.post(L.env.cgi_base + '/cgi-upload', data, { timeout: 0 }).then((res) => {
				const reply = res.json();

				if (reply && reply.failure)
					throw new Error(reply.message || _('Failed to upload the background.'));

				return callRename(file.name);
			}).then((ret) => {
				if (ret.result === 0)
					return location.reload();
				throw new Error(_('Failed to upload the background.'));
			}).catch((e) => ui.addNotification(null, E('p', e.message)));
		};

		const bg = m.section(form.TypedSection);
		bg.render = () => {
			const tbl = E('table', { 'class': 'table cbi-section-table' }, [
				E('tr', { 'class': 'tr table-titles' }, [
					E('th', { 'class': 'th' }, [ _('Filename') ]),
					E('th', { 'class': 'th' }, [ _('Modified date') ]),
					E('th', { 'class': 'th' }, [ _('Size') ]),
					E('th', { 'class': 'th' }, [ _('Action') ])
				])
			]);

			cbi_update_table(tbl, (data[2] || []).map((file) => [
				file.name,
				new Date(file.mtime * 1000).toLocaleString(),
				String.format('%1024.2mB', file.size),
				E('button', {
					'class': 'btn cbi-button cbi-button-remove',
					'disabled': m.readonly ? '' : null,
					'click': () => {
						if (m.readonly)
							return Promise.resolve();
						return callRemove(file.name).then((ret) => {
							if (ret.result === 0)
								return location.reload();
							throw new Error(_('Failed to delete file: %s.').format(file.name));
						}).catch((e) => ui.addNotification(null, E('p', e.message)));
					}
				}, [ _('Delete') ])
			]), E('em', _('No files found.')));

			return E('div', { 'class': 'cbi-section', 'id': 'cbi-filelist' }, [
				E('h3', _('Background directory (available space: %1024.2mB)').format(data[1].avail)),
				E('p', { 'class': 'cbi-section-descr' },
					_('Upload jpg/png/gif/webp/mp4/webm files to %s. The login page picks one at random when the wallpaper setting is "random".').format(BG_DIR)),
				E('div', { 'class': 'brutal-bg-upload' }, [
					E('input', {
						'type': 'file',
						'id': 'brutal-bg-file',
						'accept': '.jpg,.jpeg,.png,.gif,.webp,.mp4,.webm',
						'disabled': m.readonly ? '' : null
					}),
					E('button', {
						'class': 'cbi-button cbi-button-action',
						'disabled': m.readonly ? '' : null,
						'click': uploadSelected
					}, [ _('Upload') ])
				]),
				tbl
			]);
		};

		return m.render();
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
