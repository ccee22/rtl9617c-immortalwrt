'use strict';
'require baseclass';
'require ui';

/*
 * luci-theme-smartisan navigation.
 * Renders the LuCI menu tree as a smartisan Sidebar: sections become
 * SidebarGroups, pages become SidebarMenuSub links, deeper levels
 * become smartisan Tabs (#tabmenu). Also owns appearance (light/system/
 * dark), sidebar collapse, mobile drawer and the Ctrl+K menu filter.
 */

var mobile = window.matchMedia('(max-width: 1023px)');

var ICONS = {
	status: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
	system: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M2 14h4M10 8h4M18 16h4"/>',
	network: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
	services: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
	vpn: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
	nas: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
	docker: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
	statistics: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
	logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
	_default: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>'
};

function icon(name) {
	var span = E('span', { 'class': 'smartisan-menu-icon', 'data-icon': name, 'aria-hidden': 'true' });
	span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
		'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
		(Object.prototype.hasOwnProperty.call(ICONS, name) ? ICONS[name] : ICONS._default) + '</svg>';
	return span;
}

function chevron() {
	var span = E('span', { 'class': 'chev', 'aria-hidden': 'true' });
	span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
		'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
		'<path d="m6 9 6 6 6-6"/></svg>';
	return span;
}

