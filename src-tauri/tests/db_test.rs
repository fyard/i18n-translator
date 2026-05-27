use i18n_translator_lib::db::init::init_db;
use i18n_translator_lib::db::provider::{create_provider, list_providers, get_provider, update_provider, delete_provider};
use i18n_translator_lib::db::product::{create_product, list_products, get_product, update_product, delete_product};
use i18n_translator_lib::db::glossary::{create_entry, get_entry, list_entries_by_product, list_entries_by_product_and_langs, update_entry, delete_entry};
use i18n_translator_lib::db::task::{create_task, get_task, update_task_status, list_tasks_by_product};
use i18n_translator_lib::db::item::{create_item, list_items_by_task, update_item_translation, mark_needs_retranslate, mark_reviewed};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, Ordering};

static TEST_COUNTER: AtomicU32 = AtomicU32::new(0);

fn unique_db_path() -> PathBuf {
    let counter = TEST_COUNTER.fetch_add(1, Ordering::SeqCst);
    PathBuf::from(format!("/tmp/i18n_test_db_{}.sqlite", counter))
}


async fn cleanup_test_db(pool: &sqlx::SqlitePool, db_path: &PathBuf) {
    pool.close().await;
    if db_path.exists() {
        std::fs::remove_file(db_path).ok();
    }
    let wal_path = db_path.with_extension("sqlite-wal");
    let shm_path = db_path.with_extension("sqlite-shm");
    std::fs::remove_file(&wal_path).ok();
    std::fs::remove_file(&shm_path).ok();
}

#[tokio::test]
async fn test_init_db_creates_tables() {
    let db_path = unique_db_path();
    let pool = init_db(&db_path).await.unwrap();

    // Insert a provider to verify the table exists
    create_provider(&pool, "prov-1", "Test Provider", "openai", "https://api.openai.com", "gpt-4")
        .await
        .unwrap();

    let providers = list_providers(&pool).await.unwrap();
    assert_eq!(providers.len(), 1);
    assert_eq!(providers[0].id, "prov-1");
    assert_eq!(providers[0].name, "Test Provider");

    cleanup_test_db(&pool, &db_path).await;
}

#[tokio::test]
async fn test_provider_crud() {
    let db_path = unique_db_path();
    let pool = init_db(&db_path).await.unwrap();

    // Create
    create_provider(&pool, "prov-a", "OpenAI", "openai", "https://api.openai.com/v1", "gpt-4o")
        .await
        .unwrap();
    create_provider(&pool, "prov-b", "Anthropic", "anthropic", "https://api.anthropic.com", "claude-3")
        .await
        .unwrap();

    // List
    let providers = list_providers(&pool).await.unwrap();
    assert_eq!(providers.len(), 2);

    // Get
    let provider = get_provider(&pool, "prov-a").await.unwrap();
    assert_eq!(provider.name, "OpenAI");
    assert_eq!(provider.format, "openai");

    // Update
    update_provider(&pool, "prov-a", "OpenAI Updated", "openai", "https://new.endpoint.com", "gpt-4o-mini")
        .await
        .unwrap();
    let updated = get_provider(&pool, "prov-a").await.unwrap();
    assert_eq!(updated.name, "OpenAI Updated");
    assert_eq!(updated.model_name, "gpt-4o-mini");

    // Delete
    delete_provider(&pool, "prov-b").await.unwrap();
    let remaining = list_providers(&pool).await.unwrap();
    assert_eq!(remaining.len(), 1);
    assert_eq!(remaining[0].id, "prov-a");

    cleanup_test_db(&pool, &db_path).await;
}

#[tokio::test]
async fn test_product_crud() {
    let db_path = unique_db_path();
    let pool = init_db(&db_path).await.unwrap();

    // Create
    create_product(&pool, "prod-1", "My App", "A great app", "[\"en\",\"zh\"]", "Be concise")
        .await
        .unwrap();
    create_product(&pool, "prod-2", "Another App", "Another great app", "[\"en\",\"ja\"]", "Be formal")
        .await
        .unwrap();

    // List
    let products = list_products(&pool).await.unwrap();
    assert_eq!(products.len(), 2);

    // Get
    let product = get_product(&pool, "prod-1").await.unwrap();
    assert_eq!(product.name, "My App");
    assert_eq!(product.languages, "[\"en\",\"zh\"]");

    // Update
    update_product(&pool, "prod-1", "My App Updated", "Updated description", "[\"en\",\"zh\",\"ja\"]", "Be concise and formal")
        .await
        .unwrap();
    let updated = get_product(&pool, "prod-1").await.unwrap();
    assert_eq!(updated.name, "My App Updated");
    assert_eq!(updated.languages, "[\"en\",\"zh\",\"ja\"]");

    // Delete
    delete_product(&pool, "prod-2").await.unwrap();
    let remaining = list_products(&pool).await.unwrap();
    assert_eq!(remaining.len(), 1);
    assert_eq!(remaining[0].id, "prod-1");

    cleanup_test_db(&pool, &db_path).await;
}

