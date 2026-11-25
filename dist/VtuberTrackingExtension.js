/**
 * Base class for Vtuber-Lithing extensions.
 * Override onActivate() and optionally onDeactivate(), onSuspend() and
 * onResume(). Registered cleanups run automatically in reverse creation order.
 */
export class VtuberTrackingExtension {
    api;
    cleanups = [];
    activated = false;
    async activate(api) {
        if (this.activated) {
            throw new Error('This extension instance is already active.');
        }
        this.api = api;
        this.activated = true;
        this.cleanups.push(api.app.onSuspend(() => this.onSuspend()));
        this.cleanups.push(api.app.onResume(() => this.onResume()));
        try {
            await this.onActivate();
        }
        catch (error) {
            // onDeactivate() is not called for a start that never finished; the cleanups registered so far are.
            this.activated = false;
            await this.runCleanups();
            throw error;
        }
        return async () => {
            await this.deactivate();
        };
    }
    /** Runs when the extension stops: disabled, reloaded, language change or application exit. */
    onDeactivate() {
    }
    /** Runs when the Android app goes to the background. The host waits up to 3 s. */
    onSuspend() {
    }
    /** Runs when the Android app comes back to the foreground. */
    onResume() {
    }
    /** Creates a sidebar panel titled with the translation of `translationKey`. Requires `controls`. */
    createPanel(translationKey) {
        return this.api.ui.createPanel(this.api.i18n.t(translationKey));
    }
    listen(eventName, listener) {
        this.cleanups.push(this.api.events.on(eventName, listener));
    }
    /**
     * Registers a system-wide hotkey for as long as the extension runs (the host
     * also releases it on deactivation). Requires `hotkeys`. Check `ok` on the
     * result: on Android it is always `unsupported`.
     */
    async registerHotkey(accelerator, handler, options) {
        const registration = await this.api.hotkeys.register(accelerator, handler, options);
        if (registration.ok)
            this.cleanups.push(() => registration.unregister());
        return registration;
    }
    /** Runs `cleanup` when the extension stops. */
    addCleanup(cleanup) {
        this.cleanups.push(cleanup);
    }
    async deactivate() {
        if (!this.activated) {
            return;
        }
        this.activated = false;
        try {
            await this.onDeactivate();
        }
        finally {
            await this.runCleanups();
        }
    }
    async runCleanups() {
        for (const cleanup of this.cleanups.splice(0).reverse()) {
            try {
                await cleanup();
            }
            catch (error) {
                console.error('[Vtuber-Lithing SDK] Cleanup failed', error);
            }
        }
    }
}
//# sourceMappingURL=VtuberTrackingExtension.js.map