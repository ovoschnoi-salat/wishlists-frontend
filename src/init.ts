import {
  setDebug,
  backButton,
  initData,
  init as initSDK,
  miniApp,
  emitEvent,
  retrieveLaunchParams,
  ThemeParams,
  mockTelegramEnv,
  themeParams,
  viewport,
  swipeBehavior,
  retrieveRawInitData,
} from '@tma.js/sdk-react';
import {client} from "@/backend-client/client.gen.ts";

/**
 * Initializes the application and configures its dependencies.
 */
export async function init(options: {
  debug: boolean;
  eruda: boolean;
  mockForMacOS: boolean;
}): Promise<void> {
  // Set @tma.js/sdk-react debug mode and initialize it.
  setDebug(options.debug);
  initSDK();

  // Add Eruda if needed.
  if (options.eruda) {
    void import('eruda').then(({default: eruda}) => {
      eruda.init();
      eruda.position({x: window.innerWidth - 50, y: 0});
    });
  }


  // Telegram for macOS has a ton of bugs, including cases, when the client doesn't
  // even response to the "web_app_request_theme" method. It also generates an incorrect
  // event for the "web_app_request_safe_area" method.
  if (options.mockForMacOS) {
    let firstThemeSent = false;
    mockTelegramEnv({
      onEvent(event, next) {
        if (event.name === 'web_app_request_theme') {
          let tp: ThemeParams = {};
          if (firstThemeSent) {
            tp = themeParams.state();
          } else {
            firstThemeSent = true;
            tp ||= retrieveLaunchParams().tgWebAppThemeParams;
          }
          return emitEvent('theme_changed', {theme_params: tp});
        }

        if (event.name === 'web_app_request_safe_area') {
          return emitEvent('safe_area_changed', {left: 0, top: 0, right: 0, bottom: 0});
        }

        next();
      },
    });
  }


  // Mount all components used in the project.
  backButton.mount.ifAvailable();
  initData.restore();

  if (miniApp.mount.isAvailable()) {
    miniApp.mount();
    themeParams.mount();
    themeParams.bindCssVars();
  }

  if (viewport.mount.isAvailable()) {
    viewport.mount().then(async () => {
      viewport.bindCssVars();
      if (!["macos", "tdesktop"].includes(retrieveLaunchParams().tgWebAppPlatform)) {
        await viewport.requestFullscreen();
      }
    });
  }

  if (swipeBehavior.mount.isAvailable()) {
    swipeBehavior.mount();
    swipeBehavior.disableVertical();
  }

  let initDataRaw = retrieveRawInitData()

  if (import.meta.env.DEV && import.meta.env.VITE_INIT_DATA) {
    initDataRaw = import.meta.env.VITE_INIT_DATA
  }

  client.setConfig({
    auth: `tma ${initDataRaw ?? ''}`,
    baseUrl: import.meta.env.VITE_BACKEND_API_ADDR,
  });
}