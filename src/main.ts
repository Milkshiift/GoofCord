import module from "node:module";

import { initLocalization } from "@root/src/stores/localization/localization.main.ts";
import { app } from "electron";
import pc from "picocolors";

import { getConfig, loadConfig } from "./stores/config/config.main.ts";
import { getDisplayVersion } from "./utils.ts";

console.time(pc.green("[Timer]") + " GoofCord fully loaded in");

module.enableCompileCache();

console.log("GoofCord", getDisplayVersion());

if (!app.requestSingleInstanceLock() || process.argv.includes("--kill")) {
	console.log("You have attempted to launch a second instance, this one will be closed.");
	app.exit();
}

async function main() {
	await loadConfig();
	setFlags(); // Flags should be set as early as possible
	configureWebRtc(); // Must run before any window is created
	if (!getConfig("hardwareAcceleration")) {
		app.disableHardwareAcceleration();
		console.log(pc.red("[!]") + " Hardware acceleration is: " + app.isHardwareAccelerationEnabled());
	}
	await initLocalization();

	const loader = await import("./loader");
	await loader.load();
}

function setFlags() {
	if (process.argv.includes("--no-flags")) return;

	const enableFeatures: Set<string> = new Set([]);
	const disableFeatures = new Set([
		"MediaSessionService",
		"HardwareMediaKeyHandling", //
	]);
	const switches = new Map<string, string | null>();

	if (process.platform === "linux") {
		disableFeatures.add("Vulkan"); // Vulkan doesn't support Wayland

		const noVaapi = process.argv.includes("--no-vaapi");
		if (!noVaapi && getConfig("vaapi")) {
			console.log(pc.red("[!]") + " Enabling VA-API");
			enableFeatures.add("AcceleratedVideoDecodeLinuxGL");
			enableFeatures.add("AcceleratedVideoEncoder");
			enableFeatures.add("AcceleratedVideoDecoder");
			enableFeatures.add("AcceleratedVideoDecodeLinuxZeroCopyGL");
		} else {
			console.log(pc.red("[!]") + " Disabling VA-API");
		}
	}

	if (process.platform === "win32") {
		enableFeatures.add("Vulkan");
	}

	if (getConfig("performanceFlags")) {
		console.log(pc.red("[!]") + " Setting performance switches");
		enableFeatures.add("CanvasOopRasterization");

		switches.set("ignore-gpu-blocklist", null);
		switches.set("enable-gpu-rasterization", null);
		switches.set("enable-zero-copy", null);
		switches.set("disable-low-res-tiling", null);
		switches.set("disable-site-isolation-trials", null);
		switches.set("enable-hardware-overlays", "single-fullscreen,single-on-top,underlay");
		switches.set("enable-native-gpu-memory-buffers", null);
	}

	if (getConfig("disableGpuCompositing")) {
		switches.set("disable-gpu-compositing", null);
	}

	if (getConfig("forceDedicatedGPU")) {
		switches.set("force_high_performance_gpu", null);
	}

	if (getConfig("stereoAudio")) {
		switches.set("force-fieldtrials", "WebRTC-Audio-OpusDecodeStereoByDefault/Enabled/");
	}

	if (disableFeatures.size > 0) {
		app.commandLine.appendSwitch("disable-features", Array.from(disableFeatures).join(","));
	}

	if (enableFeatures.size > 0) {
		app.commandLine.appendSwitch("enable-features", Array.from(enableFeatures).join(","));
	}

	for (const [flag, value] of switches) {
		if (value === null) {
			app.commandLine.appendSwitch(flag);
		} else {
			app.commandLine.appendSwitch(flag, value);
		}
	}
}

function configureWebRtc() {
	app.on("web-contents-created", (_event, webContents) => {
		if (getConfig("webrtcIgnoreVpnInterfaces")) {
			webContents.setWebRTCIPHandlingPolicy("default_public_and_private_interfaces");
		}
	});
}

main().catch(console.error);
