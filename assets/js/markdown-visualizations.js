(() => {
  const copyRequests = new Map([
    ["copy-profile-yaml", ["jupyterhub-multitenant-ml-development-figure-10", /^spec:\n/, "copy-profile-result"]],
    ["copy-serving-command", ["kserve-envoy-gateway-inference-routing-figure-17", /^kubectl (?:describe|get) [a-z0-9 ,\-]+$/, "copy-serving-result"]],
  ]);
  for (const frame of document.querySelectorAll("iframe.markdown-visualization")) {
    let activePort = null;
    const ports = new Set();
    let width = frame.clientWidth;
    const connect = () => {
      if (activePort || !frame.contentWindow) return;
      const channel = new MessageChannel();
      const port = channel.port1;
      ports.add(port);
      port.onmessage = ({ data }) => {
        if (!data || typeof data !== "object") return;
        if (!activePort) {
          activePort = port;
          for (const other of ports) if (other !== port) other.close();
          ports.clear();
        }
        if (port !== activePort) return;
        const copy = copyRequests.get(data.type);
        if (data.type === "height") {
          if (typeof data.height !== "number" || !Number.isFinite(data.height)
            || data.height < 0 || data.height > 10000) return;
          const height = `${Math.max(1, Math.ceil(data.height))}px`;
          if (frame.style.height !== height) frame.style.height = height;
        } else if (data.type === "widget-state-write" && Number.isSafeInteger(data.id) && data.id > 0) {
          // Embedded controls are local display state; no wiki or learning data is written.
          port.postMessage({ type: "widget-state-result", id: data.id, ok: false });
        } else if (data.type === "scroll-to" && Number.isFinite(data.top) && data.top >= 0
          && navigator.userActivation?.isActive) {
          window.scrollTo({ top: Math.ceil(window.scrollY + frame.getBoundingClientRect().top + data.top) });
        } else if (copy && frame.dataset.visualizationId === copy[0]
          && navigator.userActivation?.isActive && typeof data.text === "string"
          && data.text.length < 4096 && copy[1].test(data.text)) {
          const result = ok => port.postMessage({ type: copy[2], ok });
          if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(data.text).then(() => result(true), () => result(false));
          } else {
            result(false);
          }
        } else if (data.type === "chapter-chart-download"
          && /^kubernetes-ml-platform-design-chapter-(6-figure-(27|54)|7-figure-23)$/.test(frame.dataset.visualizationId ?? "")
          && navigator.userActivation?.isActive && typeof data.png === "string" && data.png.length < 2000000
          && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(data.png)) {
          const bytes = Uint8Array.from(atob(data.png.slice("data:image/png;base64,".length)), byte => byte.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = `${frame.dataset.visualizationId}.png`;
          anchor.hidden = true;
          document.body.append(anchor);
          anchor.click();
          anchor.remove();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        } else if (data.type === "open-external" && typeof data.href === "string"
          && navigator.userActivation?.isActive) {
          try {
            const url = new URL(data.href);
            if (url.protocol === "https:") window.open(url.href, "_blank", "noopener,noreferrer");
          } catch { /* Ignore invalid destinations. */ }
        }
      };
      port.start();
      frame.contentWindow.postMessage({ type: "codex-visualization-initialize" }, "*", [channel.port2]);
    };
    // Connect on load, and also handle a nearby lazy frame that finished before this deferred script.
    frame.addEventListener("load", connect);
    const srcdoc = frame.dataset?.visualizationSrcdoc;
    if (srcdoc) {
      // A sandboxed srcdoc has an opaque origin. Pass local script bytes as data URLs so
      // the widget can load them in its original order without fetching from its own origin.
      const vendors = globalThis.jwikiVisualizationVendors;
      frame.srcdoc = srcdoc.replace(/jwiki-visualization-vendor:(lucide|floating-ui-core|floating-ui-dom)\b/g,
        (_, id) => vendors?.[id] ?? "data:application/javascript,");
    }
    connect();
    new ResizeObserver(() => {
      if (frame.clientWidth !== width) {
        width = frame.clientWidth;
        activePort?.postMessage({ type: "measure" });
      }
    }).observe(frame);
  }
})();
