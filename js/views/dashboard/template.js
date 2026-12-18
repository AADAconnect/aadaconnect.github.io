import { ASSETS } from '../../core/config.js';

const PROFILE_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';

/** Sheet chrome shared by every bottom sheet. */
const sheet = (name, title, backAction, backIcon, body, extra = '') => `
<div class="sheet" data-sheet="${name}" ${extra} role="dialog" aria-label="${title}">
  <div class="sheet-handle-area">
    <div class="sheet-handle"></div>
    <div class="sheet-header">
      <button type="button" class="sheet-back" ${backAction.startsWith('wx:') ? `data-wx="${backAction.slice(3)}"` : `data-action="${backAction}"`} aria-label="Back"><i class="fa-solid ${backIcon}"></i></button>
      <div class="sheet-title">${title}</div>
    </div>
  </div>
  <div class="sheet-scroll">${body}</div>
</div>`;

const toggle = (ref) => `
  <label class="toggle"><input type="checkbox" data-ref="${ref}"><div class="toggle-track"><div class="toggle-thumb"></div></div></label>`;

const sortOpt = (key, title, sub, active = false) => `
  <div class="sort-opt${active ? ' active' : ''}" data-action="sort-pick" data-sort="${key}">
    <div class="sort-opt-body"><div class="sort-opt-title">${title}</div><div class="sort-opt-sub">${sub}</div></div>
    <div class="sort-check"><i class="fa-solid fa-check"></i></div>
  </div>`;

const layoutOpt = (key, icon, title, sub) => `
  <div class="layout-opt" data-action="layout-pick" data-layout="${key}">
    <div class="layout-opt-icon"><i class="fa-solid ${icon}"></i></div>
    <div class="layout-opt-body"><div class="layout-opt-title">${title}</div><div class="layout-opt-sub">${sub}</div></div>
    <div class="sort-check"><i class="fa-solid fa-check"></i></div>
  </div>`;

const hint = (text) => `<div style="font-size:0.75rem;color:var(--text-secondary);margin-bottom:14px;font-weight:500;">${text}</div>`;

