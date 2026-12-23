package cn.fengjia.journey;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.File;
import java.nio.file.Files;
import java.util.Collections;

public final class GameActivity extends Activity {
    private static final String HOST = "d1wsmot709w26w.cloudfront.net";
    private static final String START = "https://" + HOST + "/index.html";
    private WebView game;
    private static final int SAVE_PHOTO = 1;
    private File pendingPhoto;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null && state.containsKey("photo")) {
            pendingPhoto = new File(getCacheDir(), state.getString("photo"));
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        FrameLayout frame = new FrameLayout(this);
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime() | WindowInsets.Type.captionBar());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return insets;
            });
            frame.requestApplyInsets();
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        try {
            game = new WebView(this);
        } catch (RuntimeException missingProvider) {
            showError("请安装或更新 Android 系统 WebView，再重新启动。");
            return;
        }
        frame.addView(game);
        game.setBackgroundColor(0xff102940);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportZoom(false);
        settings.setUseWideViewPort(true);
        settings.setTextZoom(100);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        CookieManager.getInstance().setAcceptThirdPartyCookies(game, false);
        game.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                if (!START.equals(url) || !message.contains("退出游戏")) {
                    return super.onJsConfirm(view, url, message, result);
                }
                new AlertDialog.Builder(GameActivity.this).setTitle("退出游戏").setMessage(message)
                    .setPositiveButton("退出", (dialog, which) -> result.confirm())
                    .setNegativeButton("取消", (dialog, which) -> result.cancel())
                    .setOnCancelListener(dialog -> result.cancel()).show();
                return true;
            }
        });
        game.addJavascriptInterface(new GameControls(), "AndroidGame");
        game.setWebViewClient(new LocalGame(getAssets()));
        game.addJavascriptInterface(new PhotoExport(), "AndroidPhoto");
        game.loadUrl(START);
    }

    // WebView cannot download a blob URL. Only the system picker can grant a destination.
    private final class PhotoExport {
        @JavascriptInterface public boolean save(String data) {
            if (data == null || data.length() > 16 * 1024 * 1024 ||
                    !data.startsWith("data:image/png;base64,iVBORw0KGgo")) return false;
            File temp = null;
            try {
                byte[] png = Base64.decode(data.substring(data.indexOf(',') + 1), Base64.NO_WRAP);
                temp = File.createTempFile("photo-", ".png", getCacheDir());
                Files.write(temp.toPath(), png);
            } catch (IOException | IllegalArgumentException e) {
                if (temp != null) temp.delete();
                return false;
            }
            File photo = temp;
            runOnUiThread(() -> chooseDestination(photo));
            return true;
        }
    }

    private void chooseDestination(File photo) {
        if (isFinishing() || isDestroyed() || pendingPhoto != null ||
                game == null || !START.equals(game.getUrl())) {
            photo.delete();
            return;
        }
        pendingPhoto = photo;
        Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("image/png")
                .putExtra(Intent.EXTRA_TITLE, "风岬纪行-" + System.currentTimeMillis() + ".png");
        try {
            startActivityForResult(create, SAVE_PHOTO);
        } catch (android.content.ActivityNotFoundException missing) {
            pendingPhoto = null;
            photo.delete();
            Toast.makeText(this, "未找到系统文件选择器", Toast.LENGTH_SHORT).show();
        }
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        if (pendingPhoto != null) state.putString("photo", pendingPhoto.getName());
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != SAVE_PHOTO || pendingPhoto == null) return;
        File photo = pendingPhoto;
        pendingPhoto = null;
        Uri target = data == null ? null : data.getData();
        if (result != RESULT_OK || target == null || !"content".equals(target.getScheme())) {
            photo.delete();
            return;
        }
        new Thread(() -> {
            boolean saved = false;
            try (OutputStream out = getContentResolver().openOutputStream(target, "wt")) {
                if (out != null) {
                    Files.copy(photo.toPath(), out);
                    saved = true;
                }
            } catch (IOException | SecurityException e) {
                saved = false;
            } finally {
                photo.delete();
            }
            String message = saved ? "照片已保存" : "保存失败，请重新选择位置";
            runOnUiThread(() -> Toast.makeText(getApplicationContext(), message, Toast.LENGTH_SHORT).show());
        }, "photo-export").start();
    }

    // Serve the packaged client under the API origin so session cookies remain first-party.
    private final class LocalGame extends WebViewClient {
        private final AssetManager assets;
        LocalGame(AssetManager assets) { this.assets = assets; }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !START.equals(request.getUrl().toString());
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getEncodedPath();
            if ("https".equals(uri.getScheme()) && HOST.equals(uri.getEncodedAuthority()) && path != null) {
                if (!request.isForMainFrame() && path.matches("/api/[a-z]+")) return null;
                if ("GET".equals(request.getMethod()) &&
                        path.matches("/(index[.]html|coast[.]jpg|(wind|bolt|fire)-(face|[0-3])[.]webp|(lib/)?[a-zA-Z0-9.-]+[.](js|css))")) {
                    String mime = path.endsWith(".html") ? "text/html" :
                            path.endsWith(".css") ? "text/css" :
                            path.endsWith(".webp") ? "image/webp" :
                            path.endsWith(".jpg") ? "image/jpeg" : "application/javascript";
                    try {
                        InputStream data = assets.open(path.substring(1), AssetManager.ACCESS_STREAMING);
                        return new WebResourceResponse(mime, mime.startsWith("image/") ? null : "UTF-8",
                                200, "OK", Collections.singletonMap("Cache-Control","no-store"), data);
                    } catch (IOException missing) {
                        // Never fall back to unversioned remote scripts.
                    }
                }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            releaseGame();
            if (!isFinishing() && !isDestroyed()) showError("画面已中断。请关闭其他应用后重新载入游戏。");
            return true;
        }
    }

    private void showError(String message) {
        new AlertDialog.Builder(this).setTitle("风岬纪行").setMessage(message)
            .setPositiveButton("重新载入", (dialog, which) -> recreate())
            .setNegativeButton("退出", (dialog, which) -> finish())
            .setCancelable(false).show();
    }

    private final class GameControls {
        @JavascriptInterface public void finishGame() {
            runOnUiThread(() -> {
                if (game == null || !START.equals(game.getUrl()) || isFinishing()) return;
                CookieManager.getInstance().flush();
                finishAndRemoveTask();
            });
        }
    }

    private void back() {
        if (game == null) { finish(); return; }
        game.evaluateJavascript("typeof fengBack === 'function' && fengBack()", result -> {
            if (!"true".equals(result) && !isFinishing() && !isDestroyed()) {
                new AlertDialog.Builder(this).setTitle("退出游戏").setMessage("确定要退出游戏吗？")
                    .setPositiveButton("退出", (dialog, which) -> finishAndRemoveTask())
                    .setNegativeButton("取消", null).show();
            }
        });
    }

    @Override public void onBackPressed() { back(); }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    @Override protected void onPause() {
        if (game != null) {
            game.evaluateJavascript("window.fengPause && fengPause()", null);
            game.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }

    private void releaseGame() {
        if (game == null) return;
        ((FrameLayout) game.getParent()).removeView(game);
        game.destroy();
        game = null;
    }

    @Override protected void onDestroy() {
        releaseGame();
        super.onDestroy();
    }
}
