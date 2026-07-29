// Compatibility entry point. Browser behavior lives in public/js/common.js.
(function loadCommonScript() {
  const script = document.createElement("script");
  script.src = "/public/js/common.js?v=20260730-serial-workspace-compact-v1";
  script.defer = true;
  document.head.appendChild(script);
})();
