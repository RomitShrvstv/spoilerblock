import { ManifestV3Export } from "@crxjs/vite-plugin";

const manifest: ManifestV3Export = {
  manifest_version: 3,
  name: "SpoilerBlock",
  description: "Hide social media spoiler posts behind a cat blanket overlay.",
  version: "0.1.0",
  permissions: ["storage", "scripting"],
  optional_host_permissions: [
    "*://twitter.com/*",
    "*://*.twitter.com/*",
    "*://x.com/*",
    "*://*.x.com/*",
    "*://reddit.com/*",
    "*://*.reddit.com/*",
    "*://instagram.com/*",
    "*://*.instagram.com/*",
  ],
  action: {
    default_popup: "src/popup/popup.html",
    default_icon: {
      "16": "public/images/icons/icon-16.png",
      "32": "public/images/icons/icon-32.png",
      "48": "public/images/icons/icon-48.png",
      "128": "public/images/icons/icon-128.png",
    },
  },
  icons: {
    "16": "public/images/icons/icon-16.png",
    "32": "public/images/icons/icon-32.png",
    "48": "public/images/icons/icon-48.png",
    "128": "public/images/icons/icon-128.png",
  },
  background: {
    service_worker: "src/background/service-worker.ts",
    type: "module",
  },
  content_scripts: [
    {
      matches: ["*://twitter.com/*", "*://x.com/*", "*://*.twitter.com/*", "*://*.x.com/*"],
      js: ["src/content/twitter.ts"],
      run_at: "document_idle",
    },
    {
      matches: ["*://reddit.com/*", "*://www.reddit.com/*", "*://new.reddit.com/*", "*://old.reddit.com/*", "*://sh.reddit.com/*"],
      js: ["src/content/reddit.ts"],
      run_at: "document_idle",
    },
    {
      matches: ["*://instagram.com/*", "*://www.instagram.com/*"],
      js: ["src/content/instagram.ts"],
      run_at: "document_idle",
    },
  ],
  web_accessible_resources: [
    {
      resources: [
        "public/images/cats/cat-1.gif",
        "public/images/cats/cat-2.gif",
        "public/images/cats/cat-3.gif",
        "public/images/cats/cat-4.gif",
        "public/images/cats/cat-5.gif",
        "public/images/cats/cat-6.gif",
        "public/images/cats/sad-cat.gif",
      ],
      matches: [
        "*://twitter.com/*",
        "*://*.twitter.com/*",
        "*://x.com/*",
        "*://*.x.com/*",
        "*://reddit.com/*",
        "*://*.reddit.com/*",
        "*://instagram.com/*",
        "*://*.instagram.com/*",
      ],
    },
  ],
};

export default manifest;