export const dashboardTemplate = `
<div class="phone">
  <div class="ptr" data-ref="ptr" aria-hidden="true"><span class="ptr-dot"><i class="fa-solid fa-arrow-down"></i></span></div>
  <div class="screen" data-ref="screen">
    <div class="header" style="flex-direction:column;align-items:stretch;gap:0;position:relative;overflow:visible;" data-ref="header">
      <img data-ref="allRoomsImg" src="${ASSETS.allRooms.light}" alt=""
        style="display:none;position:absolute;top:32px;right:24px;object-fit:contain;object-position:top right;pointer-events:none;user-select:none;z-index:1;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div class="sub-greeting" style="margin-bottom:0;">AADAconnect</div>
        <div class="header-actions">
          <div class="profile-btn-wrap" data-ref="profileWrap">
            <button type="button" class="profile-btn" data-action="profile-toggle" data-ref="profileBtn" aria-label="Account">
              ${PROFILE_SVG}
              <div class="profile-mqtt-dot" data-ref="profileDot"></div>
            </button>
            <div class="profile-popover" data-ref="profilePopover">
              <div class="popover-user-row">
                <div class="popover-avatar"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg></div>
                <div class="popover-user-info">
                  <div class="popover-display-name" data-ref="popName">–</div>
                  <div class="popover-email" data-ref="popEmail">–</div>
                </div>
              </div>
              <div class="popover-mqtt-row">
                <div class="popover-mqtt-left">
                  <div class="mqtt-dot" data-ref="mqttDot"></div>
                  <div>
                    <div class="popover-mqtt-label">Server</div>
                    <div class="popover-mqtt-status" data-ref="mqttText">Disconnected</div>
                  </div>
                </div>
                <span style="font-size:11px;color:var(--text-secondary);font-weight:600;">MQTT</span>
              </div>
              <div class="popover-name-row">
                <div class="popover-name-label">Display Name</div>
                <div class="popover-name-input-row">
                  <input type="text" class="popover-name-input" data-ref="nameInput" placeholder="Your name…" maxlength="24" autocomplete="off">
                  <button type="button" class="popover-name-save" data-action="save-name" data-ref="nameSave">Save</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="greeting" data-ref="greeting" style="margin-top:6px;">Hello,<br><strong>there</strong></div>
      <div class="header-date" data-ref="dateLine"></div>
    </div>

    <div class="search-wrap" data-ref="searchWrap">
      <div class="search-inner">
        <i class="fa-solid fa-magnifying-glass search-ico"></i>
        <input type="search" class="search-input" data-ref="searchInput" placeholder="Search devices…" autocomplete="off" enterkeyhint="search">
        <button type="button" class="search-clear" data-action="search-clear" data-ref="searchClear" aria-label="Clear search"><i class="fa-solid fa-xmark"></i></button>
      </div>
    </div>

    <section class="ov-deck" data-ref="ovDeck" aria-label="Home overview">
      <div class="ov-track" data-ref="ovTrack">
        <div class="ov-page">
    <section class="overview" data-ref="overview" aria-label="Home status">
      <div class="ov-main">
        <div class="ov-text">
          <div class="ov-eyebrow">Home</div>
          <div class="ov-title" data-ref="ovTitle">Connecting…</div>
          <div class="ov-sub" data-ref="ovSub">Reaching your smart home</div>
        </div>
        <div class="ov-ring" role="img" aria-label="Devices online">
          <svg viewBox="0 0 64 64" aria-hidden="true"><circle class="ov-ring-track" cx="32" cy="32" r="28"/><circle class="ov-ring-fill" data-ref="ringFill" cx="32" cy="32" r="28" pathLength="100"/></svg>
          <b data-ref="ovOnline">0</b>
        </div>
      </div>
      <div class="ov-stats">
        <div class="ov-stat"><b data-ref="statOn">0</b><span>Powered on</span></div>
        <div class="ov-stat"><b data-ref="statOnline">0</b><span>Online</span></div>
        <div class="ov-stat"><b data-ref="statRooms">0</b><span>Rooms</span></div>
      </div>
      <div class="ov-actions">
        <button type="button" class="ov-btn primary" data-action="all-off" data-ref="allOffBtn"><i class="fa-solid fa-power-off"></i><span>Turn all off</span></button>
        <button type="button" class="ov-btn" data-action="refresh-quick"><i class="fa-solid fa-rotate"></i><span>Refresh</span></button>
      </div>
    </section>
        </div>
        <div class="ov-page wx-page">
          <article class="wx-card" data-ref="wxCard" data-sky="cloudy-d" data-kind="cloudy" data-day="1" aria-label="Weather">
            <div class="wx-fx" data-ref="wxFx" aria-hidden="true"></div>
            <div class="wx-body">
              <div class="wx-top">
                <button type="button" class="wx-loc" data-wx="pick" aria-label="Choose location"><i class="fa-solid fa-location-dot"></i><span data-ref="wxLoc">Weather</span><i class="fa-solid fa-chevron-down wx-caret"></i></button>
                <div class="wx-upd"><span data-ref="wxUpd"></span><button type="button" class="wx-refresh" data-wx="refresh" data-ref="wxRefresh" aria-label="Refresh weather"><i class="fa-solid fa-rotate"></i></button></div>
              </div>
              <div class="wx-main">
                <div class="wx-temp"><span data-ref="wxTemp">–</span><sup>°</sup></div>
                <div class="wx-desc" data-ref="wxDesc">Loading weather…</div>
                <div class="wx-feels" data-ref="wxFeels"></div>
              </div>
              <div class="wx-stats" data-ref="wxStats"></div>
            </div>
          </article>
        </div>
      </div>
      <div class="ov-dots" data-ref="ovDots">
        <button type="button" class="ov-dot on" data-wx="dot" data-i="0" aria-label="Home status"></button>
        <button type="button" class="ov-dot" data-wx="dot" data-i="1" aria-label="Weather"></button>
      </div>
    </section>

    <section class="rooms-strip" data-ref="roomStrip" aria-label="Rooms">
      <div class="strip-head">
        <h2>Rooms</h2>
        <button type="button" class="strip-link" data-action="nav-rooms">See all <i class="fa-solid fa-chevron-right"></i></button>
      </div>
      <div class="strip-scroll" data-ref="roomStripList"></div>
    </section>

    <div class="room-scroll" data-ref="chips">
      <div class="chip-list">
      <div class="room-chip active" data-action="filter" data-filter="all">All <span class="chip-count" data-ref="chipTotal">0</span></div>
      <div class="room-chip" data-action="filter" data-filter="online"><span style="width:6px;height:6px;border-radius:50%;background:var(--online);display:inline-block;"></span> Online <span class="chip-count" data-ref="chipOnline">0</span></div>
      <div class="room-chip" data-action="filter" data-filter="offline">Offline <span class="chip-count" data-ref="chipOffline">0</span></div>
      </div>
      <button type="button" class="sort-fab" data-action="sort-open" aria-label="Sort devices" title="Sort devices"><i class="fa-solid fa-arrow-up-wide-short"></i></button>
    </div>

    <div class="sort-row" data-ref="sortRow">
      <div class="sort-label-text">My Devices</div>
      <div class="sort-hint">Sorted by <b data-ref="sortLabel">Rank</b></div>
    </div>

    <div class="device-grid layout-grid" data-ref="deviceGrid"></div>

    <div class="sort-row" data-ref="roomsSortRow" style="display:none;">
      <div class="sort-label-text">Rooms</div>
      <button type="button" class="add-room-btn" data-action="room-create-open"><i class="fa-solid fa-plus" style="font-size:0.65rem;"></i> Add Room</button>
    </div>

    <div class="sort-row" data-ref="roomDetailRow" style="display:none;">
      <div style="display:flex;align-items:center;gap:10px;">
        <button type="button" class="add-room-btn" data-action="rooms-back" style="color:var(--text-primary);"><i class="fa-solid fa-chevron-left" style="font-size:0.65rem;"></i> Rooms</button>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <button type="button" class="sort-pill" data-action="room-add-device-open" style="color:var(--active-blue);"><i class="fa-solid fa-plus" style="font-size:0.65rem;"></i> Add Device</button>
        <button type="button" class="sort-pill" data-action="sort-open"><i class="fa-solid fa-arrow-up-wide-short" style="font-size:0.65rem;"></i><span data-ref="roomSortLabel">Rank</span></button>
      </div>
    </div>

    <div class="device-grid layout-grid" data-ref="roomGrid" style="display:none;padding:4px 24px;"></div>
    <div class="rooms-view" data-ref="roomsList"></div>
    <div style="height:140px;flex-shrink:0;"></div>
  </div>

  <div class="nav-fade"></div>
  <div class="bottom-nav" data-ref="nav">
    <div class="sb-brand" aria-hidden="true">
      <span class="logo-mark"><img src="${ASSETS.logo512}" alt=""></span>
      <span class="sb-name">AADA<b>connect</b></span>
    </div>
    <button type="button" class="nav-item active" data-action="nav-home" data-nav="home">
      <div class="nav-icon"><svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg></div><span>Home</span>
    </button>
    <button type="button" class="nav-item" data-action="nav-search" data-nav="search">
      <div class="nav-icon"><svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg></div><span>Search</span>
    </button>
    <button type="button" class="nav-item" data-action="nav-add" data-ref="navAdd">
      <div class="nav-icon nav-add-ico"><svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg></div><span>Add</span>
    </button>
    <button type="button" class="nav-item" data-action="nav-rooms" data-nav="rooms">
      <div class="nav-icon"><i class="fa-solid fa-door-open" style="font-size:20px;"></i></div><span>Rooms</span>
    </button>
    <button type="button" class="nav-item" data-action="nav-more" data-nav="more">
      <div class="nav-icon"><svg viewBox="0 0 24 24"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg></div><span>More</span>
    </button>
    <div class="sb-foot" aria-hidden="true">
      <div class="sb-conn" data-ref="sbConn"><i></i><span data-ref="sbConnText">Disconnected</span></div>
      <div class="sb-user" data-ref="sbUser"></div>
    </div>
  </div>
</div>

<div class="overlay" data-role="overlay"></div>
<div class="profile-overlay" data-ref="profileOverlay" data-action="profile-close"></div>

${sheet('settings', 'Settings', 'sheet-close', 'fa-chevron-left', `
  <div class="sheet-cat">Control</div>
  <div class="sheet-group">
    <div class="sheet-item" data-action="refresh">
      <div class="item-icon ic-blue"><i class="fa-solid fa-rotate-right"></i></div>
      <div class="item-body"><div class="item-title">Refresh Devices</div><div class="item-sub">Ping all devices for latest status</div></div>
      
    </div>
    <div class="sheet-item no-pointer">
      <div class="item-icon ic-orange"><i class="fa-solid fa-bolt"></i></div>
      <div class="item-body"><div class="item-title">Quick Control <span class="info-badge" data-tip="qcTooltip">i</span></div><div class="item-sub">Toggle power directly from the card</div></div>
      ${toggle('quickToggle')}
    </div>
    <div id="qcTooltip">💡 Enable to show a power toggle on each device card</div>
  </div>

  <div class="sheet-cat">Appearance</div>
  <div class="sheet-group">
    <div class="theme-block">
      <div class="theme-head">
        <div class="item-icon ic-indigo"><i class="fa-solid fa-circle-half-stroke"></i></div>
        <div class="item-body"><div class="item-title">Theme</div><div class="item-sub">Light, Mid or true Dark</div></div>
      </div>
      <div class="theme-tiles" role="radiogroup" aria-label="Theme">
        <button type="button" class="theme-tile" data-action="theme-mode" data-mode="light" role="radio" aria-checked="false"><span class="tt-prev"></span><span class="tt-name">Light</span></button>
        <button type="button" class="theme-tile" data-action="theme-mode" data-mode="mid" role="radio" aria-checked="false"><span class="tt-prev"></span><span class="tt-name">Mid</span></button>
        <button type="button" class="theme-tile" data-action="theme-mode" data-mode="dark" role="radio" aria-checked="false"><span class="tt-prev"></span><span class="tt-name">Dark</span></button>
      </div>
    </div>
    <div class="sheet-item no-pointer">
      <div class="item-icon ic-teal"><i class="fa-solid fa-droplet"></i></div>
      <div class="item-body"><div class="item-title">Background Blur</div><div class="item-sub">Soften the screen behind dialogs</div></div>
      ${toggle('blurToggle')}
    </div>
    <div class="sheet-item" data-action="layout-open">
      <div class="item-icon ic-purple"><i class="fa-solid fa-table-cells-large"></i></div>
      <div class="item-body"><div class="item-title">Device Layout</div><div class="item-sub" data-ref="layoutSub">Grid — 2-column tiles</div></div>
      <i class="fa-solid fa-chevron-right item-chevron"></i>
    </div>
    <div class="sheet-item" data-action="haptics-open">
      <div class="item-icon ic-pink"><i class="fa-solid fa-hand-pointer"></i></div>
      <div class="item-body"><div class="item-title">Haptic Feedback</div><div class="item-sub">Vibration strength and where it plays</div></div>
      <i class="fa-solid fa-chevron-right item-chevron"></i>
    </div>
  </div>

  <div class="sheet-cat">Services</div>
  <div class="sheet-group">
    <div class="sheet-item" data-wx="open-services">
      <div class="item-icon ic-green"><i class="fa-solid fa-puzzle-piece"></i></div>
      <div class="item-body"><div class="item-title">Additional Services</div><div class="item-sub" data-ref="wxSettingsSub">Weather and more</div></div>
      <i class="fa-solid fa-chevron-right item-chevron"></i>
    </div>
    <div class="sheet-item no-pointer">
      <div class="item-icon ic-sky"><i class="fa-solid fa-cloud-sun"></i></div>
      <div class="item-body"><div class="item-title">Weather on account button</div><div class="item-sub">Sun, clouds and rain on your profile icon</div></div>
      ${toggle('wxIdentToggle')}
    </div>
  </div>

  <div class="sheet-cat">Help &amp; updates</div>
  <div class="sheet-group">
    <div class="sheet-item" data-action="manual">
      <div class="item-icon ic-indigo"><i class="fa-solid fa-book-open"></i></div>
      <div class="item-body"><div class="item-title">User Manual</div><div class="item-sub">Guide, tips and how-tos</div></div>
      <i class="fa-solid fa-chevron-right item-chevron"></i>
    </div>
    <div class="sheet-item" data-action="update-action" data-ref="updateRow">
      <div class="item-icon ic-green" data-ref="updateIcon"><i class="fa-solid fa-cloud-arrow-down"></i></div>
      <div class="item-body"><div class="item-title" data-ref="updateTitle">Check for Updates</div><div class="item-sub" data-ref="updateSub"></div></div>
    </div>
  </div>

  <div class="sheet-cat">Account</div>
  <div class="sheet-group">
    <div class="sheet-item no-pointer">
      <div class="item-icon ic-gray"><i class="fa-solid fa-user-shield"></i></div>
      <div class="item-body"><div class="item-title">Remember Me <span class="info-badge" data-tip="rmTooltip">i</span></div><div class="item-sub">Stay signed in on this device</div></div>
      ${toggle('rememberToggle')}
    </div>
    <div id="rmTooltip">🔐 Skip the login screen and jump straight in next time</div>
    <div class="sheet-item" data-action="logout">
      <div class="item-icon danger"><i class="fa-solid fa-right-from-bracket"></i></div>
      <div class="item-body"><div class="item-title danger">Logout</div><div class="item-sub">Sign out of your account</div></div>
    </div>
  </div>
