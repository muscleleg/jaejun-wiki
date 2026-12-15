(() => {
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
    connect();
    new ResizeObserver(() => {
      if (frame.clientWidth !== width) {
        width = frame.clientWidth;
        activePort?.postMessage({ type: "measure" });
      }
    }).observe(frame);
  }
})();
