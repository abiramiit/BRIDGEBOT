//#region \0tanstack-start-manifest:v
var tsrStartManifest = () => ({ routes: {
	__root__: {
		filePath: "E:/bridgebot-project/src/routes/__root.tsx",
		children: [
			"/",
			"/room/$roomId",
			"/supervisor/$roomId"
		],
		preloads: ["/assets/index-BXWmIAS4.js", "/assets/link-E3ZnMBde.js"],
		scripts: [{ attrs: {
			type: "module",
			async: !0,
			src: "/assets/index-BXWmIAS4.js"
		} }]
	},
	"/": {
		filePath: "E:/bridgebot-project/src/routes/index.tsx",
		children: void 0,
		preloads: ["/assets/routes-Bm1N4zeU.js", "/assets/rooms.functions-P2By92lV.js"]
	},
	"/room/$roomId": {
		filePath: "E:/bridgebot-project/src/routes/room.$roomId.tsx",
		children: void 0,
		preloads: [
			"/assets/room._roomId-lnltmARx.js",
			"/assets/useRoomChannel-BbWdEVX2.js",
			"/assets/rooms.functions-P2By92lV.js"
		]
	},
	"/supervisor/$roomId": {
		filePath: "E:/bridgebot-project/src/routes/supervisor.$roomId.tsx",
		children: void 0,
		preloads: [
			"/assets/supervisor._roomId-DcaDVP8G.js",
			"/assets/useRoomChannel-BbWdEVX2.js",
			"/assets/rooms.functions-P2By92lV.js"
		]
	}
} });
//#endregion
export { tsrStartManifest };