`)}

${sheet('haptics', 'Haptic Feedback', 'sheet-back-settings', 'fa-chevron-left', `
  <div class="haptic-row"><label><input type="checkbox" data-ref="hapController"><span>Controller on/off button</span></label></div>
  <div class="haptic-row"><label><input type="checkbox" data-ref="hapAll"><span>All buttons</span></label></div>
  <div class="intensity-wrap">
    <div class="intensity-title">Intensity</div>
    <div class="hdial" data-ref="hapDial" role="slider" tabindex="0" aria-label="Vibration intensity"
         aria-valuemin="10" aria-valuemax="200" aria-valuenow="50" aria-valuetext="50 milliseconds">
      <canvas aria-hidden="true"></canvas><div class="hd-value" aria-hidden="true">50</div>
    </div>
    <div class="hd-hint">Swipe the dial · vibration length in milliseconds</div>
  </div>
`)}

${sheet('services', 'Additional Services', 'sheet-back-settings', 'fa-chevron-left', `
  ${hint('Connect extra services to your dashboard.')}
  <div class="sheet-group">
    <div class="sheet-item" data-wx="open-weather">
      <div class="item-icon ic-sky"><i class="fa-solid fa-cloud-sun"></i></div>
      <div class="item-body"><div class="item-title">Weather</div><div class="item-sub" data-ref="wxSvcSub">Not set up</div></div>
      <i class="fa-solid fa-chevron-right item-chevron"></i>
    </div>
  </div>
