/**
 * SmΔrt API Settings — restricted edition host policy.
 * Generated from the release profile; edit the profile, not the artifact.
 */
window.SMART_DOMAIN_GUARD_CONFIG = {
  enabled: true,
  allowedHosts: ["topic.earth","topic-earth.vercel.app","localhost","127.0.0.1"],
  allowedHostPatterns: ["^topic-earth[a-z0-9-]*\\.vercel\\.app$"],
  allowSubdomains: true,
  allowFileProtocol: true,
  officialUrl: "https://topic.earth/",
};

window.SMART_CDN_POLICY = {
  enabled: true,
  allowedScriptHosts: [],
};

window.DOMAIN_CONFIG = window.SMART_DOMAIN_GUARD_CONFIG;

// The developer UI does not exist in this edition (no URL flag, no session flag).
window.DOMAIN_CONFIG.showDeveloperUI = function showDeveloperUI() {
  return false;
};
