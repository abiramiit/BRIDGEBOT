//#region \0%23tanstack-start-server-fn-resolver
var manifest = {
	"3632f0d853e8ede250495ad32ad047e761d504e46223bf2d32ba6fd265c3fd2a": {
		functionName: "getRoomById_createServerFn_handler",
		importer: () => import("./rooms.functions-WcIA2RCd.js")
	},
	"46e88b5816d6c80c13744b3ad10987854d967bd7fb8fbcdc11bdc6afa8bea26b": {
		functionName: "getRoomByCode_createServerFn_handler",
		importer: () => import("./rooms.functions-WcIA2RCd.js")
	},
	"6a56a1959ab0c01348361c8afd3f81642ccaed0e6f7386bdeffc960904161e74": {
		functionName: "createRoom_createServerFn_handler",
		importer: () => import("./rooms.functions-WcIA2RCd.js")
	},
	"f7df26b6184a321f9951aa66dd7fb0d1266cd812525ad6a79d322324ab4352f6": {
		functionName: "translateAndBroadcast_createServerFn_handler",
		importer: () => import("./translation.functions-f3r1xNLe.js")
	}
};
async function getServerFnById(id, access) {
	const serverFnInfo = manifest[id];
	if (!serverFnInfo) throw new Error("Server function info not found for " + id);
	const fnModule = serverFnInfo.module ?? await serverFnInfo.importer();
	if (!fnModule) throw new Error("Server function module not resolved for " + id);
	const action = fnModule[serverFnInfo.functionName];
	if (!action) throw new Error("Server function module export not resolved for serverFn ID: " + id);
	return action;
}
//#endregion
export { getServerFnById as t };
