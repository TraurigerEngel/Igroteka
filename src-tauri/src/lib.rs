mod storage;
static START_ERROR: std::sync::OnceLock<String> = std::sync::OnceLock::new();
mod posters;
#[tauri::command]
fn poster_get(key:String)->Result<Value,String>{posters::get(key)}
#[tauri::command]
fn poster_set(key:String,data_url:String)->Result<Value,String>{posters::set(key,data_url)}
#[tauri::command]
fn poster_remove(key:String)->Result<Value,String>{posters::remove(key)}

static STARTUP_SHOWN: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

static CLOAKED: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

#[tauri::command]
fn reveal_library(window: WebviewWindow) {
    #[cfg(windows)]
    if CLOAKED.swap(false, std::sync::atomic::Ordering::AcqRel) {
        if cloak(&window, false) {
            // Some systems reject activation while cloaked.
            if !window.is_focused().unwrap_or(false) {
                let _ = window.set_focus();
            }
        } else {
            CLOAKED.store(true, std::sync::atomic::Ordering::Release);
        }
    }
    #[cfg(not(windows))]
    let _ = window;
}

#[tauri::command]
fn present_library(window: WebviewWindow) -> Result<bool, String> {
    stage_window(window, false)
}

#[tauri::command]
fn prepare_viewport(window: WebviewWindow) -> Result<Option<u32>, String> {
    if !stage_window(window.clone(), true)? { return Ok(None); }
    Ok(Some(window.inner_size().map(|size| size.width).unwrap_or(0)))
}

fn stage_window(window: WebviewWindow, require_cloak: bool) -> Result<bool, String> {
    use std::sync::atomic::Ordering;
    #[cfg(not(windows))]
    if require_cloak { return Ok(false); }
    if STARTUP_SHOWN.swap(true, Ordering::AcqRel) { return Ok(false); }
    #[cfg(windows)]
    {
        let hidden = cloak(&window, true);
        if require_cloak && !hidden {
            STARTUP_SHOWN.store(false, Ordering::Release);
            return Ok(false);
        }
        CLOAKED.store(hidden, Ordering::Release);
    }
    if let Err(error) = window.show() {
        reveal_library(window);
        STARTUP_SHOWN.store(false, Ordering::Release);
        return Err(error.to_string());
    }
    if CLOAKED.load(Ordering::Acquire) {
        // Complete activation before sampling the WebView.
        if !window.is_focused().unwrap_or(false) {
            let _ = window.set_focus();
        }
        // Recovery only if WebView2 suspends frames or IPC fails.
        let rescue = window.clone();
        if std::thread::Builder::new().spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(750));
            if CLOAKED.load(Ordering::Acquire) {
                let pending = rescue.clone();
                let _ = rescue.run_on_main_thread(move || reveal_library(pending));
            }
        }).is_ok() { return Ok(true); }
        reveal_library(window.clone());
    }
    let _ = window.set_focus();
    Ok(false)
}


#[cfg(windows)]
fn cloak(window: &WebviewWindow, hidden: bool) -> bool {
    use std::ffi::c_void;
    #[link(name="dwmapi")]
    unsafe extern "system" {
        fn DwmSetWindowAttribute(hwnd:*mut c_void, attribute:u32, value:*const c_void, size:u32)->i32;
    }
    const DWMWA_CLOAK:u32=13;
    let Ok(native)=window.hwnd() else {return false;};
    let value=hidden as i32;
    unsafe { DwmSetWindowAttribute(native.0 as *mut c_void, DWMWA_CLOAK,
        (&value as *const i32).cast(), std::mem::size_of::<i32>() as u32)>=0 }
}



use serde_json::{json, Value};
use tauri::{Manager, WebviewWindow};

#[tauri::command]
fn library_state() -> Result<Value, String> {
    if let Some(message)=START_ERROR.get() { return Err(message.clone()); }
    storage::read_state()
}

#[tauri::command]
fn persist_games_state(games: String, trash: String, ui: Option<String>, reason: Option<String>) -> Result<Value, String> {
    storage::persist_games(&games, &trash, ui.as_deref(), reason.as_deref().unwrap_or("Изменено состояние Игротеки"), true)?;
    Ok(json!({"ok":true}))
}

#[tauri::command]
fn persist_games_ui(ui: String) -> Result<Value, String> {
    storage::persist_ui(&ui)?;
    Ok(json!({"ok":true}))
}

#[tauri::command]
fn window_minimize(window: WebviewWindow) -> Result<(), String> { window.minimize().map_err(|e|e.to_string()) }
#[tauri::command]
fn window_close(window: WebviewWindow) -> Result<(), String> { window.close().map_err(|e|e.to_string()) }

#[cfg(windows)]
fn configure_windows_webview(window: &WebviewWindow) {
    use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2Settings3;
    use windows::core::Interface;

    if let Err(error) = window.with_webview(|webview| unsafe {
        let Ok(webview2) = webview.controller().CoreWebView2() else { return; };
        let Ok(settings) = webview2.Settings() else { return; };
        let _ = settings.SetAreDefaultContextMenusEnabled(false);
        if let Ok(settings3) = settings.cast::<ICoreWebView2Settings3>() {
            let _ = settings3.SetAreBrowserAcceleratorKeysEnabled(false);
        }
    }) {
        eprintln!("[Igroteka] WebView2 hardening warning: {error}");
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            if let Err(error) = storage::ensure_database() {
                let _ = START_ERROR.set(error);
            }
            if let Some(window) = app.get_webview_window("main") {
                #[cfg(windows)]
                configure_windows_webview(&window);
                // Recovery only. Never hold the normal startup path on a timer.
                let rescue = window.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(12));
                    if CLOAKED.load(std::sync::atomic::Ordering::Acquire) || !STARTUP_SHOWN.load(std::sync::atomic::Ordering::Acquire) {
                        let pending = rescue.clone();
                        let _ = rescue.run_on_main_thread(move || {
                            let _ = present_library(pending.clone());
                            reveal_library(pending);
                        });
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            poster_get, poster_set, poster_remove, library_state, persist_games_state, persist_games_ui,
            window_minimize, window_close, prepare_viewport, present_library, reveal_library
        ])
        .run(tauri::generate_context!())
        .expect("error while running Igroteka Standalone");
}