`)}

${sheet('weather', 'Weather', 'wx:open-services', 'fa-chevron-left', `
  <div class="sheet-cat" style="margin-top:0">Weather service</div>
  <div class="wx-provs" data-ref="wxProviders" role="radiogroup" aria-label="Weather service"></div>
  <div class="sheet-cat">Locations</div>
  <div class="wx-places" data-ref="wxPlaces"></div>
  <button type="button" class="wx-add" data-wx="add-place"><i class="fa-solid fa-plus"></i> Add location</button>
  <div class="wx-note">Saved locations work with every service — switch any time without re-entering them.</div>
`)}

${sheet('weatherPlace', 'Add Location', 'wx:open-weather', 'fa-chevron-left', `
  <div data-ref="wxFind">
    <div class="wx-seg" role="tablist">
      <button type="button" class="on" data-wx="mode" data-mode="city" role="tab">City</button>
      <button type="button" data-wx="mode" data-mode="coords" role="tab">Coordinates</button>
    </div>
    <div data-ref="wxCityBox">
      <div class="p-input-row">
        <input type="search" class="p-input" data-ref="wxQuery" placeholder="Search a city or place…" maxlength="60" autocomplete="off" enterkeyhint="search">
        <button type="button" class="wx-go" data-wx="search" aria-label="Search"><i class="fa-solid fa-magnifying-glass"></i></button>
      </div>
      <div class="wx-results" data-ref="wxResults"></div>
    </div>
    <div data-ref="wxCoordBox" hidden>
      <input type="text" class="p-input" data-ref="wxCoords" placeholder="26.1445, 91.7362" inputmode="text" autocomplete="off">
      <div class="wx-note" style="margin-top:8px">Latitude, longitude in decimal degrees (south and west are negative).</div>
    </div>
    <button type="button" class="wx-locate" data-wx="locate"><i class="fa-solid fa-crosshairs"></i> Use my current location</button>
  </div>
  <div class="p-label">Label <span style="font-weight:500;opacity:.7">(optional)</span></div>
  <div class="p-input-row" style="margin-bottom:16px;">
    <input type="text" class="p-input" data-ref="wxLabel" placeholder="Home, Office, Parents…" maxlength="24" autocomplete="off">
  </div>
  <button type="button" class="p-save-btn" data-wx="save-place" data-ref="wxSave" style="width:100%;padding:13px;border-radius:var(--radius-md);font-size:0.9rem;">Save location</button>
