import { Alert } from "react-native";

import { loadJson, saveJson, storageKeys } from "@/utils/storage";

const originalDev = __DEV__;
const originalKey = process.env.EXPO_PUBLIC_IC_KEY;
process.env.EXPO_PUBLIC_IC_KEY = "test-key";
const { crashReport, offerCrashReport, pingDaily } =
	jest.requireActual<typeof import("./indiecrumb")>("./indiecrumb");

afterEach(() => {
	Object.assign(globalThis, { __DEV__: originalDev });
	jest.restoreAllMocks();
});

afterAll(() => {
	if (originalKey === undefined) delete process.env.EXPO_PUBLIC_IC_KEY;
	else process.env.EXPO_PUBLIC_IC_KEY = originalKey;
});

test.each(["dismiss", "decline", "accepted", "rejected", "offline"] as const)(
	"keeps the saved crash until the prompt is answered, then handles %s",
	async (result) => {
		Object.assign(globalThis, { __DEV__: false });
		const key = storageKeys.indieCrumb;
		const crash = crashReport(new Error("test crash"));
		await saveJson(key, { crash });
		const fetch = jest.spyOn(globalThis, "fetch");
		if (result === "offline") fetch.mockRejectedValue(new Error("offline"));
		else fetch.mockResolvedValue(new Response(null, { status: result === "accepted" ? 202 : 503 }));
		const answer = new Promise<() => void>((resolve) => {
			jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons, options) => {
				resolve(() => {
					if (result === "dismiss") options?.onDismiss?.();
					else buttons?.[result === "decline" ? 0 : 1]?.onPress?.();
				});
			});
		});

		const offered = offerCrashReport();
		const respond = await answer;
		expect(await loadJson(key, {})).toEqual({ crash });
		expect(fetch).not.toHaveBeenCalled();
		respond();
		await offered;
		expect(await loadJson(key, {})).toEqual(
			result === "rejected" || result === "offline" ? { crash } : {},
		);
	},
);

test("development builds skip both live requests", async () => {
	Object.assign(globalThis, { __DEV__: true });
	const crash = crashReport(new Error("test crash"));
	await saveJson(storageKeys.indieCrumb, { crash, countsOn: true });
	const fetch = jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
	const alert = jest.spyOn(Alert, "alert").mockImplementation((_title, _message, _buttons, options) => {
		options?.onDismiss?.();
	});

	await offerCrashReport();
	await pingDaily();

	expect(alert).not.toHaveBeenCalled();
	expect(fetch).not.toHaveBeenCalled();
	expect(await loadJson(storageKeys.indieCrumb, {})).toEqual({ crash, countsOn: true });
});
