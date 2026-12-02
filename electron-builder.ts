import { execSync } from "node:child_process";

import { Arch, Configuration, Platform } from "electron-builder";

const files = ["!*", "!node_modules/**/*", "ts-out", "package.json", "LICENSE"];

export const config: Configuration = {
	artifactName: "${productName}-${version}-${os}-${arch}.${ext}",
	// v27's NSIS 3.13 bundle is run through makensis.cmd, whose argument escaping
	// (cross-spawn doubles inner quotes) breaks -X commands. The legacy bundle
	// invokes makensis.exe directly, avoiding cmd.exe until this is fixed upstream.
	toolsets: {
		nsis: "0.0.0",
	},
	publish: [{ provider: "github", publishAutoUpdate: false }],
	nsis: {
		include: "build/installer.nsh",
		artifactName: "${productName} Setup ${arch}.${ext}",
	},
	appId: "io.github.milkshiift.GoofCord",
	productName: "GoofCord",
	fileOptions: {
		files: files,
		extraResources: [
			{
				from: "node_modules/patchcord/dist/patchcord-${os}-${arch}",
				to: "patchcord",
				filter: ["**/*"],
			},
			{
				from: "node_modules/goofbind/dist/goofbind-${os}-${arch}",
				to: "goofbind",
				filter: ["**/*"],
			},
			{
				from: "node_modules/goofbind/dist/goofbind-${os}-${arch}.exe",
				to: "goofbind.exe",
				filter: ["**/*"],
			},
		],
	},
	linux: {
		icon: "assets/gf_icon.icns",
		category: "Network",
		maintainer: "MilkShift",
		target: [
			{
				target: "AppImage",
				arch: ["x64", "arm64"],
			},
		],
		desktop: {
			entry: {
				Name: "GoofCord",
				GenericName: "Internet Messenger",
				Type: "Application",
				Categories: "Network;InstantMessaging;Chat;",
				Keywords: "discord;goofcord;",
			},
		},
	},
	win: {
		icon: "assets/gf_icon.ico",
		verifyUpdateCodeSignature: false,
		target: [
			{
				target: "NSIS",
				arch: ["x64", "arm64"],
			},
		],
	},
	mac: {
		sign: {
			identity: null,
			entitlements: "build/entitlements.mac.plist",
			entitlementsInherit: "build/entitlements.mac.plist",
		},
		category: "public.app-category.social-networking",
		target: [
			{
				target: "dmg",
				arch: ["x64", "arm64"],
			},
		],
		icon: "assets/gf_icon.icns",
		darkModeSupport: true,
		extendInfo: {
			NSMicrophoneUsageDescription: "This app needs access to the microphone",
			NSCameraUsageDescription: "This app needs access to the camera",
			"com.apple.security.device.audio-input": true,
			"com.apple.security.device.camera": true,
		},
	},
	electronFuses: {
		runAsNode: false,
		onlyLoadAppFromAsar: true,
	},
	electronLanguages: ["en-US"],
	beforePack: async (context) => {
		const output = execSync(`bun run build --skipTypecheck`, {
			encoding: "utf-8",
		});
		console.log(output);
	},
};

export default config;