#[tokio::test]
async fn test_glossary_crud() {
    let db_path = unique_db_path();
    let pool = init_db(&db_path).await.unwrap();

    // Create product first (glossary references product)
    create_product(&pool, "prod-g", "Glossary App", "", "[\"en\",\"zh\"]", "")
        .await
        .unwrap();

    // Create entries
    create_entry(&pool, "gl-1", "prod-g", "en", "hello", "zh", "你好")
        .await
        .unwrap();
    create_entry(&pool, "gl-2", "prod-g", "en", "world", "zh", "世界")
        .await
        .unwrap();
    create_entry(&pool, "gl-3", "prod-g", "en", "goodbye", "ja", "さようなら")
        .await
        .unwrap();

    // Get
    let entry = get_entry(&pool, "gl-1").await.unwrap();
    assert_eq!(entry.source_text, "hello");
    assert_eq!(entry.target_text, "你好");

    // List by product
    let entries = list_entries_by_product(&pool, "prod-g").await.unwrap();
    assert_eq!(entries.len(), 3);

    // List by product and langs
    let zh_entries = list_entries_by_product_and_langs(&pool, "prod-g", "en", "zh").await.unwrap();
    assert_eq!(zh_entries.len(), 2);

    // Update
    update_entry(&pool, "gl-1", "en", "hello", "zh", "您好")
        .await
        .unwrap();
    let updated = get_entry(&pool, "gl-1").await.unwrap();
    assert_eq!(updated.target_text, "您好");

    // Delete
    delete_entry(&pool, "gl-3").await.unwrap();
    let remaining = list_entries_by_product(&pool, "prod-g").await.unwrap();
    assert_eq!(remaining.len(), 2);

    cleanup_test_db(&pool, &db_path).await;
}

#[tokio::test]
async fn test_task_and_item_crud() {
    let db_path = unique_db_path();
    let pool = init_db(&db_path).await.unwrap();

    // Create provider and product (task references both)
    create_provider(&pool, "prov-t", "TestProv", "openai", "https://api.openai.com", "gpt-4")
        .await
        .unwrap();
    create_product(&pool, "prod-t", "TestProduct", "", "[\"en\",\"zh\"]", "")
        .await
        .unwrap();

    // Create task
    create_task(
        &pool,
        "task-1",
        "prod-t",
        "prov-t",
        "en",
        "/path/to/en.json",
        "json",
        "draft",
        "2024-01-01T00:00:00Z",
        "2024-01-01T00:00:00Z",
    )
    .await
    .unwrap();

    // Get task
    let task = get_task(&pool, "task-1").await.unwrap();
    assert_eq!(task.source_lang, "en");
    assert_eq!(task.file_format, "json");
    assert_eq!(task.status, "draft");

    // Update task status
    update_task_status(&pool, "task-1", "translating", "2024-01-02T00:00:00Z")
        .await
        .unwrap();
    let updated_task = get_task(&pool, "task-1").await.unwrap();
    assert_eq!(updated_task.status, "translating");

    // List tasks by product
    let tasks = list_tasks_by_product(&pool, "prod-t").await.unwrap();
    assert_eq!(tasks.len(), 1);

    // Create items
    create_item(
        &pool,
        "item-1",
        "task-1",
        "greeting",
        "Hello World",
        "zh",
        "",
        "pending",
        0,
    )
    .await
    .unwrap();
    create_item(
        &pool,
        "item-2",
        "task-1",
        "farewell",
        "Goodbye",
        "zh",
        "再见",
        "translated",
        0,
    )
    .await
    .unwrap();

    // List items by task
    let items = list_items_by_task(&pool, "task-1").await.unwrap();
    assert_eq!(items.len(), 2);
    assert_eq!(items[0].key, "greeting");
    assert_eq!(items[0].needs_retranslate, 0);
    assert_eq!(items[1].translated_text, "再见");

    // Update item translation
    update_item_translation(&pool, "item-1", "你好世界", "translated")
        .await
        .unwrap();
    let items_after = list_items_by_task(&pool, "task-1").await.unwrap();
    assert_eq!(items_after[0].translated_text, "你好世界");
    assert_eq!(items_after[0].status, "translated");

    // Mark needs_retranslate
    mark_needs_retranslate(&pool, "item-1").await.unwrap();
    let items_retranslate = list_items_by_task(&pool, "task-1").await.unwrap();
    assert_eq!(items_retranslate[0].needs_retranslate, 1);

    // Mark reviewed
    mark_reviewed(&pool, "item-2").await.unwrap();
    let items_reviewed = list_items_by_task(&pool, "task-1").await.unwrap();
    assert_eq!(items_reviewed[1].status, "reviewed");

    cleanup_test_db(&pool, &db_path).await;
}