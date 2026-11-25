import type { ExtensionCleanup, HostEventMap, HotkeyOptions, HotkeyRegistration, VtuberTrackingExtensionApi, VtuberTrackingExtensionModule } from './types.js';
/**
 * Base class for Vtuber-Lithing extensions.
 * Override onActivate() and optionally onDeactivate(), onSuspend() and
 * onResume(). Registered cleanups run automatically in reverse creation order.
 */
export declare abstract class VtuberTrackingExtension implements VtuberTrackingExtensionModule {
    protected api: VtuberTrackingExtensionApi;
    private readonly cleanups;
    private activated;
    activate(api: VtuberTrackingExtensionApi): Promise<ExtensionCleanup>;
    protected abstract onActivate(): void | Promise<void>;
    /** Runs when the extension stops: disabled, reloaded, language change or application exit. */
    protected onDeactivate(): void | Promise<void>;
    /** Runs when the Android app goes to the background. The host waits up to 3 s. */
    protected onSuspend(): void | Promise<void>;
    /** Runs when the Android app comes back to the foreground. */
    protected onResume(): void;
    /** Creates a sidebar panel titled with the translation of `translationKey`. Requires `controls`. */
    protected createPanel(translationKey: string): HTMLElement;
    /**
     * Subscribes to a bus event until the extension stops. Host events are
     * typed; custom events take their payload type as a parameter. Requires
     * `integration`.
     */
    protected listen<K extends keyof HostEventMap>(eventName: K, listener: (detail: HostEventMap[K]) => void): void;
    protected listen<T>(eventName: string, listener: (detail: T) => void): void;
    /**
     * Registers a system-wide hotkey for as long as the extension runs (the host
     * also releases it on deactivation). Requires `hotkeys`. Check `ok` on the
     * result: on Android it is always `unsupported`.
     */
    protected registerHotkey(accelerator: string, handler: () => void, options?: HotkeyOptions): Promise<HotkeyRegistration>;
    /** Runs `cleanup` when the extension stops. */
    protected addCleanup(cleanup: ExtensionCleanup): void;
    private deactivate;
    private runCleanups;
}
//# sourceMappingURL=VtuberTrackingExtension.d.ts.map