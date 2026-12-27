use crate::database::{
    self, AnalyticsData, AppSettings, BootstrapData, Category, ExpenseWithCategory, ImportSummary,
    NewExpenseInput,
};
use rusqlite::Connection;
use std::sync::Mutex;
use tauri::State;

pub struct DbState(pub Mutex<Connection>);

#[tauri::command]
pub fn get_bootstrap_data(state: State<'_, DbState>) -> Result<BootstrapData, String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::query_bootstrap(&conn)
}

#[tauri::command]
pub fn add_expense(
    state: State<'_, DbState>,
    input: NewExpenseInput,
) -> Result<ExpenseWithCategory, String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::insert_expense(&conn, input)
}

#[tauri::command]
pub fn delete_expense(state: State<'_, DbState>, id: i64) -> Result<(), String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::remove_expense(&conn, id)
}

#[tauri::command]
pub fn get_analytics(state: State<'_, DbState>, period: String) -> Result<AnalyticsData, String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::query_analytics(&conn, &period)
}

#[tauri::command]
pub fn create_category(
    state: State<'_, DbState>,
    name: String,
    icon: String,
    color: String,
) -> Result<Category, String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::insert_category(&conn, &name, &icon, &color)
}

#[tauri::command]
pub fn delete_category(state: State<'_, DbState>, id: i64) -> Result<(), String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::remove_category(&conn, id)
}

#[tauri::command]
pub fn update_setting(
    state: State<'_, DbState>,
    key: String,
    value: String,
) -> Result<AppSettings, String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::set_setting(&conn, &key, &value)
}

#[tauri::command]
pub fn export_data(state: State<'_, DbState>) -> Result<String, String> {
    let conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::export_backup(&conn)
}

#[tauri::command]
pub fn import_data(state: State<'_, DbState>, json_payload: String) -> Result<ImportSummary, String> {
    let mut conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::import_backup(&mut conn, &json_payload)
}

#[tauri::command]
pub fn clear_all_data(state: State<'_, DbState>) -> Result<(), String> {
    let mut conn = state
        .0
        .lock()
        .map_err(|_| "Database lock poisoned".to_string())?;
    database::reset_all_data(&mut conn)
}