return baseclass.extend({
	__init__: function() {
		this.initAppearance();
		this.initSidebar();
		this.initFilter();
		ui.menu.load().then(L.bind(this.render, this));
	},

	/* ---------------------------------------------------------- appearance */
	setTheme: function(mode) {
		if (['light', 'system', 'dark'].indexOf(mode) < 0)
			mode = 'system';

		var dark = mode === 'dark' ||
			(mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

		document.documentElement.classList.toggle('dark', dark);
		document.documentElement.setAttribute('data-darkmode', dark);
		document.documentElement.setAttribute('data-theme-mode', mode);

		try { localStorage.setItem('smartisan.theme', mode); } catch (e) {}

		document.querySelectorAll('[data-smartisan-theme]').forEach(function(btn) {
			btn.setAttribute('aria-pressed', btn.getAttribute('data-smartisan-theme') === mode);
		});
	},

	initAppearance: function() {
		var self = this, mode = 'system';
		try { mode = localStorage.getItem('smartisan.theme') || 'system'; } catch (e) {}
		this.setTheme(mode);

		document.querySelectorAll('[data-smartisan-theme]').forEach(function(btn) {
			btn.addEventListener('click', function() {
				self.setTheme(btn.getAttribute('data-smartisan-theme'));
			});
		});

		var toggle = document.getElementById('smartisan-theme-toggle');
		if (toggle)
			toggle.addEventListener('click', function() {
				self.setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
			});

		window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function() {
			if (document.documentElement.dataset.themeMode === 'system')
				self.setTheme('system');
		});
	},

	/* ------------------------------------------------------------- sidebar */
	setSidebar: function(open) {
		var root = document.documentElement,
		    sidebar = document.getElementById('smartisan-sidebar'),
		    toggle = document.getElementById('smartisan-sidebar-toggle');

		root.setAttribute('data-sidebar', mobile.matches ? (open ? 'open' : '') : (open ? '' : 'collapsed'));
		sidebar.inert = mobile.matches && !open;
		toggle.setAttribute('aria-expanded', open);
	},

	initSidebar: function() {
		var self = this,
		    toggle = document.getElementById('smartisan-sidebar-toggle'),
		    overlay = document.getElementById('smartisan-overlay'),
		    filter = document.getElementById('smartisan-nav-filter'),
		    desktopExpanded = true;
		try { desktopExpanded = localStorage.getItem('smartisan.sidebar') !== 'collapsed'; } catch (e) {}

		function closeDrawer() {
			self.setSidebar(false);
			toggle.focus();
		}

		self.setSidebar(!mobile.matches && desktopExpanded);
		mobile.addEventListener('change', function() {
			self.setSidebar(!mobile.matches && desktopExpanded);
		});
		toggle.addEventListener('click', function() {
			var open = toggle.getAttribute('aria-expanded') !== 'true';
			self.setSidebar(open);
			if (mobile.matches && open)
				filter.focus();
			if (!mobile.matches) {
				desktopExpanded = open;
				try { localStorage.setItem('smartisan.sidebar', open ? 'expanded' : 'collapsed'); } catch (e) {}
			}
		});
		overlay.addEventListener('click', closeDrawer);

		document.addEventListener('keydown', function(ev) {
			if (ev.key === 'Escape' && !ev.defaultPrevented && mobile.matches && toggle.getAttribute('aria-expanded') === 'true')
				closeDrawer();
		});
	},

	/* -------------------------------------------------------- Ctrl+K filter */
	initFilter: function() {
		var input = document.getElementById('smartisan-nav-filter');
		if (!input)
			return;

		document.addEventListener('keydown', function(ev) {
			if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
				ev.preventDefault();
				var toggle = document.getElementById('smartisan-sidebar-toggle');
				if (toggle.getAttribute('aria-expanded') !== 'true')
					toggle.click();
				input.focus();
				input.select();
			}
		});

		input.addEventListener('input', function() {
			var q = input.value.trim().toLowerCase(), anyVisible = false;

			document.querySelectorAll('.smartisan-nav-group').forEach(function(group) {
				var groupMatch = !q ||
					group.querySelector('.smartisan-nav-group-label .label')
						.textContent.toLowerCase().indexOf(q) >= 0,
				    visible = 0;

				group.querySelectorAll('.smartisan-nav-sub a').forEach(function(a) {
					var show = groupMatch || a.textContent.toLowerCase().indexOf(q) >= 0;
					a.parentNode.style.display = show ? '' : 'none';
					if (show) visible++;
				});

				var button = group.querySelector('button');
				var showGroup = button ? visible > 0 : groupMatch;
				group.hidden = !showGroup;
				if (button) {
					group.toggleAttribute('data-search-open', Boolean(q && visible));
					button.setAttribute('aria-expanded', Boolean(q && visible) || group.dataset.open === 'true');
				}
				if (showGroup)
					anyVisible = true;
			});

			var empty = document.querySelector('.smartisan-nav-empty');
			if (empty)
				empty.style.display = anyVisible ? 'none' : '';
		});

		input.addEventListener('keydown', function(ev) {
			if (ev.key === 'Enter') {
				var first = Array.from(document.querySelectorAll('.smartisan-nav-group:not([hidden]) a'))
					.find(function(link) { return link.getClientRects().length > 0; });
				if (first)
					window.location.href = first.href;
			}
			else if (ev.key === 'Escape' && input.value) {
				ev.preventDefault();
				input.value = '';
				input.dispatchEvent(new Event('input'));
			}
		});
	},

	/* ---------------------------------------------------------------- menu */
	render: function(tree) {
		var modes = ui.menu.getChildren(tree),
		    dispatch = L.env.dispatchpath || [],
		    mode = modes.filter(function(m) { return m.name === dispatch[0]; })[0] || modes[0];

		if (!mode)
			return;

		this.renderModeMenu(modes, mode);
		this.renderSidebar(mode);
		this.renderBreadcrumb(tree);

		/* Tabs for levels below admin/<section>/<page> */
		var node = tree, url = '';
		for (var i = 0; i < 3 && node; i++) {
			node = ui.menu.getChildren(node).filter(function(child) {
				return child.name === dispatch[i];
			})[0];
			url += (url ? '/' : '') + dispatch[i];
		}
		if (node)
			this.renderTabMenu(node, url, 0);
	},

	renderModeMenu: function(modes, activeMode) {
		var ul = document.getElementById('modemenu');
		if (!ul || modes.length < 2)
			return;

		modes.forEach(function(mode) {
			ul.appendChild(E('li', {
				'class': mode === activeMode ? 'active' : ''
			}, E('a', { href: L.url(mode.name) }, _(mode.title))));
		});
		ul.style.display = '';
	},

	renderSidebar: function(mode) {
		var nav = document.getElementById('smartisan-nav'),
		    dispatch = L.env.dispatchpath || [];

		if (!nav)
			return;

		ui.menu.getChildren(mode).forEach(function(section) {
			var children = ui.menu.getChildren(section),
			    isActiveSection = section.name === dispatch[1],
			    defaultOpen = isActiveSection || section.name === 'status',
			    label = _(section.title);

			/* Leaf entries at section level (e.g. Logout) render as one link. */
			if (!children.length) {
				nav.appendChild(E('div', { 'class': 'smartisan-nav-group' }, [
					E('a', {
						'class': 'smartisan-nav-group-label',
						'aria-label': label,
						'aria-current': isActiveSection ? 'page' : null,
						href: L.url(mode.name, section.name)
					}, [ icon(section.name), E('span', { 'class': 'label' }, _(section.title)) ])
				]));
				return;
			}

			var subId = 'smartisan-nav-' + section.name,
			    sub = E('ul', { 'class': 'smartisan-nav-sub', id: subId });

			children.forEach(function(page) {
				sub.appendChild(E('li', {}, E('a', {
					href: L.url(mode.name, section.name, page.name),
					'class': (isActiveSection && page.name === dispatch[2]) ? 'active' : '',
					'aria-current': (isActiveSection && page.name === dispatch[2]) ? 'page' : null
				}, _(page.title))));
			});

			var group = E('div', {
				'class': 'smartisan-nav-group',
				'data-open': String(defaultOpen)
			}, [
				E('button', {
					'type': 'button',
					'class': 'smartisan-nav-group-label',
					'aria-label': label,
					'aria-expanded': String(defaultOpen),
					'aria-controls': subId,
					'click': function(ev) {
						var open = group.dataset.open !== 'true';
						if (document.documentElement.getAttribute('data-sidebar') === 'collapsed' &&
						    !mobile.matches) {
							document.getElementById('smartisan-sidebar-toggle').click();
							open = true;
						}
						group.dataset.open = open;
						ev.currentTarget.setAttribute('aria-expanded', open || group.hasAttribute('data-search-open'));
					}
				}, [ icon(section.name), E('span', { 'class': 'label' }, _(section.title)), chevron() ]),
				sub
			]);

			nav.appendChild(group);
		});

		nav.appendChild(E('div', {
			'class': 'smartisan-nav-empty', 'style': 'display:none'
		}, _('No results found.')));
		document.getElementById('smartisan-nav-filter').dispatchEvent(new Event('input'));
	},

	renderBreadcrumb: function(tree) {
		var el = document.getElementById('smartisan-breadcrumb'),
		    dispatch = L.env.dispatchpath || [],
		    node = tree, crumbs = [];

		if (!el || dispatch.length < 2)
			return;

		for (var i = 0; i < dispatch.length && node; i++) {
			node = ui.menu.getChildren(node).filter(function(child) {
				return child.name === dispatch[i];
			})[0];
			if (node && i > 0 && node.title)
				crumbs.push(_(node.title));
		}

		if (!crumbs.length)
			return;

		el.innerHTML = '';
		crumbs.forEach(function(title, idx) {
			if (idx)
				el.appendChild(E('span', { 'class': 'sep' }, '/'));
			el.appendChild(E('span', {
				'class': idx === crumbs.length - 1 ? 'current' : ''
			}, title));
		});
	},

	renderTabMenu: function(tree, url, level) {
		var container = document.getElementById('tabmenu'),
		    children = ui.menu.getChildren(tree),
		    dispatch = L.env.dispatchpath || [],
		    activeNode = null;

		if (!container || !children.length)
			return;

		var ul = E('ul', { 'class': 'tabs' });

		children.forEach(function(child) {
			var isActive = dispatch[3 + level] === child.name;
			if (isActive)
				activeNode = child;
			ul.appendChild(E('li', {
				'class': 'tabmenu-item-%s%s'.format(child.name, isActive ? ' active' : '')
			}, E('a', { href: L.url(url, child.name) }, _(child.title))));
		});

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(activeNode, url + '/' + activeNode.name, level + 1);
	}
});
