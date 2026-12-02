import { GlobalRegistrator } from "@happy-dom/global-registrator";

// Preview frames point at site routes; tests must not request a running server.
GlobalRegistrator.register({
  url: "http://localhost:3000",
  settings: { disableIframePageLoading: true },
});
