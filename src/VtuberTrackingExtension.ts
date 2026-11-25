import type { ExtensionCleanup, HostEventMap, HotkeyOptions, HotkeyRegistration, VtuberTrackingExtensionApi, VtuberTrackingExtensionModule } from './types.js';

/**
 * Base class for Vtuber-Lithing extensions.
 * Override onActivate() and optionally onDeactivate(), onSuspend() and
 * onResume(). Registered cleanups run automatically in reverse creation order.
 */
export abstract class VtuberTrackingExtension implements VtuberTrackingExtensionModule {
  protected api!: VtuberTrackingExtensionApi;
  private readonly cleanups: ExtensionCleanup[] = [];
  private activated = false;

  public async activate(api: VtuberTrackingExtensionApi): Promise<ExtensionCleanup> {
    if (this.activated) {
      throw new Error('This extension instance is already active.');
    }

    this.api = api;
    this.activated = true;
    this.cleanups.push(api.app.onSuspend(() => this.onSuspend()));
    this.cleanups.push(api.app.onResume(() => this.onResume()));
    try {
      await this.onActivate();
    } catch (error) {
      // onDeactivate() is not called for a start that never finished; the cleanups registered so far are.
      this.activated = false;
      await this.runCleanups();
      throw error;
    }

    return async (): Promise<void> => {
      await this.deactivate();
    };
  }

  protected abstract onActivate(): void | Promise<void>;

  /** Runs when the extension stops: disabled, reloaded, language change or application exit. */
  protected onDeactivate(): void | Promise<void> {
  }

  /** Runs when the Android app goes to the background. The host waits up to 3 s. */
  protected onSuspend(): void | Promise<void> {
  }

  /** Runs when the Android app comes back to the foreground. */
  protected onResume(): void {
  }

  /** Creates a sidebar panel titled with the translation of `translationKey`. Requires `controls`. */
  protected createPanel(translationKey: string): HTMLElement {
    return this.api.ui.createPanel(this.api.i18n.t(translationKey));
  }

  /**
   * Subscribes to a bus event until the extension stops. Host events are
   * typed; custom events take their payload type as a parameter. Requires
   * `integration`.
   */
  protected listen<K extends keyof HostEventMap>(eventName: K, listener: (detail: HostEventMap[K]) => void): void;
  protected listen<T>(eventName: string, listener: (detail: T) => void): void;
  protected listen<T>(eventName: string, listener: (detail: T) => void): void {
    this.cleanups.push(this.api.events.on<T>(eventName, listener));
  }

  /**
   * Registers a system-wide hotkey for as long as the extension runs (the host
   * also releases it on deactivation). Requires `hotkeys`. Check `ok` on the
   * result: on Android it is always `unsupported`.
   */
  protected async registerHotkey(accelerator: string, handler: () => void, options?: HotkeyOptions): Promise<HotkeyRegistration> {
    const registration = await this.api.hotkeys.register(accelerator, handler, options);
    if (registration.ok) this.cleanups.push(() => registration.unregister());
    return registration;
  }

  /** Runs `cleanup` when the extension stops. */
  protected addCleanup(cleanup: ExtensionCleanup): void {
    this.cleanups.push(cleanup);
  }

  private async deactivate(): Promise<void> {
    if (!this.activated) {
      return;
    }

    this.activated = false;
    try {
      await this.onDeactivate();
    } finally {
      await this.runCleanups();
    }
  }

  private async runCleanups(): Promise<void> {
    for (const cleanup of this.cleanups.splice(0).reverse()) {
      try {
        await cleanup();
      } catch (error) {
        console.error('[Vtuber-Lithing SDK] Cleanup failed', error);
      }
    }
  }
}
