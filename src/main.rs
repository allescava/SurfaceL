mod llm;

use axum::{
    http::header,
    response::IntoResponse,
    routing::{get, post},
    Router,
};

const INDEX_HTML: &str = include_str!("../web/index.html");
const STYLE_CSS: &str = include_str!("../web/style.css");
// Built from web/src (React + TypeScript) by build.rs.
const APP_JS: &str = include_str!(concat!(env!("OUT_DIR"), "/app.js"));

/// The whole app: three embedded static files + two JSON endpoints.
pub fn router() -> Router {
    Router::new()
        .route("/", get(|| async { ([(header::CONTENT_TYPE, "text/html; charset=utf-8")], INDEX_HTML) }))
        .route("/style.css", get(|| async { ([(header::CONTENT_TYPE, "text/css; charset=utf-8")], STYLE_CSS) }))
        .route("/app.js", get(|| async { ([(header::CONTENT_TYPE, "text/javascript; charset=utf-8")], APP_JS) }))
        .route("/health", get(|| async { "ok".into_response() }))
        .route("/api/improve", post(llm::improve))
        .route("/api/alternatives", post(llm::alternatives))
}

#[cfg(not(feature = "desktop"))]
#[tokio::main]
async fn main() {
    let host = std::env::var("HOST").unwrap_or_else(|_| "127.0.0.1".into());
    let port = std::env::var("PORT").unwrap_or_else(|_| "3000".into());
    let addr = format!("{host}:{port}");
    let listener = tokio::net::TcpListener::bind(&addr).await.expect("cannot bind address");
    println!("SurfaceL running on http://{addr}");
    axum::serve(listener, router()).await.expect("server error");
}

#[cfg(feature = "desktop")]
fn main() {
    desktop::run();
}

#[cfg(feature = "desktop")]
mod desktop {
    use tao::{
        dpi::LogicalSize,
        event::{Event, WindowEvent},
        event_loop::{ControlFlow, EventLoop},
        window::WindowBuilder,
    };

    pub fn run() {
        // Start the same server on a random local port in a background thread.
        let listener = std::net::TcpListener::bind("127.0.0.1:0").expect("bind");
        listener.set_nonblocking(true).expect("nonblocking");
        let addr = listener.local_addr().expect("addr");
        std::thread::spawn(move || {
            let rt = tokio::runtime::Runtime::new().expect("runtime");
            rt.block_on(async move {
                let l = tokio::net::TcpListener::from_std(listener).expect("listener");
                axum::serve(l, crate::router()).await.expect("server");
            });
        });

        let event_loop = EventLoop::new();

        // macOS needs an Edit menu for Cmd+C / Cmd+V / Cmd+Z to work inside the WebView.
        #[cfg(target_os = "macos")]
        let _menu = {
            use muda::{Menu, PredefinedMenuItem, Submenu};
            let menu = Menu::new();
            let app_menu = Submenu::with_items(
                "SurfaceL",
                true,
                &[
                    &PredefinedMenuItem::about(None, None),
                    &PredefinedMenuItem::separator(),
                    &PredefinedMenuItem::hide(None),
                    &PredefinedMenuItem::quit(None),
                ],
            )
            .expect("menu");
            let edit_menu = Submenu::with_items(
                "Edit",
                true,
                &[
                    &PredefinedMenuItem::undo(None),
                    &PredefinedMenuItem::redo(None),
                    &PredefinedMenuItem::separator(),
                    &PredefinedMenuItem::cut(None),
                    &PredefinedMenuItem::copy(None),
                    &PredefinedMenuItem::paste(None),
                    &PredefinedMenuItem::select_all(None),
                ],
            )
            .expect("menu");
            menu.append_items(&[&app_menu, &edit_menu]).expect("menu");
            menu.init_for_nsapp();
            menu
        };

        let window = WindowBuilder::new()
            .with_title("SurfaceL")
            .with_inner_size(LogicalSize::new(1280.0, 820.0))
            .build(&event_loop)
            .expect("window");

        let _webview = wry::WebViewBuilder::new()
            .with_url(format!("http://{addr}/"))
            .build(&window)
            .expect("webview");

        event_loop.run(move |event, _, control_flow| {
            *control_flow = ControlFlow::Wait;
            if let Event::WindowEvent { event: WindowEvent::CloseRequested, .. } = event {
                *control_flow = ControlFlow::Exit;
            }
        });
    }
}