`)}

${sheet('weatherPick', 'Weather Location', 'sheet-close', 'fa-xmark', `
  <div class="wx-places" data-ref="wxPickList"></div>
  <button type="button" class="wx-add" data-wx="add-place"><i class="fa-solid fa-plus"></i> Add location</button>
`)}

${sheet('sort', 'Sort Devices', 'sheet-close', 'fa-chevron-left', `
  ${sortOpt('rank', 'By Rank', 'Ordered by device rank number', true)}
  ${sortOpt('name', 'By Name', 'Alphabetical order')}
  ${sortOpt('status', 'By Status', 'Online devices first')}
  ${sortOpt('recent', 'Recently Added', 'Newest devices first')}
`)}

${sheet('layout', 'Device Layout', 'sheet-back-settings', 'fa-chevron-left', `
  ${layoutOpt('grid', 'fa-table-cells-large', 'Grid', '2-column equal tiles')}
  ${layoutOpt('list', 'fa-list', 'List', 'Full-width rows')}
  ${layoutOpt('bento', 'fa-border-all', 'Bento', 'First card spans full width')}
  ${layoutOpt('compact', 'fa-grip', 'Compact', '3-column dense grid')}
`)}

${sheet('createRoom', 'Create Room', 'sheet-close', 'fa-xmark', `
  <div class="p-label">Room Name</div>
  <div class="p-input-row" style="margin-bottom:10px;">
    <input type="text" class="p-input" data-ref="roomName" placeholder="e.g. Living Room" maxlength="24" autocomplete="off">
  </div>
  <div class="room-preset-scroll" data-ref="roomPresets"></div>
  <div class="p-label">Choose Icon</div>
  <div data-ref="emojiPicker" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;"></div>
  <button type="button" class="p-save-btn" data-action="room-create" style="width:100%;padding:13px;border-radius:var(--radius-md);font-size:0.9rem;">Create Room</button>
