import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "me.dheynorlanda.roadready",
  appName: "RoadReady",
  webDir: "../web/dist-mobile",
  backgroundColor: "#F7F8FA",
  android: {
    allowMixedContent: false,
  },
};

export default config;
