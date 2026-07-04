import { t as getServerFnById } from "./__23tanstack-start-server-fn-resolver-OCsv2Bv9.js";
import { i as createServerFn, p as TSS_SERVER_FUNCTION } from "./esm-Dova13aH.js";
import * as React from "react";
import { isRedirect, useRouter } from "@tanstack/react-router";
import { z } from "zod";
//#region node_modules/@tanstack/react-start/dist/esm/useServerFn.js
function useServerFn(serverFn) {
	const router = useRouter();
	return React.useCallback(async (...args) => {
		try {
			const res = await serverFn(...args);
			if (isRedirect(res)) throw res;
			return res;
		} catch (err) {
			if (isRedirect(err)) {
				err.options._fromLocation = router.stores.location.get();
				return router.navigate(router.resolveRedirect(err).options);
			}
			throw err;
		}
	}, [router, serverFn]);
}
//#endregion
//#region node_modules/@tanstack/start-server-core/dist/esm/createSsrRpc.js
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
//#endregion
//#region src/lib/rooms.functions.ts
var createRoom = createServerFn({ method: "POST" }).validator((data) => z.object({ name: z.string().trim().min(1).max(80).default("Worksite") }).parse(data)).handler(createSsrRpc("6a56a1959ab0c01348361c8afd3f81642ccaed0e6f7386bdeffc960904161e74"));
var getRoomByCode = createServerFn({ method: "GET" }).validator((data) => z.object({ code: z.string().trim().toUpperCase() }).parse(data)).handler(createSsrRpc("46e88b5816d6c80c13744b3ad10987854d967bd7fb8fbcdc11bdc6afa8bea26b"));
var getRoomById = createServerFn({ method: "GET" }).validator((data) => z.object({ id: z.string().min(1) }).parse(data)).handler(createSsrRpc("3632f0d853e8ede250495ad32ad047e761d504e46223bf2d32ba6fd265c3fd2a"));
//#endregion
export { useServerFn as a, createSsrRpc as i, getRoomByCode as n, getRoomById as r, createRoom as t };