`)}

${sheet('addToRoom', 'Add Device', 'sheet-close', 'fa-xmark', `
  ${hint('Select a device to add to this room. Devices already in this room are shown as assigned.')}
  <div data-ref="addList"></div>
  <button type="button" data-action="room-add-confirm" data-ref="addConfirm" style="display:none;width:100%;padding:13px;border-radius:var(--radius-md);font-size:0.9rem;font-weight:700;background:rgba(10,132,255,0.12);border:1px solid rgba(10,132,255,0.3);color:var(--active-blue);margin-top:12px;">Confirm</button>
`, 'style="max-height:80vh;"')}

${sheet('removeScope', 'Remove Device', 'sheet-close', 'fa-xmark', `
  ${hint('Choose how many devices you\'d like to remove.')}
  <div class="sheet-item remove-scope-item" data-action="remove-current">
    <div class="item-icon danger-soft"><i class="fa-solid fa-circle-xmark"></i></div>
    <div class="item-body"><div class="item-title" data-ref="removeCurrentLabel">Current Device</div><div class="item-sub">Remove only this device</div></div>
    <i class="fa-solid fa-chevron-right item-chevron"></i>
  </div>
  <div class="sheet-item remove-scope-item" data-action="remove-multiple">
    <div class="item-icon danger-soft"><i class="fa-solid fa-layer-group"></i></div>
    <div class="item-body"><div class="item-title">Multiple Devices</div><div class="item-sub">Pick several devices to remove</div></div>
    <i class="fa-solid fa-chevron-right item-chevron"></i>
  </div>
`)}

${sheet('removeMulti', 'Select Devices', 'sheet-close', 'fa-xmark', `
  ${hint('Select the devices you want to remove.')}
  <div data-ref="removeList"></div>
  <button type="button" data-action="remove-multi-confirm" data-ref="removeConfirm" style="display:none;width:100%;padding:13px;border-radius:var(--radius-md);font-size:0.9rem;font-weight:700;background:var(--danger-dim);border:1px solid rgba(255,69,58,0.3);color:var(--danger);margin-top:12px;">Select</button>
`, 'style="max-height:80vh;"')}

<div class="device-menu-overlay" data-ref="menuOverlay" data-action="menu-close"></div>
<div class="device-menu-popover" data-ref="menuPopover" role="menu">
  <div class="device-menu-header">
    <div class="device-menu-header-name" data-ref="menuName"></div>
    <div class="device-menu-header-id" data-ref="menuId"></div>
  </div>
  <div class="device-menu-item disabled"><i class="fa-solid fa-pen"></i> Rename</div>
  <div class="device-menu-item danger" data-action="menu-remove" role="menuitem"><i class="fa-solid fa-trash-can"></i> Remove</div>
</div>`;
