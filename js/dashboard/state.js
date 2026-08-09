  // ── Global State ──
  let mqttClient=null, devices=[], currentUser=null;
  let deviceOnlineStatus={}, deviceTimeouts={}, deviceListTimeout=null, renderTimeout=null;
  let flipTokenSeq=0;
  let deviceListReceived=false;
  let devicePowerToggleTimeouts={};
  let currentSortBy=localStorage.getItem('sortBy')||'rank';
  let currentFilter='all', searchQuery='';
  let devicePowerStatus={}, currentDetailDeviceId=null;
  let rmvDeviceListVersion=0; // learned from the rmvdevice topic, incremented on each publish

