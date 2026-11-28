use clickwave::{
    library::{Library, pack_file, referenced_files},
    profile::Device,
};
use percent_encoding::percent_decode_str;
use std::{
    borrow::Cow,
    fs,
    path::{Component, Path},
};
use wry::http::{Method, Request, Response, StatusCode};

pub const ORIGIN: &str = "https://clickwave.localhost";
pub const SCHEME: &str = "clickwave";

pub fn trusted_url(url: &str) -> bool {
    url.strip_prefix(ORIGIN)
        .is_some_and(|path| path.starts_with('/'))
        || url.starts_with("clickwave://localhost/")
}

pub fn serve(
    root: &Path,
    library: &Library,
    request: Request<Vec<u8>>,
) -> Response<Cow<'static, [u8]>> {
    if request.method() != Method::GET {
        return respond(StatusCode::METHOD_NOT_ALLOWED, b"Method unavailable");
    }
    let path = request.uri().path();
    if let Some(path) = path.strip_prefix("/_audio/") {
        return serve_audio(library, path)
            .unwrap_or_else(|| respond(StatusCode::NOT_FOUND, b"Audio file unavailable"));
    }
    let Some(decoded) = percent_decode_str(path).decode_utf8().ok() else {
        return respond(StatusCode::BAD_REQUEST, b"Invalid path");
    };
    let relative = Path::new(decoded.trim_start_matches('/'));
    let mut components = relative.components();
    let allowed = matches!(components.next(), Some(Component::Normal(base)) if base == "renderer" || base == "assets")
        && components.all(|part| matches!(part, Component::Normal(_)));
    if !allowed || decoded.contains(['\\', ':', '\0']) {
        return respond(StatusCode::NOT_FOUND, b"Resource unavailable");
    }
    let Ok(path) = root.join(relative).canonicalize() else {
        return respond(StatusCode::NOT_FOUND, b"Resource unavailable");
    };
    if !path.starts_with(root) || !path.is_file() {
        return respond(StatusCode::NOT_FOUND, b"Resource unavailable");
    }
    file_response(&path, false)
        .unwrap_or_else(|| respond(StatusCode::NOT_FOUND, b"Resource unavailable"))
}

fn serve_audio(library: &Library, request: &str) -> Option<Response<Cow<'static, [u8]>>> {
    let mut parts = request.split('/');
    let decode = |text| {
        percent_decode_str(text)
            .decode_utf8()
            .ok()
            .map(Cow::into_owned)
    };
    let path = match parts.next()? {
        "sound" => {
            let id = decode(parts.next()?)?;
            if parts.next().is_some() {
                return None;
            }
            library.sound(&id).ok()?
        }
        "pack" => {
            let kind = match parts.next()? {
                "keyboard" => Device::Keyboard,
                "mouse" => Device::Mouse,
                "controller" => Device::Controller,
                "scroll" => Device::Scroll,
                _ => return None,
            };
            let id = decode(parts.next()?)?;
            let file = decode(parts.next()?)?;
            if parts.next().is_some() {
                return None;
            }
            let (config, root) = library.pack(kind, &id).ok()?;
            if !referenced_files(&config).contains(&file) {
                return None;
            }
            pack_file(&root, &file).ok()?
        }
        _ => return None,
    };
    file_response(&path, true)
}

fn file_response(path: &Path, private: bool) -> Option<Response<Cow<'static, [u8]>>> {
    let contents = fs::read(path).ok()?;
    let content_type = match path
        .extension()
        .and_then(|ext| ext.to_str())
        .unwrap_or_default()
    {
        "css" => "text/css; charset=utf-8",
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "json" => "application/json",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "svg" => "image/svg+xml",
        "webp" => "image/webp",
        "ttf" => "font/ttf",
        "woff2" => "font/woff2",
        "wasm" => "application/wasm",
        "glb" => "model/gltf-binary",
        "ogg" => "audio/ogg",
        "wav" => "audio/wav",
        _ => "application/octet-stream",
    };
    Response::builder()
        .header("Content-Type", content_type)
        .header("X-Content-Type-Options", "nosniff")
        .header(
            "Cache-Control",
            if private { "no-store" } else { "no-cache" },
        )
        .body(Cow::Owned(contents))
        .ok()
}

fn respond(status: StatusCode, body: &'static [u8]) -> Response<Cow<'static, [u8]>> {
    Response::builder()
        .status(status)
        .header("Content-Type", "text/plain")
        .body(Cow::Borrowed(body))
        .unwrap()
}
