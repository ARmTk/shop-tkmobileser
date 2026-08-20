// Compatibility entry point. Browser behavior lives in public/js/common.js.
(function loadCommonScript() {
  const script = document.createElement("script");
  script.src = "/public/js/common.js?v=20260805-imac-html-30x20-v19";
  script.defer = true;
  document.head.appendChild(script);
})();
