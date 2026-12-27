pub mod commands;
pub mod database;

use commands::DbState;
use serde::Serialize;
use std::sync::Mutex;
use tauri::Manager;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PingResponse {
    message: String,
    platform: String,
    app_data_dir: String,
}

#[tauri::command]
fn ping(app: tauri::AppHandle, caller: String) -> Result<PingResponse, String> {
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|err| err.to_string())?
        .display()
        .to_string();

    Ok(PingResponse {
        message: format!("Pong from Rust! Heard loud and clear, {caller}."),
        platform: std::env::consts::OS.to_string(),
        app_data_dir,
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_dir = app.path().app_data_dir()?;
            let db_path = app_dir.join("minto.db");
            let conn = database::init_db(&db_path)
                .map_err(|err| std::io::Error::new(std::io::ErrorKind::Other, err))?;
            app.manage(DbState(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            ping,
            commands::get_bootstrap_data,
            commands::add_expense,
            commands::delete_expense,
            commands::get_analytics,
            commands::create_category,
            commands::delete_category,
            commands::update_setting,
            commands::export_data,
            commands::import_data,
            commands::clear_all_data,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Minto application");
}
